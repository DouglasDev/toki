import { useEffect } from 'react';
import type { GameSession } from '../../game/gameSession.js';

/**
 * Maps keyboard input to `GameSession` methods. Stays out of React render path.
 */
export function useGameKeyboard(session: GameSession): void {
  useEffect(() => {
    const onKeydown = (e: KeyboardEvent) => {
      const snap = session.getSnapshot();
      if (snap.winOpen || snap.loseOpen) return;

      const key = e.key.toLowerCase();
      if (key === ' ' || key === 'spacebar') {
        e.preventDefault();
        session.primaryAction();
      }
    };

    window.addEventListener('keydown', onKeydown);
    return () => window.removeEventListener('keydown', onKeydown);
  }, [session]);
}
