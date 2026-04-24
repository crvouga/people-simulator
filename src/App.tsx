import { useEffect } from 'react'
import { PixiCanvas } from './render/PixiCanvas'
import { useSimStore } from './store/simStore'
import { CommandPalette } from './ui/CommandPalette'
import { HUD } from './ui/HUD'

export default function App() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') useSimStore.getState().setPendingPlace(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-zinc-950">
      <PixiCanvas />
      <HUD />
      <CommandPalette />
    </div>
  )
}
