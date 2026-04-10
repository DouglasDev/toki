import { useEffect, useRef, useState } from 'react';
import { TILE_EMOJI } from '../../game/gameData.js';
import type { GameState } from '../../game/types.js';
import { tileAt } from '../../game/sim.js';
import { kiliSizeClass, readCellSizeRem, soweliSizeClass } from '../presentation/cellStyle.js';

export function GameGrid({
  state,
  gridShakeGeneration,
}: {
  state: GameState;
  gridShakeGeneration: number;
}) {
  const [shake, setShake] = useState(false);
  const prevGen = useRef(gridShakeGeneration);

  useEffect(() => {
    if (gridShakeGeneration !== prevGen.current) {
      prevGen.current = gridShakeGeneration;
      setShake(true);
    }
  }, [gridShakeGeneration]);

  const cellRem = readCellSizeRem();

  return (
    <div
      className={`grid ${shake ? 'shake' : ''}`}
      style={{ gridTemplateColumns: `repeat(${state.width}, ${cellRem}rem)` }}
      aria-label="ma"
      onAnimationEnd={() => setShake(false)}
    >
      {Array.from({ length: state.height * state.width }, (_, i) => {
        const x = i % state.width;
        const y = (i / state.width) | 0;
        const id = tileAt(state, x, y);
        const here = state.entities.filter((e) => e.x === x && e.y === y);
        here.sort((a, b) => {
          const o: Record<string, number> = { npc: 0, soweli: 1 };
          return (o[a.role] ?? 2) - (o[b.role] ?? 2);
        });
        let npcIdx = 0;
        const base = TILE_EMOJI[id] ?? '';

        return (
          <div className={`cell${id === 'floor' ? ' floor' : ''}`} key={`${x},${y}`}>
            <div className="cell-inner">
              {base ? (
                <span className={`tile-base ${kiliSizeClass(id)}`} aria-hidden={true}>
                  {base}
                </span>
              ) : null}
              {here.map((ent) => {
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
                  <span
                    key={ent.id}
                    className={`entity ${isNpc ? 'npc-layer' : 'soweli-layer'} ${!isNpc ? soweliSizeClass(ent) : ''}`}
                  >
                    {glyph}
                  </span>
                );
              })}
              {state.player.x === x && state.player.y === y ? (
                <span className="player">🧍</span>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
