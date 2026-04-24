import type { ActionKind } from '../sim/types'

export const ACTION_EMOJI: Record<ActionKind, string> = {
  idle: '·',
  wander: '🚶',
  eat: '🍽️',
  sleep: '😴',
  watchTV: '📺',
  toilet: '🚻',
  socialize: '💬',
  bond: '💞',
  mate: '💕',
  seekTarget: '→',
}
