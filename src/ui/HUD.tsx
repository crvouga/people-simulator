import { useEffect, useState } from 'react'
import { useSimStore } from '../store/simStore'
import { ACTION_EMOJI } from '../render/actionEmoji'

function formatClock(simSeconds: number): string {
  const d = Math.floor(simSeconds / 86400)
  const h = Math.floor((simSeconds % 86400) / 3600)
  const m = Math.floor((simSeconds % 3600) / 60)
  const pad = (n: number) => n.toString().padStart(2, '0')
  return `Day ${d + 1} · ${pad(h)}:${pad(m)}`
}

export function HUD() {
  const paused = useSimStore((s) => s.paused)
  const speed = useSimStore((s) => s.speed)
  const selectedId = useSimStore((s) => s.selectedPersonId)
  const pendingPlace = useSimStore((s) => s.pendingPlace)

  const [tick, setTick] = useState(0)
  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 180)
    return () => window.clearInterval(id)
  }, [])

  const w = useSimStore.getState().world
  const peopleCount = Object.keys(w.people).length
  const preg = Object.values(w.people).filter((p) => p.pregnant).length
  const selected = selectedId ? w.people[selectedId] : null

  void tick

  return (
    <>
      <header className="pointer-events-none absolute left-0 right-0 top-0 z-30 flex items-start justify-between gap-3 p-3">
        <div className="pointer-events-auto rounded-lg border border-white/10 bg-zinc-950/80 px-4 py-2 text-sm text-zinc-200 shadow-lg backdrop-blur-md">
          <div className="font-semibold text-white">People Simulator</div>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-zinc-400">
            <span>
              {paused ? (
                <span className="text-amber-300">Paused</span>
              ) : (
                <span className="text-emerald-300">Running</span>
              )}{' '}
              · {speed.toFixed(1)}x
            </span>
            <span>{formatClock(w.simTime)}</span>
            <span>
              Pop {peopleCount}
              {preg > 0 ? ` · ${preg} pregnant` : ''}
            </span>
          </div>
          <div className="mt-2 text-xs text-zinc-500">
            <kbd className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 font-mono text-zinc-300">
              ⌘K
            </kbd>{' '}
            command palette · WASD pan · wheel zoom
          </div>
          {pendingPlace && (
            <div className="mt-2 text-xs font-medium text-violet-300">
              Placing: {pendingPlace} — click the canvas (Esc via palette: cancel placement)
            </div>
          )}
        </div>
      </header>

      {selected && (
        <aside className="pointer-events-none absolute bottom-3 right-3 z-30 max-w-[min(320px,calc(100vw-24px))]">
          <div className="pointer-events-auto rounded-lg border border-white/10 bg-zinc-950/90 p-3 text-sm text-zinc-200 shadow-xl backdrop-blur-md">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-white">{selected.name}</span>
              <span className="text-lg" title={selected.action}>
                {ACTION_EMOJI[selected.action]}
              </span>
            </div>
            <div className="mt-1 text-xs text-zinc-500">
              {selected.gender} · {selected.orientation} · age {Math.floor(selected.age)} · spd{' '}
              {selected.speed.toFixed(0)}
            </div>
            <dl className="mt-3 space-y-1.5 text-xs">
              {(
                [
                  ['hunger', 'Hunger'],
                  ['energy', 'Energy'],
                  ['fun', 'Fun'],
                  ['social', 'Social'],
                  ['hygiene', 'Hygiene'],
                  ['libido', 'Libido'],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="flex items-center gap-2">
                  <dt className="w-16 shrink-0 text-zinc-500">{label}</dt>
                  <dd className="min-w-0 flex-1">
                    <div className="h-2 overflow-hidden rounded-full bg-zinc-800">
                      <div
                        className="h-full rounded-full bg-violet-500/90"
                        style={{ width: `${selected.needs[key]}%` }}
                      />
                    </div>
                  </dd>
                </div>
              ))}
            </dl>
            <button
              type="button"
              className="pointer-events-auto mt-3 w-full rounded-md border border-white/10 bg-white/5 px-2 py-1.5 text-xs text-zinc-300 hover:bg-white/10"
              onClick={() => useSimStore.getState().setSelectedPersonId(null)}
            >
              Clear selection
            </button>
          </div>
        </aside>
      )}
    </>
  )
}
