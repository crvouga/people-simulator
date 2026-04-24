import { Application, Container } from 'pixi.js'
import { useEffect, useRef } from 'react'
import { buildGround } from './drawGround'
import { makeObjectSprite, syncObjectSprite } from './drawObject'
import { makePersonLayers, syncPersonLayers, type PersonLayers } from './drawPerson'
import { useSimStore } from '../store/simStore'

const HIT_R = 22

export function PixiCanvas() {
  const hostRef = useRef<HTMLDivElement>(null)
  const appRef = useRef<Application | null>(null)
  const peopleMap = useRef<Map<string, PersonLayers>>(new Map())
  const objectsMap = useRef<Map<string, Container>>(new Map())
  const camRef = useRef({ x: 0, y: 0, zoom: 1 })
  const keysRef = useRef<Set<string>>(new Set())
  const rafRef = useRef(0)
  const lastRef = useRef(0)
  const pendingPlace = useSimStore((s) => s.pendingPlace)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    let disposed = false
    let dispose: (() => void) | undefined

    const app = new Application()

    void app
      .init({
        resizeTo: host,
        antialias: true,
        resolution: Math.min(2, window.devicePixelRatio || 1),
        autoDensity: true,
        background: 0x0b0c12,
        powerPreference: 'high-performance',
      })
      .then(() => {
        if (disposed) {
          app.destroy(true)
          return
        }

        host.appendChild(app.canvas as HTMLCanvasElement)
        appRef.current = app

        const world = new Container()
        world.addChild(buildGround())

        const objectsLayer = new Container()
        const peopleLayer = new Container()
        peopleLayer.sortableChildren = true
        world.addChild(objectsLayer)
        world.addChild(peopleLayer)

        app.stage.addChild(world)

        const onKeyDown = (e: KeyboardEvent) => {
          keysRef.current.add(e.code)
        }
        const onKeyUp = (e: KeyboardEvent) => {
          keysRef.current.delete(e.code)
        }
        window.addEventListener('keydown', onKeyDown)
        window.addEventListener('keyup', onKeyUp)

        const canvas = app.canvas as HTMLCanvasElement

        const onWheel = (e: WheelEvent) => {
          e.preventDefault()
          const z = camRef.current.zoom * (e.deltaY > 0 ? 0.92 : 1.08)
          camRef.current.zoom = Math.max(0.35, Math.min(2.2, z))
        }
        canvas.addEventListener('wheel', onWheel, { passive: false })

        const onPointerDown = (e: PointerEvent) => {
          const pending = useSimStore.getState().pendingPlace
          const rect = canvas.getBoundingClientRect()
          const mx = e.clientX - rect.left
          const my = e.clientY - rect.top
          const { x: wx, y: wy } = screenToWorld(mx, my, app.renderer.width, app.renderer.height, camRef.current)

          if (pending) {
            useSimStore.getState().placeObject(pending, wx, wy)
            return
          }

          if (e.button !== 0) return
          const worldState = useSimStore.getState().world
          let best: string | null = null
          let bestD = Infinity
          for (const p of Object.values(worldState.people)) {
            const d = Math.hypot(p.x - wx, p.y - wy)
            if (d < HIT_R && d < bestD) {
              bestD = d
              best = p.id
            }
          }
          useSimStore.getState().setSelectedPersonId(best)
        }
        canvas.addEventListener('pointerdown', onPointerDown)

        lastRef.current = performance.now()
        const loop = (now: number) => {
          const dt = Math.min(0.05, (now - lastRef.current) / 1000)
          lastRef.current = now

          const keys = keysRef.current
          const pan = 420 * dt / camRef.current.zoom
          if (keys.has('KeyW') || keys.has('ArrowUp')) camRef.current.y -= pan
          if (keys.has('KeyS') || keys.has('ArrowDown')) camRef.current.y += pan
          if (keys.has('KeyA') || keys.has('ArrowLeft')) camRef.current.x -= pan
          if (keys.has('KeyD') || keys.has('ArrowRight')) camRef.current.x += pan

          useSimStore.getState().advanceSim(dt)

          const state = useSimStore.getState()
          const w = state.world
          const debug = state.debugNeedBars

          world.position.set(
            app.renderer.width / 2 - camRef.current.x * camRef.current.zoom,
            app.renderer.height / 2 - camRef.current.y * camRef.current.zoom,
          )
          world.scale.set(camRef.current.zoom)

          const alivePeople = new Set(Object.keys(w.people))
          for (const [id, layers] of peopleMap.current) {
            if (!alivePeople.has(id)) {
              peopleLayer.removeChild(layers.root)
              layers.root.destroy({ children: true })
              peopleMap.current.delete(id)
            }
          }
          for (const id of alivePeople) {
            const p = w.people[id]!
            let layers = peopleMap.current.get(id)
            if (!layers) {
              layers = makePersonLayers()
              peopleMap.current.set(id, layers)
              peopleLayer.addChild(layers.root)
            }
            syncPersonLayers(layers, p, debug)
          }

          const aliveObj = new Set(Object.keys(w.objects))
          for (const [id, spr] of objectsMap.current) {
            if (!aliveObj.has(id)) {
              objectsLayer.removeChild(spr)
              spr.destroy({ children: true })
              objectsMap.current.delete(id)
            }
          }
          for (const id of aliveObj) {
            const o = w.objects[id]!
            let spr = objectsMap.current.get(id)
            if (!spr) {
              spr = makeObjectSprite(o)
              objectsMap.current.set(id, spr)
              objectsLayer.addChild(spr)
            }
            syncObjectSprite(spr, o)
          }

          const sorted = [...Object.values(w.people)].sort((a, b) => a.y - b.y)
          let z = 0
          for (const p of sorted) {
            const layers = peopleMap.current.get(p.id)
            if (layers) layers.root.zIndex = z++
          }
          peopleLayer.sortChildren()

          rafRef.current = requestAnimationFrame(loop)
        }
        rafRef.current = requestAnimationFrame(loop)

        dispose = () => {
          cancelAnimationFrame(rafRef.current)
          window.removeEventListener('keydown', onKeyDown)
          window.removeEventListener('keyup', onKeyUp)
          canvas.removeEventListener('wheel', onWheel)
          canvas.removeEventListener('pointerdown', onPointerDown)
          peopleMap.current.forEach((l) => l.root.destroy({ children: true }))
          peopleMap.current.clear()
          objectsMap.current.forEach((s) => s.destroy({ children: true }))
          objectsMap.current.clear()
          app.stage.removeChild(world)
          world.destroy({ children: true })
          app.destroy(true)
          appRef.current = null
        }
      })
      .catch(console.error)

    return () => {
      disposed = true
      dispose?.()
    }
  }, [])

  return (
    <div
      ref={hostRef}
      className="absolute inset-0 touch-none"
      style={{ cursor: pendingPlace ? 'crosshair' : 'default' }}
    />
  )
}

function screenToWorld(
  mx: number,
  my: number,
  rw: number,
  rh: number,
  cam: { x: number; y: number; zoom: number },
): { x: number; y: number } {
  const wx = (mx - rw / 2) / cam.zoom + cam.x
  const wy = (my - rh / 2) / cam.zoom + cam.y
  return { x: wx, y: wy }
}
