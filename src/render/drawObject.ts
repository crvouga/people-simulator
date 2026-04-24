import { Container, Graphics, Text } from 'pixi.js'
import type { WorldObject } from '../sim/types'
import { OBJECT_COLORS } from '../sim/types'

const LABEL: Record<WorldObject['kind'], string> = {
  fridge: 'Fridge',
  bed: 'Bed',
  tv: 'TV',
  couch: 'Couch',
  toilet: 'WC',
}

export function makeObjectSprite(o: WorldObject): Container {
  const root = new Container()
  root.position.set(o.x + o.w / 2, o.y + o.h / 2)

  const shadow = new Graphics()
  shadow.ellipse(0, 6, o.w * 0.45, o.h * 0.35).fill({ color: 0x000000, alpha: 0.22 })
  root.addChild(shadow)

  const body = new Graphics()
  body
    .roundRect(-o.w / 2, -o.h / 2, o.w, o.h, 8)
    .fill({ color: OBJECT_COLORS[o.kind], alpha: 0.95 })
    .stroke({ width: 2, color: 0xffffff, alpha: 0.12 })
  root.addChild(body)

  const label = new Text({
    text: LABEL[o.kind],
    style: {
      fontFamily: 'system-ui, sans-serif',
      fontSize: 11,
      fill: 0x1a1a24,
      fontWeight: '600',
    },
  })
  label.anchor.set(0.5, 0.5)
  label.y = 0
  root.addChild(label)

  return root
}

export function syncObjectSprite(root: Container, o: WorldObject): void {
  root.position.set(o.x + o.w / 2, o.y + o.h / 2)
}
