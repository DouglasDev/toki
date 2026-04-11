import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { GameSession, type GameSessionSnapshot } from '../../game/gameSession.js';

const GameSessionContext = createContext<GameSession | null>(null);

export function GameSessionProvider({ children }: { children: ReactNode }) {
  const ref = useRef<GameSession | null>(null);
  if (!ref.current) {
    ref.current = new GameSession();
  }
  useEffect(() => {
    return () => {
      ref.current?.dispose();
      // Strict Mode remounts without recreating `useRef`; clear so the next mount
      // runs `new GameSession()` instead of reusing a disposed session.
      ref.current = null;
    };
  }, []);
  return (
    <GameSessionContext.Provider value={ref.current}>{children}</GameSessionContext.Provider>
  );
}

export function useGameSession(): GameSession {
  const session = useContext(GameSessionContext);
  if (!session) {
    throw new Error('useGameSession must be used within GameSessionProvider');
  }
  return session;
}

/** Subscribe to session changes; safe for React concurrent features. */
export function useGameSnapshot(): GameSessionSnapshot {
  const session = useGameSession();
  return useSyncExternalStore(
    (onChange) => session.subscribe(onChange),
    () => session.getSnapshot(),
    () => session.getSnapshot(),
  );
}
