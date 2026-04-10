import { buildThoughts } from '../../game/sim.js';
import type { GameState } from '../../game/types.js';

export function ThoughtPanel({ state }: { state: GameState }) {
  const rows = buildThoughts(state);
  return (
    <aside className="thoughts" aria-label="toki lawa">
      {rows.map((row) => (
        <div className="thought-row" key={row.key}>
          <span className="thought-glyph">{row.glyph}</span>
          <span className="thought-bubble">{row.bubble}</span>
        </div>
      ))}
    </aside>
  );
}
