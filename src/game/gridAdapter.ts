import {
  ArrayTilemap,
  CollisionStrategy,
  GridEngineHeadless,
  type CharacterDataHeadless,
} from 'grid-engine';
import type { Entity, GameState, TileId } from './types.js';

const COLLISION_LAYER = 'ground';

/** Tiles per second — keep in sync with `buildCharacterConfigs` (used for UI motion). */
export const PLAYER_TILES_PER_SEC = 8;
export const ENTITY_TILES_PER_SEC = 5;
export const BAD_DOG_TILES_PER_SEC = 6;

/** Walls block pathfinding; walkable specials use `tileWalkableForPlayer` on moveTo. */
export function buildWallCollisionLayer(rows: TileId[][]): number[][] {
  return rows.map((row) => row.map((t) => (t === 'wall' ? 1 : 0)));
}

function entityCollides(e: Entity, state: GameState): boolean | { collisionGroups: string[] } {
  if (e.role === 'soweli' && state.dogFriendly) {
    return { collisionGroups: [] };
  }
  return true;
}

export function buildCharacterConfigs(state: GameState): CharacterDataHeadless[] {
  const chars: CharacterDataHeadless[] = [
    {
      id: 'player',
      startPosition: { ...state.player },
      speed: PLAYER_TILES_PER_SEC,
    },
  ];
  for (const e of state.entities) {
    chars.push({
      id: e.id,
      startPosition: { x: e.x, y: e.y },
      speed:
        e.role === 'soweli' && e.variant === 'ike' ? BAD_DOG_TILES_PER_SEC : ENTITY_TILES_PER_SEC,
      collides: entityCollides(e, state),
    });
  }
  return chars;
}

export function createGridEngineForState(state: GameState): GridEngineHeadless {
  const data = buildWallCollisionLayer(state.rows);
  const tilemap = new ArrayTilemap({
    [COLLISION_LAYER]: { data },
  });
  const grid = new GridEngineHeadless(false);
  grid.create(tilemap, {
    characters: buildCharacterConfigs(state),
    characterCollisionStrategy: CollisionStrategy.BLOCK_ONE_TILE_AHEAD,
    cacheTileCollisions: false,
  });
  return grid;
}
