import { useEffect, useRef, useState } from 'react';
import { TILE_EMOJI } from '../../game/gameData.js';
import type { GameSession } from '../../game/gameSession.js';
import type { GameState } from '../../game/types.js';
import { tileAt } from '../../game/sim.js';
import { kiliSizeClass, readCellSizeRem, soweliSizeClass } from '../presentation/cellStyle.js';

export function GameGrid({
  state,
  gridShakeGeneration,
  selectedCell,
  paused,
  gameVersion,
  session,
}: {
  state: GameState;
  gridShakeGeneration: number;
  selectedCell: { x: number; y: number } | null;
  paused: boolean;
  gameVersion: number;
  session: GameSession;
}) {
  const [shake, setShake] = useState(false);
  const prevGen = useRef(gridShakeGeneration);
  const [playerCell, setPlayerCell] = useState(() => session.getPlayerVisualCell());

  useEffect(() => {
    if (gridShakeGeneration !== prevGen.current) {
      prevGen.current = gridShakeGeneration;
      setShake(true);
    }
  }, [gridShakeGeneration]);

  useEffect(() => {
    setPlayerCell(session.getPlayerVisualCell());
  }, [session, gameVersion]);

  useEffect(() => {
    if (paused) {
      session.resetGridClock();
      setPlayerCell(session.getPlayerVisualCell());
      return;
    }
    let id = 0;
    const loop = (t: number) => {
      session.tickGrid(t);
      setPlayerCell(session.getPlayerVisualCell());
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [session, paused]);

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
        const selected = selectedCell?.x === x && selectedCell?.y === y;

        return (
          <button
            type="button"
            className={`cell${id === 'floor' ? ' floor' : ''}${selected ? ' selected' : ''}`}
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
              {playerCell.x === x && playerCell.y === y ? (
                <span className="player">🧍</span>
              ) : null}
            </div>
          </button>
        );
      })}
    </div>
  );
}
