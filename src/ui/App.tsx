import { GameSessionProvider, useGameSession, useGameSnapshot } from './context/GameSessionContext.js';
import { useGameKeyboard } from './hooks/useGameKeyboard.js';
import { GameGrid } from './components/GameGrid.js';
import { GameOverlays } from './components/GameOverlays.js';
import { Header } from './components/Header.js';
import { Hud } from './components/Hud.js';
import { KeyLegend } from './components/KeyLegend.js';
import { ThoughtPanel } from './components/ThoughtPanel.js';

function GameShell() {
  const session = useGameSession();
  const snapshot = useGameSnapshot();

  useGameKeyboard(session);

  return (
    <div id="app">
      <Header />
      <Hud session={session} snapshot={snapshot} />
      <div className="play-row">
        <div className="world-wrap">
          <GameGrid
            state={snapshot.state}
            gridShakeGeneration={snapshot.gridShakeGeneration}
            selectedCell={snapshot.selectedCell}
            paused={snapshot.winOpen || snapshot.loseOpen}
            gameVersion={snapshot.version}
            session={session}
          />
        </div>
        <ThoughtPanel state={snapshot.state} />
      </div>
      <KeyLegend />
      <GameOverlays session={session} winOpen={snapshot.winOpen} loseOpen={snapshot.loseOpen} />
    </div>
  );
}

export function App() {
  return (
    <GameSessionProvider>
      <GameShell />
    </GameSessionProvider>
  );
}
