import { Container, Graphics, Text } from 'pixi.js'
import type { Person } from '../sim/types'
import { ACTION_EMOJI } from './actionEmoji'

function parseColor(s: string): number {
  if (s.startsWith('#') && s.length >= 7) {
    return parseInt(s.slice(1, 7), 16)
  }
  return 0x7c6cff
}

export interface PersonLayers {
  root: Container
  ui: Container
  shadow: Graphics
  body: Graphics
  notch: Graphics
  nameText: Text
  emojiText: Text
  bars: Graphics
  lastAction: string
  lastName: string
  lastColor: string
}

export function makePersonLayers(): PersonLayers {
  const root = new Container()

  const shadow = new Graphics()
  root.addChild(shadow)

  const body = new Graphics()
  root.addChild(body)

  const notch = new Graphics()
  root.addChild(notch)

  const ui = new Container()
  root.addChild(ui)

  const nameText = new Text({
    text: '',
    style: {
      fontFamily: 'system-ui, sans-serif',
      fontSize: 12,
      fill: 0xf0f0f8,
      fontWeight: '600',
      dropShadow: {
        alpha: 0.85,
        angle: Math.PI / 2,
        blur: 3,
        color: 0x000000,
        distance: 1,
      },
    },
  })
  nameText.anchor.set(0.5, 1)
  nameText.y = -28
  ui.addChild(nameText)

  const emojiText = new Text({
    text: '',
    style: { fontFamily: 'system-ui, sans-serif', fontSize: 16 },
  })
  emojiText.anchor.set(0.5, 1)
  emojiText.y = -46
  ui.addChild(emojiText)

  const bars = new Graphics()
  bars.y = -58
  ui.addChild(bars)

  return {
    root,
    ui,
    shadow,
    body,
    notch,
    nameText,
    emojiText,
    bars,
    lastAction: '',
    lastName: '',
    lastColor: '',
  }
}

export function syncPersonLayers(
  layers: PersonLayers,
  p: Person,
  debugBars: boolean,
): void {
  layers.root.position.set(p.x, p.y)
  layers.root.rotation = p.heading
  layers.ui.rotation = -p.heading

  const col = parseColor(p.color)
  const action = ACTION_EMOJI[p.action]

  if (layers.lastColor !== p.color || layers.lastAction !== p.action) {
    layers.body.clear()
    layers.body.roundRect(-11, -14, 22, 28, 9).fill({ color: col })
    layers.shadow.clear()
    layers.shadow.ellipse(0, 10, 16, 8).fill({ color: 0x000000, alpha: 0.28 })
    layers.notch.clear()
    layers.notch
      .moveTo(10, -4)
      .lineTo(16, 0)
      .lineTo(10, 4)
      .closePath()
      .fill({ color: col, alpha: 0.95 })
    layers.lastColor = p.color
    layers.lastAction = p.action
  }

  if (layers.lastName !== p.name) {
    layers.nameText.text = p.name
    layers.lastName = p.name
  }
  layers.emojiText.text = action

  layers.bars.clear()
  if (debugBars) {
    const keys: (keyof typeof p.needs)[] = [
      'hunger',
      'energy',
      'fun',
      'social',
      'hygiene',
      'libido',
    ]
    let oy = 0
    for (const k of keys) {
      const v = p.needs[k] / 100
      layers.bars.rect(-24, oy, 48 * v, 3).fill({ color: 0x6cf0a4, alpha: 0.9 })
      layers.bars.rect(-24 + 48 * v, oy, 48 * (1 - v), 3).fill({ color: 0x2a2d3a, alpha: 0.9 })
      oy -= 5
    }
  }
}
