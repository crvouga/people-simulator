import type { ObjectKind, WorldObject } from './types'
import { randomId, type Rng } from './rng'

const DEFAULT_SIZE: Record<ObjectKind, { w: number; h: number }> = {
  fridge: { w: 56, h: 40 },
  bed: { w: 72, h: 56 },
  tv: { w: 48, h: 32 },
  couch: { w: 88, h: 44 },
  toilet: { w: 36, h: 36 },
}

export function createWorldObject(
  kind: ObjectKind,
  x: number,
  y: number,
  rng: Rng,
): WorldObject {
  const { w, h } = DEFAULT_SIZE[kind]
  return {
    id: randomId(rng),
    kind,
    x: x - w / 2,
    y: y - h / 2,
    w,
    h,
    occupantIds: [],
  }
}
