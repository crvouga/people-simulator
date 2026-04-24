import seedrandom from 'seedrandom'

const FIRST = [
  'Alex',
  'Jordan',
  'Sam',
  'Riley',
  'Casey',
  'Morgan',
  'Quinn',
  'Avery',
  'Skyler',
  'Reese',
  'Jamie',
  'Dakota',
  'Rowan',
  'Sage',
  'River',
  'Phoenix',
  'Eden',
  'Blair',
  'Cameron',
  'Taylor',
]
const LAST = [
  'Lee',
  'Kim',
  'Fox',
  'Reed',
  'Gray',
  'Hayes',
  'Brooks',
  'Wells',
  'Park',
  'Chen',
  'Nova',
  'Blake',
  'Lane',
  'Stone',
  'Rivera',
]

export type Rng = () => number

export function createRng(seed: string): Rng {
  return seedrandom(seed) as Rng
}

export function randomId(rng: Rng): string {
  return Math.floor(rng() * 1e12)
    .toString(36)
    .padStart(8, '0')
}

export function randomName(rng: Rng): string {
  return `${FIRST[Math.floor(rng() * FIRST.length)]} ${LAST[Math.floor(rng() * LAST.length)]}`
}

export function randomGender(rng: Rng): import('./types').Gender {
  const r = rng()
  if (r < 0.45) return 'male'
  if (r < 0.9) return 'female'
  return 'nonbinary'
}

export function randomOrientation(rng: Rng): import('./types').Orientation {
  const r = rng()
  if (r < 0.55) return 'straight'
  if (r < 0.75) return 'bi'
  if (r < 0.9) return 'gay'
  return 'ace'
}

export function randomPersonality(rng: Rng): import('./types').Personality {
  return {
    openness: rng(),
    conscientious: rng(),
    extraversion: rng(),
    agreeable: rng(),
    neuroticism: rng(),
  }
}

export function randomColor(rng: Rng): string {
  const n = Math.floor(rng() * 0xffffff)
  return `#${n.toString(16).padStart(6, '0')}`
}
