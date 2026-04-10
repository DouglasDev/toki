import type { GameSession, GameSessionSnapshot } from '../../game/gameSession.js';
import { DevBar } from './DevBar.js';

export function Hud({
  session,
  snapshot,
}: {
  session: GameSession;
  snapshot: GameSessionSnapshot;
}) {
  return (
    <section className="hud">
      <div className="task-panel">
        <p className="task-toki" lang="tok">
          {snapshot.taskToki}
        </p>
      </div>
      <div className="progress">
        <span>{snapshot.progressLabel}</span>
      </div>
      <DevBar session={session} />
    </section>
  );
}
