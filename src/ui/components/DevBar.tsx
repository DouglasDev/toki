import type { GameSession } from '../../game/gameSession.js';

export function DevBar({ session }: { session: GameSession }) {
  return (
    <div className="dev-bar">
      <button type="button" className="dev-btn" onClick={() => session.resetStage()}>
        Reset stage
      </button>
      <button type="button" className="dev-btn" onClick={() => session.skipStage()}>
        Skip stage
      </button>
    </div>
  );
}
