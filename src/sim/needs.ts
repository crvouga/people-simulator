import type { Needs, Person } from './types'

export function clampNeed(n: number): number {
  return Math.max(0, Math.min(100, n))
}

export function clampNeeds(n: Needs): Needs {
  return {
    hunger: clampNeed(n.hunger),
    energy: clampNeed(n.energy),
    fun: clampNeed(n.fun),
    social: clampNeed(n.social),
    hygiene: clampNeed(n.hygiene),
    libido: clampNeed(n.libido),
  }
}

/** Urgency 0..1 from value where higher hunger = more urgent */
export function hungerUrgency(hunger: number): number {
  return smoothstep01(hunger / 100)
}

export function lowEnergyUrgency(energy: number): number {
  return smoothstep01((100 - energy) / 100)
}

export function boredomUrgency(fun: number): number {
  return smoothstep01((100 - fun) / 100)
}

export function lonelinessUrgency(social: number): number {
  return smoothstep01((100 - social) / 100)
}

export function hygieneUrgency(hygiene: number): number {
  return smoothstep01((100 - hygiene) / 100)
}

function smoothstep01(t: number): number {
  const x = Math.max(0, Math.min(1, t))
  return x * x * (3 - 2 * x)
}

/** Per-second passive drift while awake and not satisfying that need via object */
export function decayNeedsPassive(person: Person, dt: number, sleeping: boolean): Needs {
  const n = person.needs
  const neuro = person.personality.neuroticism
  const stress = 0.6 + neuro * 0.8

  const hunger = n.hunger + dt * (0.35 + stress * 0.15) * (sleeping ? 0.25 : 1)
  let energy = n.energy
  if (!sleeping) {
    energy -= dt * (0.12 + (n.hunger / 100) * 0.08)
  }
  const fun = n.fun - dt * (0.1 + (1 - person.personality.openness) * 0.05)
  const social = n.social - dt * (0.08 + (1 - person.personality.extraversion) * 0.06)
  const hygiene = n.hygiene - dt * 0.06
  let libido = n.libido

  if (person.orientation === 'ace') {
    libido = Math.max(0, libido - dt * 0.25)
  } else {
    libido += dt * (0.04 + person.attractiveness * 0.0005)
    libido -= dt * (n.energy < 20 ? 0.08 : 0)
  }

  return clampNeeds({ hunger, energy, fun, social, hygiene, libido })
}

export function satisfyNeed(
  n: Needs,
  key: keyof Needs,
  amount: number,
  scale = 1,
): Needs {
  const next = { ...n }
  const v = next[key]
  if (key === 'hunger') {
    next.hunger = clampNeed(v - amount * scale)
  } else if (key === 'energy') {
    next.energy = clampNeed(v + amount * scale)
  } else if (key === 'fun') {
    next.fun = clampNeed(v + amount * scale)
  } else if (key === 'social') {
    next.social = clampNeed(v + amount * scale)
  } else if (key === 'hygiene') {
    next.hygiene = clampNeed(v + amount * scale)
  } else if (key === 'libido') {
    next.libido = clampNeed(v - amount * scale)
  }
  return clampNeeds(next)
}
