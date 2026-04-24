import {
  isNearObject,
  isNearPerson,
  MATE_RADIUS,
  pickAction,
  USE_RADIUS,
} from './ai'
import { createBabyFromParents } from './genetics'
import { decayNeedsPassive, satisfyNeed } from './needs'
import type { Person, World, WorldObject } from './types'
import type { Rng } from './rng'

const SIM_YEAR_SECONDS = 120
const PREGNANCY_DURATION = 50
const WORLD_LIMIT = 2400

export function cloneWorld(w: World): World {
  return {
    simTime: w.simTime,
    people: { ...w.people },
    objects: Object.fromEntries(
      Object.entries(w.objects).map(([k, o]) => [k, { ...o, occupantIds: [...o.occupantIds] }]),
    ),
  }
}

function objectCenter(o: WorldObject): { x: number; y: number } {
  return { x: o.x + o.w / 2, y: o.y + o.h / 2 }
}

function steerToward(
  x: number,
  y: number,
  tx: number,
  ty: number,
  speed: number,
  dt: number,
): { x: number; y: number; vx: number; vy: number } {
  const dx = tx - x
  const dy = ty - y
  const len = Math.hypot(dx, dy) || 1
  const step = speed * dt
  if (len < step + 2) {
    return { x, y, vx: (dx / len) * speed * 0.2, vy: (dy / len) * speed * 0.2 }
  }
  const nx = dx / len
  const ny = dy / len
  return {
    x: x + nx * step,
    y: y + ny * step,
    vx: nx * speed,
    vy: ny * speed,
  }
}

function clampWorld(x: number, y: number): { x: number; y: number } {
  return {
    x: Math.max(-WORLD_LIMIT, Math.min(WORLD_LIMIT, x)),
    y: Math.max(-WORLD_LIMIT, Math.min(WORLD_LIMIT, y)),
  }
}

function resolveTargetPosition(world: World, person: Person): { tx: number; ty: number } | null {
  if (!person.targetId) return null
  const o = world.objects[person.targetId]
  if (o) {
    const c = objectCenter(o)
    return { tx: c.x, ty: c.y }
  }
  const other = world.people[person.targetId]
  if (other) return { tx: other.x, ty: other.y }
  return null
}

function clearObjectOccupants(objects: Record<string, WorldObject>): void {
  for (const o of Object.values(objects)) {
    o.occupantIds = []
  }
}

function registerOccupant(objects: Record<string, WorldObject>, objId: string, pid: string): void {
  const o = objects[objId]
  if (o && !o.occupantIds.includes(pid)) o.occupantIds.push(pid)
}

export function tickWorld(world: World, dt: number, rng: Rng): World {
  const next = cloneWorld(world)
  next.simTime += dt

  const ids = Object.keys(next.people).sort()

  for (const id of ids) {
    let p = next.people[id]
    if (!p) continue

    if (p.pregnant && next.simTime >= p.pregnant.dueAt) {
      const father = next.people[p.pregnant.fatherId]
      if (father) {
        const baby = createBabyFromParents(p, father, next.simTime, rng)
        next.people[baby.id] = baby
      }
      p = { ...p, pregnant: undefined }
    }

    p = {
      ...p,
      ageAccumulator: p.ageAccumulator + dt / SIM_YEAR_SECONDS,
    }
    let age = p.age
    let acc = p.ageAccumulator
    while (acc >= 1) {
      acc -= 1
      age += 1
    }
    p = { ...p, age, ageAccumulator: acc }

    const sleeping = p.action === 'sleep'
    p = {
      ...p,
      needs: decayNeedsPassive(p, dt, sleeping && !!p.targetId),
    }

    p = { ...p, actionTimer: Math.max(0, p.actionTimer - dt) }

    const targetPos = resolveTargetPosition(next, p)
    const speed = p.speed

    if (p.action === 'wander' || !p.targetId) {
      let vx = p.vx + (rng() - 0.5) * 180 * dt
      let vy = p.vy + (rng() - 0.5) * 180 * dt
      const maxV = speed * 0.55
      const vm = Math.hypot(vx, vy) || 1
      if (vm > maxV) {
        vx = (vx / vm) * maxV
        vy = (vy / vm) * maxV
      }
      let nx = p.x + vx * dt
      let ny = p.y + vy * dt
      const c = clampWorld(nx, ny)
      if (c.x !== nx) vx *= -0.4
      if (c.y !== ny) vy *= -0.4
      nx = c.x
      ny = c.y
      const heading = Math.atan2(vy, vx)
      p = { ...p, x: nx, y: ny, vx, vy, heading }
    } else if (targetPos) {
      const near =
        p.action === 'eat' ||
        p.action === 'sleep' ||
        p.action === 'watchTV' ||
        p.action === 'toilet'
          ? (() => {
              const o = next.objects[p.targetId!]
              return o ? isNearObject(p, o) : false
            })()
          : p.action === 'socialize' ||
              p.action === 'bond' ||
              p.action === 'mate'
            ? (() => {
                const other = next.people[p.targetId!]
                return other ? isNearPerson(p, other, MATE_RADIUS + 8) : false
              })()
            : false

      if (!near) {
        const mv = steerToward(p.x, p.y, targetPos.tx, targetPos.ty, speed, dt)
        const c = clampWorld(mv.x, mv.y)
        const heading = Math.atan2(mv.vy, mv.vx)
        p = { ...p, x: c.x, y: c.y, vx: mv.vx, vy: mv.vy, heading }
      } else {
        const heading =
          p.targetId && next.people[p.targetId]
            ? Math.atan2(next.people[p.targetId].y - p.y, next.people[p.targetId].x - p.x)
            : p.heading
        p = { ...p, vx: 0, vy: 0, heading }
      }
    } else {
      let vx = p.vx + (rng() - 0.5) * 140 * dt
      let vy = p.vy + (rng() - 0.5) * 140 * dt
      const maxV = speed * 0.45
      const vm = Math.hypot(vx, vy) || 1
      if (vm > maxV) {
        vx = (vx / vm) * maxV
        vy = (vy / vm) * maxV
      }
      const nx = p.x + vx * dt
      const ny = p.y + vy * dt
      const c = clampWorld(nx, ny)
      p = { ...p, ...c, vx, vy, heading: Math.atan2(vy, vx) }
    }

    next.people[id] = p
  }

  clearObjectOccupants(next.objects)

  for (const id of Object.keys(next.people)) {
    let p = next.people[id]
    const o =
      p.targetId && ['eat', 'sleep', 'watchTV', 'toilet'].includes(p.action)
        ? next.objects[p.targetId]
        : null

    if (o && isNearObject(p, o)) {
      registerOccupant(next.objects, o.id, p.id)
      if (p.action === 'eat') {
        p = { ...p, needs: satisfyNeed(p.needs, 'hunger', 28 * dt, 1) }
      } else if (p.action === 'sleep') {
        p = { ...p, needs: satisfyNeed(p.needs, 'energy', 22 * dt, 1) }
        p = { ...p, needs: satisfyNeed(p.needs, 'hunger', 2 * dt, 1) }
      } else if (p.action === 'watchTV') {
        p = { ...p, needs: satisfyNeed(p.needs, 'fun', 18 * dt, 1) }
        if (o.kind === 'couch') {
          p = { ...p, needs: satisfyNeed(p.needs, 'social', 8 * dt, 1) }
        }
      } else if (p.action === 'toilet') {
        p = { ...p, needs: satisfyNeed(p.needs, 'hygiene', 35 * dt, 1) }
      }
    }

    const buddy = p.targetId ? next.people[p.targetId] : null
    if (
      buddy &&
      isNearPerson(p, buddy, p.action === 'mate' ? MATE_RADIUS : USE_RADIUS + 40)
    ) {
      if (p.action === 'socialize') {
        p = { ...p, needs: satisfyNeed(p.needs, 'social', 14 * dt, 1) }
        const b = { ...buddy, needs: satisfyNeed(buddy.needs, 'social', 14 * dt, 1) }
        next.people[buddy.id] = b
      } else if (p.action === 'bond') {
        const inc = 12 * dt
        const bondsA = { ...p.bonds, [buddy.id]: Math.min(100, (p.bonds[buddy.id] ?? 0) + inc) }
        const bondsB = {
          ...buddy.bonds,
          [p.id]: Math.min(100, (buddy.bonds[p.id] ?? 0) + inc),
        }
        p = { ...p, bonds: bondsA, needs: satisfyNeed(p.needs, 'social', 10 * dt, 1) }
        next.people[buddy.id] = {
          ...buddy,
          bonds: bondsB,
          needs: satisfyNeed(buddy.needs, 'social', 10 * dt, 1),
        }
      } else if (
        p.action === 'mate' &&
        isNearPerson(p, buddy, MATE_RADIUS) &&
        p.id < buddy.id
      ) {
        p = { ...p, needs: satisfyNeed(p.needs, 'libido', 45 * dt, 1) }
        p = { ...p, needs: satisfyNeed(p.needs, 'fun', 6 * dt, 1) }
        let b = {
          ...buddy,
          needs: satisfyNeed(buddy.needs, 'libido', 45 * dt, 1),
        }
        b = { ...b, needs: satisfyNeed(b.needs, 'fun', 6 * dt, 1) }

        const bondInc = 6 * dt
        p = {
          ...p,
          bonds: { ...p.bonds, [buddy.id]: Math.min(100, (p.bonds[buddy.id] ?? 0) + bondInc) },
        }
        b = {
          ...b,
          bonds: { ...b.bonds, [p.id]: Math.min(100, (b.bonds[p.id] ?? 0) + bondInc) },
        }

        if (
          p.gender === 'female' &&
          !p.pregnant &&
          p.fertility > 5 &&
          rng() < p.fertility * 0.0008 * dt * 60
        ) {
          p = {
            ...p,
            pregnant: { fatherId: buddy.id, dueAt: next.simTime + PREGNANCY_DURATION },
          }
        }

        next.people[buddy.id] = b
      }
    }

    next.people[id] = p
  }

  for (const id of Object.keys(next.people)) {
    let p = next.people[id]
    if (p.actionTimer > 0) continue

    const choice = pickAction(next, p, rng)
    p = {
      ...p,
      action: choice.action,
      targetId: choice.targetId,
      actionTimer: choice.duration,
    }
    if (p.action === 'wander') {
      p = { ...p, targetId: undefined }
    }
    next.people[id] = p
  }

  return next
}
