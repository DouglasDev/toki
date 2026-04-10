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
      if (key === 'arrowup' || key === 'w') {
        e.preventDefault();
        session.move(0, -1);
      } else if (key === 'arrowdown' || key === 's') {
        e.preventDefault();
        session.move(0, 1);
      } else if (key === 'arrowleft' || key === 'a') {
        e.preventDefault();
        session.move(-1, 0);
      } else if (key === 'arrowright' || key === 'd') {
        e.preventDefault();
        session.move(1, 0);
      } else if (key === ' ' || key === 'spacebar') {
        e.preventDefault();
        session.primaryAction();
      }
    };

    window.addEventListener('keydown', onKeydown);
    return () => window.removeEventListener('keydown', onKeydown);
  }, [session]);
}
