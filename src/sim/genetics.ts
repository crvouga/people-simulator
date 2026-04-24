import type { Gender, Orientation, Person, Personality } from './types'
import { randomColor, randomId, type Rng } from './rng'
import { clampNeeds } from './needs'

function mix(a: number, b: number, rng: Rng, jitter = 0.08): number {
  const mid = (a + b) / 2
  return Math.max(0, Math.min(1, mid + (rng() - 0.5) * jitter * 2))
}

function mixPersonality(ma: Personality, pa: Personality, rng: Rng): Personality {
  return {
    openness: mix(ma.openness, pa.openness, rng),
    conscientious: mix(ma.conscientious, pa.conscientious, rng),
    extraversion: mix(ma.extraversion, pa.extraversion, rng),
    agreeable: mix(ma.agreeable, pa.agreeable, rng),
    neuroticism: mix(ma.neuroticism, pa.neuroticism, rng),
  }
}

function childGender(rng: Rng): Gender {
  const r = rng()
  if (r < 0.49) return 'male'
  if (r < 0.98) return 'female'
  return 'nonbinary'
}

function childOrientation(rng: Rng): Orientation {
  const r = rng()
  if (r < 0.5) return 'straight'
  if (r < 0.72) return 'bi'
  if (r < 0.88) return 'gay'
  return 'ace'
}

export function createBabyFromParents(
  mother: Person,
  father: Person,
  _simTime: number,
  rng: Rng,
): Person {
  const id = randomId(rng)
  const angle = rng() * Math.PI * 2
  const dist = 22 + rng() * 18
  const x = mother.x + Math.cos(angle) * dist
  const y = mother.y + Math.sin(angle) * dist

  const attractiveness = mix(mother.attractiveness, father.attractiveness, rng, 0.12)
  const fertility = mix(mother.fertility, father.fertility, rng, 0.1)
  const speed = Math.max(
    40,
    Math.min(180, (mother.speed + father.speed) / 2 + (rng() - 0.5) * 24),
  )

  const bonds: Record<string, number> = {
    [mother.id]: 75 + rng() * 20,
    [father.id]: 75 + rng() * 20,
  }

  const blendColor = rng() > 0.5 ? mother.color : father.color

  return {
    id,
    name: `${mother.name.split(' ')[0]}-${father.name.split(' ')[0]} Jr`,
    age: 0,
    ageAccumulator: 0,
    gender: childGender(rng),
    orientation: childOrientation(rng),
    speed: Math.max(40, Math.min(160, speed)),
    attractiveness: Math.max(0, Math.min(100, attractiveness)),
    fertility: Math.max(0, Math.min(100, fertility)),
    needs: clampNeeds({
      hunger: 25 + rng() * 15,
      energy: 85 + rng() * 10,
      fun: 70 + rng() * 20,
      social: 60 + rng() * 20,
      hygiene: 90,
      libido: rng() * 5,
    }),
    personality: mixPersonality(mother.personality, father.personality, rng),
    x,
    y,
    vx: 0,
    vy: 0,
    heading: rng() * Math.PI * 2,
    action: 'wander',
    actionTimer: 2 + rng() * 4,
    bonds,
    color: rng() > 0.35 ? blendColor : randomColor(rng),
  }
}
