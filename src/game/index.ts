/**
 * Game layer: rules, data, simulation — no rendering.
 * Swap the `ui/` package for a different engine without touching these modules.
 */

export type * from './types.js';
export { TILE_EMOJI, TASKS, makeWorld } from './gameData.js';
export {
  applyExitTile,
  buildThoughts,
  evaluatePlayerStanding,
  runAutonomousStep,
  tileAt,
  tileWalkableForPlayer,
  tryPlayerAction,
} from './sim.js';
export { GameSession, type GameSessionSnapshot } from './gameSession.js';
