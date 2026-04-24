import { create } from 'zustand'
import { createWorldObject } from '../sim/objectFactory'
import { createRandomPerson } from '../sim/personFactory'
import type { ActionKind, Gender, Orientation, Person, World } from '../sim/types'
import { createRng, type Rng } from '../sim/rng'
import { tickWorld } from '../sim/tick'

const SAVE_KEY = 'people-sim-world-v1'

export type PendingPlace = 'fridge' | 'bed' | 'tv' | 'couch' | 'toilet' | null

export interface SimState {
  world: World
  seed: string
  paused: boolean
  speed: number
  selectedPersonId: string | null
  pendingPlace: PendingPlace
  debugNeedBars: boolean
  rng: Rng
  /** last tick accumulator for fixed step */
  tickAccumulator: number

  setPaused: (v: boolean) => void
  setSpeed: (v: number) => void
  setSelectedPersonId: (id: string | null) => void
  setPendingPlace: (k: PendingPlace) => void
  toggleDebugNeedBars: () => void
  setSeed: (seed: string) => void

  advanceSim: (realDt: number) => void
  spawnRandomPerson: (n?: number) => void
  spawnPerson: (opts?: {
    name?: string
    gender?: Gender
    orientation?: Orientation
  }) => void
  placeObject: (kind: NonNullable<PendingPlace>, x: number, y: number) => void
  scatterObjects: (count: number) => void
  updatePerson: (id: string, patch: Partial<Person>) => void
  forcePersonAction: (id: string, action: ActionKind, seconds?: number) => void
  bondPair: (idA: string, idB: string, amount?: number) => void
  clearPeople: () => void
  clearObjects: () => void
  resetWorld: () => void
  saveToStorage: () => void
  loadFromStorage: () => boolean
  deletePerson: (id: string) => void
  deleteObject: (id: string) => void
}

const FIXED_DT = 1 / 30

function emptyWorld(): World {
  return { people: {}, objects: {}, simTime: 0 }
}

export const useSimStore = create<SimState>((set, get) => ({
  world: emptyWorld(),
  seed: 'sim-default',
  paused: false,
  speed: 1,
  selectedPersonId: null,
  pendingPlace: null,
  debugNeedBars: false,
  rng: createRng('sim-default'),
  tickAccumulator: 0,

  setPaused: (v) => set({ paused: v }),
  setSpeed: (v) => set({ speed: Math.max(0.1, Math.min(8, v)) }),
  setSelectedPersonId: (id) => set({ selectedPersonId: id }),
  setPendingPlace: (k) => set({ pendingPlace: k }),
  toggleDebugNeedBars: () => set((s) => ({ debugNeedBars: !s.debugNeedBars })),
  setSeed: (seed) => set({ seed, rng: createRng(seed) }),

  advanceSim: (realDt) => {
    const s = get()
    if (s.paused) return
    let acc = s.tickAccumulator + realDt * s.speed
    let world = s.world
    const rng = s.rng
    while (acc >= FIXED_DT) {
      world = tickWorld(world, FIXED_DT, rng)
      acc -= FIXED_DT
    }
    set({ world, tickAccumulator: acc })
  },

  spawnRandomPerson: (n = 1) => {
    const rng = get().rng
    set((state) => {
      const people = { ...state.world.people }
      for (let i = 0; i < n; i++) {
        const p = createRandomPerson(rng)
        people[p.id] = p
      }
      return { world: { ...state.world, people } }
    })
  },

  spawnPerson: (opts) => {
    const rng = get().rng
    set((state) => {
      const p = createRandomPerson(rng, opts)
      return {
        world: {
          ...state.world,
          people: { ...state.world.people, [p.id]: p },
        },
      }
    })
  },

  placeObject: (kind, x, y) => {
    if (!kind) return
    const rng = get().rng
    set((state) => {
      const o = createWorldObject(kind, x, y, rng)
      return {
        world: {
          ...state.world,
          objects: { ...state.world.objects, [o.id]: o },
        },
        pendingPlace: null,
      }
    })
  },

  scatterObjects: (count) => {
    const rng = get().rng
    const kinds: NonNullable<PendingPlace>[] = [
      'fridge',
      'bed',
      'tv',
      'couch',
      'toilet',
    ]
    set((state) => {
      const objects = { ...state.world.objects }
      for (let i = 0; i < count; i++) {
        const kind = kinds[Math.floor(rng() * kinds.length)]!
        const x = (rng() - 0.5) * 900
        const y = (rng() - 0.5) * 700
        const o = createWorldObject(kind, x, y, rng)
        objects[o.id] = o
      }
      return { world: { ...state.world, objects } }
    })
  },

  updatePerson: (id, patch) => {
    set((state) => {
      const p = state.world.people[id]
      if (!p) return state
      const next = { ...p, ...patch }
      if (patch.needs) next.needs = { ...p.needs, ...patch.needs }
      if (patch.personality) next.personality = { ...p.personality, ...patch.personality }
      if (patch.bonds) next.bonds = { ...p.bonds, ...patch.bonds }
      return {
        world: {
          ...state.world,
          people: { ...state.world.people, [id]: next },
        },
      }
    })
  },

  forcePersonAction: (id, action, seconds = 8) => {
    set((state) => {
      const p = state.world.people[id]
      if (!p) return state
      return {
        world: {
          ...state.world,
          people: {
            ...state.world.people,
            [id]: { ...p, action, actionTimer: seconds, targetId: undefined },
          },
        },
      }
    })
  },

  bondPair: (idA, idB, amount = 85) => {
    set((state) => {
      const a = state.world.people[idA]
      const b = state.world.people[idB]
      if (!a || !b) return state
      return {
        world: {
          ...state.world,
          people: {
            ...state.world.people,
            [idA]: {
              ...a,
              bonds: { ...a.bonds, [idB]: Math.min(100, (a.bonds[idB] ?? 0) + amount) },
            },
            [idB]: {
              ...b,
              bonds: { ...b.bonds, [idA]: Math.min(100, (b.bonds[idA] ?? 0) + amount) },
            },
          },
        },
      }
    })
  },

  clearPeople: () =>
    set((s) => ({
      world: { ...s.world, people: {} },
      selectedPersonId: null,
    })),

  clearObjects: () => set((s) => ({ world: { ...s.world, objects: {} } })),

  resetWorld: () =>
    set({
      world: emptyWorld(),
      selectedPersonId: null,
      pendingPlace: null,
      tickAccumulator: 0,
    }),

  saveToStorage: () => {
    try {
      const { world, seed } = get()
      localStorage.setItem(SAVE_KEY, JSON.stringify({ world, seed }))
    } catch {
      /* ignore */
    }
  },

  loadFromStorage: () => {
    try {
      const raw = localStorage.getItem(SAVE_KEY)
      if (!raw) return false
      const data = JSON.parse(raw) as { world: World; seed?: string }
      const seed = data.seed ?? 'loaded'
      set({
        world: data.world,
        seed,
        rng: createRng(seed),
        tickAccumulator: 0,
      })
      return true
    } catch {
      return false
    }
  },

  deletePerson: (id) => {
    set((state) => {
      const people = { ...state.world.people }
      delete people[id]
      return {
        world: { ...state.world, people },
        selectedPersonId: state.selectedPersonId === id ? null : state.selectedPersonId,
      }
    })
  },

  deleteObject: (id) => {
    set((state) => {
      const objects = { ...state.world.objects }
      delete objects[id]
      return { world: { ...state.world, objects } }
    })
  },
}))

export function findPersonByName(world: World, q: string): Person | null {
  const n = q.trim().toLowerCase()
  if (!n) return null
  for (const p of Object.values(world.people)) {
    if (p.name.toLowerCase().includes(n)) return p
  }
  return null
}
