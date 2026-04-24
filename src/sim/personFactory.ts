import { clampNeeds } from './needs'
import type { Gender, Orientation, Person, Personality } from './types'
import {
  randomColor,
  randomGender,
  randomId,
  randomName,
  randomOrientation,
  randomPersonality,
  type Rng,
} from './rng'

export function createRandomPerson(
  rng: Rng,
  opts?: { x?: number; y?: number; name?: string; gender?: Gender; orientation?: Orientation },
): Person {
  const id = randomId(rng)
  const x = opts?.x ?? (rng() - 0.5) * 800
  const y = opts?.y ?? (rng() - 0.5) * 600
  const gender = opts?.gender ?? randomGender(rng)
  const orientation = opts?.orientation ?? randomOrientation(rng)
  const personality: Personality = randomPersonality(rng)

  return {
    id,
    name: opts?.name ?? randomName(rng),
    age: 18 + Math.floor(rng() * 22),
    ageAccumulator: rng() * 0.5,
    gender,
    orientation,
    speed: 70 + rng() * 55,
    attractiveness: rng() * 100,
    fertility: 40 + rng() * 55,
    needs: clampNeeds({
      hunger: rng() * 40,
      energy: 55 + rng() * 40,
      fun: 45 + rng() * 45,
      social: 40 + rng() * 45,
      hygiene: 70 + rng() * 25,
      libido: orientation === 'ace' ? rng() * 8 : 20 + rng() * 50,
    }),
    personality,
    x,
    y,
    vx: 0,
    vy: 0,
    heading: rng() * Math.PI * 2,
    action: 'wander',
    actionTimer: 1 + rng() * 3,
    bonds: {},
    color: randomColor(rng),
  }
}
