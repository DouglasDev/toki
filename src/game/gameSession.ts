import type { GameState } from './types.js';
import { TASKS } from './gameData.js';
import {
  afterPlayerStep,
  applyExitTile,
  tryMovePlayer,
  tryPlayerAction,
} from './sim.js';

/**
 * Immutable snapshot for UI layers (React today, another renderer tomorrow).
 * `version` bumps whenever gameplay state changes so external stores can subscribe.
 */
export interface GameSessionSnapshot {
  readonly version: number;
  readonly state: GameState;
  readonly taskIndex: number;
  readonly taskToki: string;
  readonly progressLabel: string;
  readonly winOpen: boolean;
  readonly loseOpen: boolean;
  readonly gridShakeGeneration: number;
}

type Listener = () => void;

/**
 * Headless session: owns task flow + mutable `GameState`, no DOM.
 * UI binds via `subscribe` / `getSnapshot` (e.g. React `useSyncExternalStore`).
 */
export class GameSession {
  private state!: GameState;
  private taskIndex = 0;
  private winOpen = false;
  private loseOpen = false;
  private gridShakeGeneration = 0;
  private serial = 0;
  private snapshot!: GameSessionSnapshot;
  private readonly listeners = new Set<Listener>();

  constructor() {
    this.loadTask(0);
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getSnapshot(): GameSessionSnapshot {
    return this.snapshot;
  }

  private emit(): void {
    this.serial += 1;
    this.snapshot = this.buildSnapshot();
    for (const l of this.listeners) {
      l();
    }
  }

  private buildSnapshot(): GameSessionSnapshot {
    const task = TASKS[this.taskIndex];
    return Object.freeze({
      version: this.serial,
      state: this.state,
      taskIndex: this.taskIndex,
      taskToki: task?.toki ?? '',
      progressLabel: `${this.taskIndex + 1} / ${TASKS.length}`,
      winOpen: this.winOpen,
      loseOpen: this.loseOpen,
      gridShakeGeneration: this.gridShakeGeneration,
    });
  }

  private loadTask(index: number): void {
    const task = TASKS[index];
    if (!task) throw new Error(`Invalid task index ${index}`);
    this.taskIndex = index;
    this.state = task.init();
    applyExitTile(this.state);
    this.gridShakeGeneration = 0;
    this.emit();
  }

  private advanceOrShowWin(): void {
    if (this.taskIndex + 1 >= TASKS.length) {
      this.winOpen = true;
    } else {
      this.loadTask(this.taskIndex + 1);
      return;
    }
    this.emit();
  }

  move(dx: number, dy: number): void {
    if (this.winOpen || this.loseOpen) return;
    if (!tryMovePlayer(this.state, dx, dy)) return;
    const r = afterPlayerStep(this.state);
    if (r === 'win') this.advanceOrShowWin();
    else if (r === 'lose') this.loseOpen = true;
    this.emit();
  }

  primaryAction(): void {
    if (this.winOpen || this.loseOpen) return;
    const r = tryPlayerAction(this.state);
    if (r === 'win') this.advanceOrShowWin();
    else if (r === 'bad') {
      this.gridShakeGeneration += 1;
    }
    this.emit();
  }

  restartGame(): void {
    this.winOpen = false;
    this.loseOpen = false;
    this.loadTask(0);
  }

  resetStage(): void {
    this.winOpen = false;
    this.loseOpen = false;
    this.loadTask(this.taskIndex);
  }

  /** Debug: skip to next stage without completing the current one. */
  skipStage(): void {
    this.winOpen = false;
    this.loseOpen = false;
    this.advanceOrShowWin();
  }
}
