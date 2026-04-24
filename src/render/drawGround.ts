import { Container, Graphics } from 'pixi.js'

const GRID = 64
const EXT = 4000

/** Static tiled ground — one Graphics, no per-frame updates */
export function buildGround(): Container {
  const ground = new Graphics()
  ground.rect(-EXT, -EXT, EXT * 2, EXT * 2).fill({ color: 0x12131a })
  for (let x = -EXT; x <= EXT; x += GRID) {
    ground.moveTo(x, -EXT).lineTo(x, EXT).stroke({ width: 1, color: 0x1e202c, alpha: 0.45 })
  }
  for (let y = -EXT; y <= EXT; y += GRID) {
    ground.moveTo(-EXT, y).lineTo(EXT, y).stroke({ width: 1, color: 0x1e202c, alpha: 0.45 })
  }
  const wrap = new Container()
  wrap.addChild(ground)
  return wrap
}
