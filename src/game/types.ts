/** Shared domain types for the musi prototype. */

export interface Vec2 {
  x: number;
  y: number;
}

/** Grid cell contents. */
export type TileId =
  | 'floor'
  | 'wall'
  | 'exit'
  | 'kili_s'
  | 'kili_m'
  | 'kili_l'
  | 'kili_rotten';

export type GameMode =
  | 'flee_bad_soweli'
  | 'eat_kili'
  | 'greet_soweli'
  | 'flee_bad_kili'
  | 'greet_lili_soweli'
  | 'greet_suli_soweli';

/** Apple size letter used by `eat_kili` tasks. */
export type EatTarget = 's' | 'm' | 'l';

export type EntityRole = 'npc' | 'soweli';

/** Mood / size of a soweli entity (drives AI + rendering). */
export type SoweliVariant = 'ike' | 'pona' | 'lili' | 'suli';

/** What an NPC last ate from a kili tile (tile suffix or rotten). */
export type LastAte = EatTarget | 'rotten';

export interface Entity {
  id: string;
  role: EntityRole;
  x: number;
  y: number;
  variant?: SoweliVariant;
  caught?: boolean;
  escaped?: boolean;
  lastAte?: LastAte;
}

export interface GameState {
  rows: TileId[][];
  width: number;
  height: number;
  player: Vec2;
  entities: Entity[];
  exit: Vec2 | null;
  mode: GameMode;
  dogFriendly: boolean;
  seed: number;
  eatTarget: EatTarget | null;
  playerAteWrong: boolean;
}

export interface World {
  width: number;
  height: number;
  rows: TileId[][];
}

/** Result of resolving movement + NPC + dog step. */
export type StepResult = 'win' | 'lose' | null;

/** Result of the player pressing Space. */
export type ActionResult = 'win' | 'bad' | 'noop';

/** One row in the thought-bubble panel. */
export interface ThoughtRow {
  key: string;
  glyph: string;
  bubble: string;
}

/** One stage: Toki line + factory for initial `GameState`. */
export interface Task {
  id: number;
  toki: string;
  init: () => GameState;
}

/** `[x, y, tile]` for `makeWorld`. */
export type TilePlacement = readonly [x: number, y: number, tile: TileId];

/** Wall segments use the same triple shape; tile id is ignored after x,y. */
export type WallPlacement = readonly [x: number, y: number, tile?: TileId];

/** Partial props merged into `GameState` by `baseState`. */
export interface TaskInitBase {
  mode: GameMode;
  dogFriendly: boolean;
  seed: number;
  player: Vec2;
  entities: Entity[];
  exit: Vec2 | null;
  eatTarget?: EatTarget | null;
}

/** Kili cell with coordinates (simulation helpers). */
export interface KiliCell extends Vec2 {
  t: TileId;
}
