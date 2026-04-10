import type { GameSession } from '../../game/gameSession.js';

export function GameOverlays({
  session,
  winOpen,
  loseOpen,
}: {
  session: GameSession;
  winOpen: boolean;
  loseOpen: boolean;
}) {
  return (
    <>
      <div className="win-banner" hidden={!winOpen}>
        <p lang="tok">pona!</p>
        <button type="button" lang="tok" onClick={() => session.restartGame()}>
          sin
        </button>
      </div>
      <div className="win-banner lose-banner" hidden={!loseOpen}>
        <p lang="tok">ike!</p>
        <button type="button" lang="tok" onClick={() => session.resetStage()}>
          sin
        </button>
      </div>
    </>
  );
}
