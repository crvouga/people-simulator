import { Command } from 'cmdk'
import { useCallback, useEffect, useState } from 'react'
import type { ActionKind } from '../sim/types'
import { findPersonByName, useSimStore } from '../store/simStore'
import { COMMAND_KEYWORDS } from './commands'

export function CommandPalette() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    document.addEventListener('keydown', down)
    return () => document.removeEventListener('keydown', down)
  }, [])

  const run = useCallback((fn: () => void) => {
    fn()
    setOpen(false)
  }, [])

  return (
    <Command.Dialog
      open={open}
      onOpenChange={setOpen}
      label="People Simulator"
      className="fixed left-1/2 top-[18%] z-50 w-[min(520px,calc(100vw-24px))] -translate-x-1/2 overflow-hidden rounded-xl border border-white/10 bg-zinc-900/95 shadow-2xl shadow-black/50 backdrop-blur-md"
      overlayClassName="fixed inset-0 z-40 bg-black/50"
      contentClassName="outline-none p-0 text-zinc-100 [&_[cmdk-input-wrapper]]:border-b [&_[cmdk-input-wrapper]]:border-white/10"
    >
      <Command.Input
        placeholder="Type a command or search…"
        className="w-full border-0 bg-transparent px-4 py-3 text-[15px] text-zinc-100 outline-none placeholder:text-zinc-500"
      />
      <Command.List className="max-h-[min(420px,50vh)] overflow-y-auto p-2">
          <Command.Empty className="py-8 text-center text-sm text-zinc-500">No matches.</Command.Empty>

          <Command.Group heading="Simulation" className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            <Command.Item
              value={`pause resume ${COMMAND_KEYWORDS.simulation.join(' ')}`}
              onSelect={() => run(() => useSimStore.getState().setPaused(!useSimStore.getState().paused))}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-zinc-200 aria-selected:bg-violet-500/30"
            >
              Toggle pause
            </Command.Item>
            <Command.Item
              value="speed 1"
              onSelect={() => run(() => useSimStore.getState().setSpeed(1))}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-zinc-200 aria-selected:bg-violet-500/30"
            >
              Speed 1x
            </Command.Item>
            <Command.Item
              value="speed 2"
              onSelect={() => run(() => useSimStore.getState().setSpeed(2))}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-zinc-200 aria-selected:bg-violet-500/30"
            >
              Speed 2x
            </Command.Item>
            <Command.Item
              value="speed 5"
              onSelect={() => run(() => useSimStore.getState().setSpeed(5))}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-zinc-200 aria-selected:bg-violet-500/30"
            >
              Speed 5x
            </Command.Item>
            <Command.Item
              value="debug needs bars"
              onSelect={() => run(() => useSimStore.getState().toggleDebugNeedBars())}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-zinc-200 aria-selected:bg-violet-500/30"
            >
              Toggle need bars above people
            </Command.Item>
          </Command.Group>

          <Command.Group heading="People" className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            <Command.Item
              value="spawn random person"
              onSelect={() => run(() => useSimStore.getState().spawnRandomPerson(1))}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-zinc-200 aria-selected:bg-violet-500/30"
            >
              Spawn random person
            </Command.Item>
            <Command.Item
              value="spawn many people"
              onSelect={() =>
                run(() => {
                  const n = Number.parseInt(window.prompt('How many people?', '5') ?? '0', 10)
                  if (Number.isFinite(n) && n > 0) useSimStore.getState().spawnRandomPerson(Math.min(80, n))
                })
              }
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-zinc-200 aria-selected:bg-violet-500/30"
            >
              Spawn N random people…
            </Command.Item>
            <Command.Item
              value="spawn named person"
              onSelect={() =>
                run(() => {
                  const name = window.prompt('Name (optional)')?.trim()
                  useSimStore.getState().spawnPerson(name ? { name } : undefined)
                })
              }
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-zinc-200 aria-selected:bg-violet-500/30"
            >
              Spawn person with name…
            </Command.Item>
            <Command.Item
              value="select person"
              onSelect={() =>
                run(() => {
                  const q = window.prompt('Search name')?.trim()
                  if (!q) return
                  const p = findPersonByName(useSimStore.getState().world, q)
                  if (p) useSimStore.getState().setSelectedPersonId(p.id)
                  else window.alert('No person found.')
                })
              }
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-zinc-200 aria-selected:bg-violet-500/30"
            >
              Select person by name…
            </Command.Item>
            <Command.Item
              value="edit hunger"
              onSelect={() =>
                run(() => {
                  const id = useSimStore.getState().selectedPersonId
                  if (!id) return window.alert('Select a person first (click or palette).')
                  const v = Number.parseFloat(window.prompt('Hunger 0–100 (higher = hungrier)', '50') ?? '')
                  if (!Number.isFinite(v)) return
                  const person = useSimStore.getState().world.people[id]
                  if (person) useSimStore.getState().updatePerson(id, { needs: { ...person.needs, hunger: v } })
                })
              }
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-zinc-200 aria-selected:bg-violet-500/30"
            >
              Edit selected: hunger…
            </Command.Item>
            <Command.Item
              value="edit energy"
              onSelect={() =>
                run(() => {
                  const id = useSimStore.getState().selectedPersonId
                  if (!id) return window.alert('Select a person first.')
                  const v = Number.parseFloat(window.prompt('Energy 0–100', '80') ?? '')
                  if (!Number.isFinite(v)) return
                  const person = useSimStore.getState().world.people[id]
                  if (person) useSimStore.getState().updatePerson(id, { needs: { ...person.needs, energy: v } })
                })
              }
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-zinc-200 aria-selected:bg-violet-500/30"
            >
              Edit selected: energy…
            </Command.Item>
            <Command.Item
              value="edit libido"
              onSelect={() =>
                run(() => {
                  const id = useSimStore.getState().selectedPersonId
                  if (!id) return window.alert('Select a person first.')
                  const v = Number.parseFloat(window.prompt('Libido 0–100', '40') ?? '')
                  if (!Number.isFinite(v)) return
                  const person = useSimStore.getState().world.people[id]
                  if (person) useSimStore.getState().updatePerson(id, { needs: { ...person.needs, libido: v } })
                })
              }
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-zinc-200 aria-selected:bg-violet-500/30"
            >
              Edit selected: libido…
            </Command.Item>
            <Command.Item
              value="edit speed"
              onSelect={() =>
                run(() => {
                  const id = useSimStore.getState().selectedPersonId
                  if (!id) return window.alert('Select a person first.')
                  const v = Number.parseFloat(window.prompt('Walk speed (40–180)', '90') ?? '')
                  if (!Number.isFinite(v)) return
                  useSimStore.getState().updatePerson(id, { speed: v })
                })
              }
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-zinc-200 aria-selected:bg-violet-500/30"
            >
              Edit selected: speed…
            </Command.Item>
            <Command.Item
              value="edit fertility"
              onSelect={() =>
                run(() => {
                  const id = useSimStore.getState().selectedPersonId
                  if (!id) return window.alert('Select a person first.')
                  const v = Number.parseFloat(window.prompt('Fertility 0–100', '70') ?? '')
                  if (!Number.isFinite(v)) return
                  useSimStore.getState().updatePerson(id, { fertility: v })
                })
              }
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-zinc-200 aria-selected:bg-violet-500/30"
            >
              Edit selected: fertility…
            </Command.Item>
            <Command.Item
              value="edit orientation"
              onSelect={() =>
                run(() => {
                  const id = useSimStore.getState().selectedPersonId
                  if (!id) return window.alert('Select a person first.')
                  const o = window.prompt('Orientation: straight, gay, bi, ace', 'bi')?.trim() as
                    | 'straight'
                    | 'gay'
                    | 'bi'
                    | 'ace'
                  if (o !== 'straight' && o !== 'gay' && o !== 'bi' && o !== 'ace') return
                  useSimStore.getState().updatePerson(id, { orientation: o })
                })
              }
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-zinc-200 aria-selected:bg-violet-500/30"
            >
              Edit selected: orientation…
            </Command.Item>
            <Command.Item
              value="force action"
              onSelect={() =>
                run(() => {
                  const id = useSimStore.getState().selectedPersonId
                  if (!id) return window.alert('Select a person first.')
                  const a = window.prompt(
                    'Action: wander, eat, sleep, watchTV, toilet, socialize, bond, mate',
                    'wander',
                  )?.trim() as ActionKind
                  const valid = [
                    'wander',
                    'eat',
                    'sleep',
                    'watchTV',
                    'toilet',
                    'socialize',
                    'bond',
                    'mate',
                    'idle',
                  ] as const
                  if (!valid.includes(a as (typeof valid)[number])) return
                  useSimStore.getState().forcePersonAction(id, a, 10)
                })
              }
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-zinc-200 aria-selected:bg-violet-500/30"
            >
              Force action on selected…
            </Command.Item>
            <Command.Item
              value="bond pair"
              onSelect={() =>
                run(() => {
                  const raw = window.prompt('Two person names, comma separated', 'Alex, Jordan')
                  if (!raw) return
                  const [a, b] = raw.split(',').map((s) => s.trim())
                  const w = useSimStore.getState().world
                  const pa = findPersonByName(w, a ?? '')
                  const pb = findPersonByName(w, b ?? '')
                  if (pa && pb) useSimStore.getState().bondPair(pa.id, pb.id, 90)
                  else window.alert('Could not find both people.')
                })
              }
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-zinc-200 aria-selected:bg-violet-500/30"
            >
              Bond two people (by name)…
            </Command.Item>
            <Command.Item
              value="delete person"
              onSelect={() =>
                run(() => {
                  const id = useSimStore.getState().selectedPersonId
                  if (!id) return window.alert('Select a person first.')
                  useSimStore.getState().deletePerson(id)
                })
              }
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-rose-300 aria-selected:bg-violet-500/30"
            >
              Delete selected person
            </Command.Item>
            <Command.Item
              value="clear people"
              onSelect={() => run(() => useSimStore.getState().clearPeople())}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-rose-300 aria-selected:bg-violet-500/30"
            >
              Clear all people
            </Command.Item>
          </Command.Group>

          <Command.Group heading="Objects" className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            <Command.Item
              value="place fridge"
              onSelect={() => run(() => useSimStore.getState().setPendingPlace('fridge'))}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-zinc-200 aria-selected:bg-violet-500/30"
            >
              Place fridge (then click canvas)
            </Command.Item>
            <Command.Item
              value="place bed"
              onSelect={() => run(() => useSimStore.getState().setPendingPlace('bed'))}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-zinc-200 aria-selected:bg-violet-500/30"
            >
              Place bed (then click canvas)
            </Command.Item>
            <Command.Item
              value="place tv"
              onSelect={() => run(() => useSimStore.getState().setPendingPlace('tv'))}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-zinc-200 aria-selected:bg-violet-500/30"
            >
              Place TV (then click canvas)
            </Command.Item>
            <Command.Item
              value="place couch"
              onSelect={() => run(() => useSimStore.getState().setPendingPlace('couch'))}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-zinc-200 aria-selected:bg-violet-500/30"
            >
              Place couch (then click canvas)
            </Command.Item>
            <Command.Item
              value="place toilet"
              onSelect={() => run(() => useSimStore.getState().setPendingPlace('toilet'))}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-zinc-200 aria-selected:bg-violet-500/30"
            >
              Place toilet (then click canvas)
            </Command.Item>
            <Command.Item
              value="cancel place"
              onSelect={() => run(() => useSimStore.getState().setPendingPlace(null))}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-zinc-200 aria-selected:bg-violet-500/30"
            >
              Cancel pending placement
            </Command.Item>
            <Command.Item
              value="scatter objects"
              onSelect={() =>
                run(() => {
                  const n = Number.parseInt(window.prompt('How many random objects?', '8') ?? '0', 10)
                  if (Number.isFinite(n) && n > 0) useSimStore.getState().scatterObjects(Math.min(40, n))
                })
              }
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-zinc-200 aria-selected:bg-violet-500/30"
            >
              Scatter random objects…
            </Command.Item>
            <Command.Item
              value="clear objects"
              onSelect={() => run(() => useSimStore.getState().clearObjects())}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-rose-300 aria-selected:bg-violet-500/30"
            >
              Clear all objects
            </Command.Item>
          </Command.Group>

          <Command.Group heading="World" className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            <Command.Item
              value="reset world"
              onSelect={() => run(() => useSimStore.getState().resetWorld())}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-rose-300 aria-selected:bg-violet-500/30"
            >
              Reset world (clear all)
            </Command.Item>
            <Command.Item
              value="save"
              onSelect={() => run(() => useSimStore.getState().saveToStorage())}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-zinc-200 aria-selected:bg-violet-500/30"
            >
              Save to browser storage
            </Command.Item>
            <Command.Item
              value="load"
              onSelect={() =>
                run(() => {
                  const ok = useSimStore.getState().loadFromStorage()
                  if (!ok) window.alert('No save found.')
                })
              }
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-zinc-200 aria-selected:bg-violet-500/30"
            >
              Load from browser storage
            </Command.Item>
            <Command.Item
              value="new seed"
              onSelect={() =>
                run(() => {
                  const s = window.prompt('RNG seed string', useSimStore.getState().seed)
                  if (s) useSimStore.getState().setSeed(s)
                })
              }
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-zinc-200 aria-selected:bg-violet-500/30"
            >
              Set RNG seed…
            </Command.Item>
          </Command.Group>
      </Command.List>
    </Command.Dialog>
  )
}
