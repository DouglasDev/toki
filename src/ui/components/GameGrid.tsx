import { useEffect, useRef, useState } from 'react';
import { TILE_EMOJI } from '../../game/gameData.js';
import {
  BAD_DOG_TILES_PER_SEC,
  ENTITY_TILES_PER_SEC,
} from '../../game/gridAdapter.js';
import type { GameSession } from '../../game/gameSession.js';
import type { Entity, GameState } from '../../game/types.js';
import { tileAt } from '../../game/sim.js';
import { kiliSizeClass, readCellSizeRem, soweliSizeClass } from '../presentation/cellStyle.js';

function entityTilesPerSec(e: Entity): number {
  if (e.role === 'soweli' && e.variant === 'ike') return BAD_DOG_TILES_PER_SEC;
  return ENTITY_TILES_PER_SEC;
}

function lerpToward(
  v: { x: number; y: number },
  target: { x: number; y: number },
  maxStep: number,
): void {
  const dx = target.x - v.x;
  const dy = target.y - v.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= 1e-6) {
    v.x = target.x;
    v.y = target.y;
    return;
  }
  const step = Math.min(dist, maxStep);
  v.x += (dx / dist) * step;
  v.y += (dy / dist) * step;
}

function sortEntitiesForDraw(entities: Entity[]): Entity[] {
  return [...entities].sort((a, b) => {
    if (a.y !== b.y) return a.y - b.y;
    if (a.x !== b.x) return a.x - b.x;
    const o: Record<string, number> = { npc: 0, soweli: 1 };
    return (o[a.role] ?? 2) - (o[b.role] ?? 2);
  });
}

export function GameGrid({
  state,
  gridShakeGeneration,
  paused,
  layoutGeneration,
  session,
}: {
  state: GameState;
  gridShakeGeneration: number;
  paused: boolean;
  layoutGeneration: number;
  session: GameSession;
}) {
  const [shake, setShake] = useState(false);
  const prevGen = useRef(gridShakeGeneration);
  const [, setMotionFrame] = useState(0);

  const stateRef = useRef(state);
  stateRef.current = state;

  const entityVisualsRef = useRef(new Map<string, { x: number; y: number }>());
  const lastClockRef = useRef(performance.now());

  useEffect(() => {
    if (gridShakeGeneration !== prevGen.current) {
      prevGen.current = gridShakeGeneration;
      setShake(true);
    }
  }, [gridShakeGeneration]);

  useEffect(() => {
    const s = stateRef.current;
    const m = new Map<string, { x: number; y: number }>();
    for (const e of s.entities) {
      m.set(e.id, { x: e.x, y: e.y });
    }
    entityVisualsRef.current = m;
  }, [layoutGeneration]);

  useEffect(() => {
    if (paused) {
      session.resetGridClock();
      lastClockRef.current = performance.now();
      setMotionFrame((n) => n + 1);
      return;
    }
    let id = 0;
    const loop = (t: number) => {
      const dtMs = Math.min(100, t - lastClockRef.current);
      lastClockRef.current = t;

      session.tickGrid(t);

      const s = stateRef.current;
      for (const e of s.entities) {
        const target = { x: e.x, y: e.y };
        let v = entityVisualsRef.current.get(e.id);
        if (!v) {
          v = { ...target };
          entityVisualsRef.current.set(e.id, v);
        }
        const tps = entityTilesPerSec(e);
        const maxStep = tps * (dtMs / 1000);
        lerpToward(v, target, maxStep);
      }

      setMotionFrame((n) => n + 1);
      id = requestAnimationFrame(loop);
    };
    lastClockRef.current = performance.now();
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [session, paused]);

  const cellRem = readCellSizeRem();
  const playerPos = session.getPlayerWorldPosition();
  const sortedEntities = sortEntitiesForDraw(state.entities);

  let npcIdx = 0;

  return (
    <div
      className={`grid-world ${shake ? 'shake' : ''}`}
      onAnimationEnd={() => setShake(false)}
    >
      <div
        className="grid"
        style={{ gridTemplateColumns: `repeat(${state.width}, ${cellRem}rem)` }}
        aria-label="ma"
      >
        {Array.from({ length: state.height * state.width }, (_, i) => {
          const x = i % state.width;
          const y = (i / state.width) | 0;
          const id = tileAt(state, x, y);
          const base = TILE_EMOJI[id] ?? '';
          return (
            <button
              type="button"
              className={`cell${id === 'floor' ? ' floor' : ''}`}
              key={`${x},${y}`}
              aria-label={`cell ${x} ${y}`}
              onClick={() => session.clickCell(x, y)}
            >
              <div className="cell-inner">
                {base ? (
                  <span className={`tile-base ${kiliSizeClass(id)}`} aria-hidden={true}>
                    {base}
                  </span>
                ) : null}
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid-actors" aria-hidden={true}>
        {sortedEntities.map((ent) => {
          const vis = entityVisualsRef.current.get(ent.id) ?? { x: ent.x, y: ent.y };
          const isNpc = ent.role === 'npc';
          const glyph = isNpc
            ? ent.caught
              ? '🧎'
              : npcIdx % 2
                ? '🧒'
                : '🧑'
            : '🐕';
          if (isNpc) npcIdx += 1;
          return (
            <div
              key={ent.id}
              className="actor-slot"
              style={{
                left: `calc(${vis.x} * var(--cell-size))`,
                top: `calc(${vis.y} * var(--cell-size))`,
                zIndex: isNpc ? 1 : 2,
              }}
            >
              <span
                className={`entity ${isNpc ? 'npc-layer' : 'soweli-layer'} ${!isNpc ? soweliSizeClass(ent) : ''}`}
              >
                {glyph}
              </span>
            </div>
          );
        })}
        <div
          className="actor-slot actor-slot-player"
          style={{
            left: `calc(${playerPos.x} * var(--cell-size))`,
            top: `calc(${playerPos.y} * var(--cell-size))`,
            zIndex: 4,
          }}
        >
          <span className="player">🧍</span>
        </div>
      </div>
    </div>
  );
}
