/**
 * Declarative command metadata (palette items are wired in CommandPalette.tsx).
 * Extend this registry when adding new commands for search keywords / docs.
 */
export const COMMAND_KEYWORDS = {
  simulation: ['pause', 'speed', 'debug', 'needs'],
  people: ['spawn', 'select', 'edit', 'bond', 'delete', 'clear'],
  objects: ['place', 'fridge', 'bed', 'tv', 'couch', 'toilet', 'scatter'],
  world: ['reset', 'save', 'load', 'seed'],
} as const
