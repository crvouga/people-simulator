import type { ActionKind, Person, World, WorldObject } from './types'
import { OBJECT_CAPACITY } from './types'
import {
  boredomUrgency,
  hungerUrgency,
  hygieneUrgency,
  lonelinessUrgency,
  lowEnergyUrgency,
} from './needs'
import type { Rng } from './rng'

const USE_RADIUS = 36
const SOCIAL_RADIUS = 120
const MATE_RADIUS = 44

export function dist(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx
  const dy = ay - by
  return Math.hypot(dx, dy)
}

function objectCenter(o: WorldObject): { x: number; y: number } {
  return { x: o.x + o.w / 2, y: o.y + o.h / 2 }
}

function objectHasSlot(o: WorldObject): boolean {
  const cap = OBJECT_CAPACITY[o.kind]
  return o.occupantIds.length < cap
}

function nearestObject(
  world: World,
  person: Person,
  kind: WorldObject['kind'],
): WorldObject | null {
  let best: WorldObject | null = null
  let bestD = Infinity
  for (const o of Object.values(world.objects)) {
    if (o.kind !== kind || !objectHasSlot(o)) continue
    const c = objectCenter(o)
    const d = dist(person.x, person.y, c.x, c.y)
    if (d < bestD) {
      bestD = d
      best = o
    }
  }
  return best
}

function nearestPerson(world: World, self: Person, maxR: number): Person | null {
  let best: Person | null = null
  let bestD = Infinity
  for (const p of Object.values(world.people)) {
    if (p.id === self.id) continue
    const d = dist(self.x, self.y, p.x, p.y)
    if (d < maxR && d < bestD) {
      bestD = d
      best = p
    }
  }
  return best
}

/** Rough mutual romantic / sexual interest for gameplay */
export function orientedMatch(a: Person, b: Person): number {
  if (a.orientation === 'ace' || b.orientation === 'ace') return 0.08

  const score = (viewer: Person, target: Person): number => {
    if (viewer.orientation === 'gay') {
      return target.gender === viewer.gender ? 1 : 0.15
    }
    if (viewer.orientation === 'straight') {
      if (viewer.gender === 'male') return target.gender === 'female' ? 1 : 0.12
      if (viewer.gender === 'female') return target.gender === 'male' ? 1 : 0.12
      return 0.5
    }
    if (viewer.orientation === 'bi') return 0.95
    return 0.2
  }

  return Math.min(score(a, b), score(b, a))
}

function nightFactor(simTime: number): number {
  const day = (simTime % 120) / 120
  const night = day < 0.25 || day > 0.7 ? 1 : 0.35
  return night
}

function privacyFactor(world: World, a: Person, b: Person): number {
  let near = 0
  for (const p of Object.values(world.people)) {
    if (p.id === a.id || p.id === b.id) continue
    const d1 = dist(p.x, p.y, a.x, a.y)
    const d2 = dist(p.x, p.y, b.x, b.y)
    if (d1 < 90 || d2 < 90) near++
  }
  return Math.max(0.25, 1 - near * 0.18)
}

export interface AiChoice {
  action: ActionKind
  targetId?: string
  duration: number
}

export function pickAction(world: World, person: Person, rng: Rng): AiChoice {
  const n = person.needs
  const p = person.personality
  const nf = nightFactor(world.simTime)

  const fridge = nearestObject(world, person, 'fridge')
  const bed = nearestObject(world, person, 'bed')
  const tv = nearestObject(world, person, 'tv')
  const couch = nearestObject(world, person, 'couch')
  const toilet = nearestObject(world, person, 'toilet')

  const eatScore =
    hungerUrgency(n.hunger) *
      (fridge ? 1.2 : 0.05) *
      (1 + p.conscientious * 0.2) +
    p.neuroticism * hungerUrgency(n.hunger) * 0.25

  const sleepScore =
    lowEnergyUrgency(n.energy) * (bed ? 1.3 : 0.04) * (0.5 + nf * 0.9)

  const tvScore =
    boredomUrgency(n.fun) * (tv && objectHasSlot(tv) ? 1 : 0.06) * (0.85 + p.openness * 0.15)

  const couchScore =
    (lonelinessUrgency(n.social) * 0.55 + boredomUrgency(n.fun) * 0.35) *
    (couch && objectHasSlot(couch) ? 1 : 0.06) *
    (0.7 + p.extraversion * 0.35)

  const toiletScore = hygieneUrgency(n.hygiene) * (toilet ? 1.1 : 0.05)

  const buddy = nearestPerson(world, person, SOCIAL_RADIUS)
  const bondStrength = buddy ? person.bonds[buddy.id] ?? 0 : 0
  const socializeScore =
    lonelinessUrgency(n.social) *
    (buddy ? 1 : 0.08) *
    (0.5 + p.extraversion * 0.6) *
    (0.75 + p.agreeable * 0.25)

  const bondScore =
    buddy && bondStrength > 5 && bondStrength < 92
      ? lonelinessUrgency(n.social) *
        (0.35 + bondStrength / 120) *
        (0.6 + p.agreeable * 0.5) *
        (buddy ? 1 : 0)
      : 0

  let mateScore = 0
  if (buddy) {
    const om = orientedMatch(person, buddy)
    const mutualBond = Math.min(
      person.bonds[buddy.id] ?? 0,
      buddy.bonds[person.id] ?? 0,
    )
    const libidoOk = Math.min(person.needs.libido, buddy.needs.libido) / 100
    const priv = privacyFactor(world, person, buddy)
    mateScore =
      om *
      libidoOk *
      smooth(mutualBond / 100) *
      priv *
      (person.orientation === 'ace' || buddy.orientation === 'ace' ? 0 : 1) *
      (0.35 + boredomUrgency(n.fun) * 0.15)
  }

  const wanderBaseline = 0.12 + rng() * 0.06

  type Entry = { score: number; choice: AiChoice }
  const entries: Entry[] = [
    {
      score: fridge ? eatScore : eatScore * 0.02,
      choice: { action: 'eat', targetId: fridge?.id, duration: 4 + rng() * 5 },
    },
    {
      score: bed ? sleepScore : sleepScore * 0.02,
      choice: { action: 'sleep', targetId: bed?.id, duration: 6 + rng() * 8 },
    },
    {
      score: tv && objectHasSlot(tv) ? tvScore : tvScore * 0.02,
      choice: { action: 'watchTV', targetId: tv?.id, duration: 5 + rng() * 6 },
    },
    {
      score: couch && objectHasSlot(couch) ? couchScore : couchScore * 0.02,
      choice: { action: 'watchTV', targetId: couch?.id, duration: 4 + rng() * 5 },
    },
    {
      score: toilet ? toiletScore : toiletScore * 0.02,
      choice: { action: 'toilet', targetId: toilet?.id, duration: 3 + rng() * 3 },
    },
    {
      score: buddy ? socializeScore : socializeScore * 0.02,
      choice: { action: 'socialize', targetId: buddy?.id, duration: 3 + rng() * 4 },
    },
    {
      score: buddy && bondStrength > 5 ? bondScore : bondScore * 0.02,
      choice: { action: 'bond', targetId: buddy?.id, duration: 4 + rng() * 5 },
    },
    {
      score:
        buddy &&
        mateScore > 0.15 &&
        isNearPerson(person, buddy, MATE_RADIUS * 2.5)
          ? mateScore
          : mateScore * 0.35,
      choice: { action: 'mate', targetId: buddy?.id, duration: 2.5 + rng() * 2 },
    },
    { score: wanderBaseline, choice: { action: 'wander', duration: 2 + rng() * 4 } },
  ]

  entries.sort((a, b) => b.score - a.score)
  const top = entries[0]
  if (
    top &&
    top.choice.action !== 'wander' &&
    top.choice.action !== 'idle' &&
    !top.choice.targetId
  ) {
    const w = entries.find((e) => e.choice.action === 'wander')
    return w!.choice
  }
  return top!.choice
}

function smooth(t: number): number {
  const x = Math.max(0, Math.min(1, t))
  return x * x * (3 - 2 * x)
}

export { USE_RADIUS, SOCIAL_RADIUS, MATE_RADIUS }

export function isNearObject(person: Person, o: WorldObject): boolean {
  const c = objectCenter(o)
  return dist(person.x, person.y, c.x, c.y) < USE_RADIUS + Math.max(o.w, o.h) / 2
}

export function isNearPerson(a: Person, b: Person, r: number): boolean {
  return dist(a.x, a.y, b.x, b.y) < r
}
