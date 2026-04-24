export type Gender = 'male' | 'female' | 'nonbinary'
export type Orientation = 'straight' | 'gay' | 'bi' | 'ace'

export type ActionKind =
  | 'idle'
  | 'wander'
  | 'eat'
  | 'sleep'
  | 'watchTV'
  | 'toilet'
  | 'socialize'
  | 'bond'
  | 'mate'
  | 'seekTarget'

export interface Needs {
  hunger: number
  energy: number
  fun: number
  social: number
  hygiene: number
  libido: number
}

export interface Personality {
  openness: number
  conscientious: number
  extraversion: number
  agreeable: number
  neuroticism: number
}

export interface Pregnancy {
  fatherId: string
  dueAt: number
}

export interface Person {
  id: string
  name: string
  age: number
  gender: Gender
  orientation: Orientation
  speed: number
  attractiveness: number
  fertility: number
  needs: Needs
  personality: Personality
  x: number
  y: number
  vx: number
  vy: number
  heading: number
  action: ActionKind
  targetId?: string
  actionTimer: number
  bonds: Record<string, number>
  partnerId?: string
  pregnant?: Pregnancy
  color: string
  /** sim-time accumulator for aging (years) */
  ageAccumulator: number
}

export type ObjectKind = 'fridge' | 'bed' | 'tv' | 'couch' | 'toilet'

export interface WorldObject {
  id: string
  kind: ObjectKind
  x: number
  y: number
  w: number
  h: number
  occupantIds: string[]
}

export interface World {
  people: Record<string, Person>
  objects: Record<string, WorldObject>
  /** monotonic sim seconds */
  simTime: number
}

export const OBJECT_CAPACITY: Record<ObjectKind, number> = {
  fridge: 4,
  bed: 2,
  tv: 5,
  couch: 8,
  toilet: 2,
}

export const OBJECT_COLORS: Record<ObjectKind, number> = {
  fridge: 0xb8e0ff,
  bed: 0xd4b8ff,
  tv: 0x1a1a2e,
  couch: 0xc4a77d,
  toilet: 0xe8f4f8,
}
