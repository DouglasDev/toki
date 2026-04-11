import { Subscription } from 'rxjs';
import type { GameState, Vec2 } from './types.js';
import { TASKS } from './gameData.js';
import {
  applyExitTile,
  evaluatePlayerStanding,
  runAutonomousStep,
  tileWalkableForPlayer,
  tryPlayerAction,
} from './sim.js';
import { createGridEngineForState } from './gridAdapter.js';
import { Direction, type GridEngineHeadless } from 'grid-engine';

/** Must match `MAX_MOVEMENT_PROGRESS` in grid-engine’s `GridCharacter`. */
const GE_MOVEMENT_PROGRESS_MAX = 1000;

function directionToTileDelta(d: Direction): { x: number; y: number } {
  switch (d) {
    case Direction.LEFT:
      return { x: -1, y: 0 };
    case Direction.RIGHT:
      return { x: 1, y: 0 };
    case Direction.UP:
      return { x: 0, y: -1 };
    case Direction.DOWN:
      return { x: 0, y: 1 };
    case Direction.UP_LEFT:
      return { x: -1, y: -1 };
    case Direction.UP_RIGHT:
      return { x: 1, y: -1 };
    case Direction.DOWN_LEFT:
      return { x: -1, y: 1 };
    case Direction.DOWN_RIGHT:
      return { x: 1, y: 1 };
    default:
      return { x: 0, y: 0 };
  }
}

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
  /** Bumps only when a task layout is loaded (new / reset stage); use to reset motion overlays. */
  readonly layoutGeneration: number;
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

  private grid: GridEngineHeadless | null = null;
  private readonly gridSubs: Subscription[] = [];
  private playerPathSub: Subscription | null = null;
  private npcIntervalId: ReturnType<typeof setInterval> | null = null;
  private lastGridNow = 0;
  private layoutGeneration = 0;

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

  /** Call each frame while the grid is active so path movement can progress. */
  tickGrid(nowMs: number): void {
    if (!this.grid || this.winOpen || this.loseOpen) return;
    const deltaMs =
      this.lastGridNow === 0 ? 16 : Math.min(120, nowMs - this.lastGridNow);
    this.lastGridNow = nowMs;
    this.grid.update(0, deltaMs);
  }

  /** Reset grid clock after pauses (e.g. overlay open). */
  resetGridClock(): void {
    this.lastGridNow = 0;
  }

  /**
   * Fractional tile position for rendering. `getPosition()` is the current *tile*
   * (integer until a step completes); while moving we blend toward the next tile
   * using `getMovementProgress()` like the Phaser renderer does internally.
   */
  getPlayerWorldPosition(): Vec2 {
    if (!this.grid) return { ...this.state.player };
    const base = this.grid.getPosition('player');
    if (!this.grid.isMoving('player')) {
      return { x: base.x, y: base.y };
    }
    const dir = this.grid.getFacingDirection('player');
    const step = directionToTileDelta(dir);
    const t = this.grid.getMovementProgress('player') / GE_MOVEMENT_PROGRESS_MAX;
    return {
      x: base.x + step.x * t,
      y: base.y + step.y * t,
    };
  }

  dispose(): void {
    this.stopNpcTimer();
    this.disposeGrid();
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
      layoutGeneration: this.layoutGeneration,
    });
  }

  private clearGridSubs(): void {
    for (const s of this.gridSubs) {
      s.unsubscribe();
    }
    this.gridSubs.length = 0;
    this.playerPathSub?.unsubscribe();
    this.playerPathSub = null;
  }

  private disposeGrid(): void {
    this.clearGridSubs();
    this.grid = null;
    this.lastGridNow = 0;
  }

  private initGrid(): void {
    this.grid = createGridEngineForState(this.state);

    const posSub = this.grid.positionChangeFinished().subscribe((ev) => {
      if (ev.charId !== 'player') return;
      this.syncStateFromGrid();
      const r = evaluatePlayerStanding(this.state);
      if (r === 'win') queueMicrotask(() => this.advanceOrShowWin());
      else if (r === 'lose') {
        this.loseOpen = true;
        this.emit();
      } else {
        this.emit();
      }
    });
    this.gridSubs.push(posSub);
  }

  private syncStateFromGrid(): void {
    if (!this.grid) return;
    const pp = this.grid.getPosition('player');
    this.state.player.x = Math.round(pp.x);
    this.state.player.y = Math.round(pp.y);
    for (const e of this.state.entities) {
      if (!this.grid.hasCharacter(e.id)) continue;
      const p = this.grid.getPosition(e.id);
      e.x = Math.round(p.x);
      e.y = Math.round(p.y);
    }
  }

  private syncGridFromState(): void {
    if (!this.grid) return;
    for (const e of this.state.entities) {
      if (!this.grid.hasCharacter(e.id)) continue;
      this.grid.stopMovement(e.id);
      this.grid.setPosition(e.id, { x: e.x, y: e.y });
    }
  }

  private startNpcTimer(): void {
    this.stopNpcTimer();
    this.npcIntervalId = setInterval(() => this.onNpcTick(), 2000);
  }

  private stopNpcTimer(): void {
    if (this.npcIntervalId != null) {
      clearInterval(this.npcIntervalId);
      this.npcIntervalId = null;
    }
  }

  private onNpcTick(): void {
    if (this.winOpen || this.loseOpen || !this.grid) return;
    if (this.grid.isMoving('player')) return;

    const r = runAutonomousStep(this.state);
    this.syncGridFromState();
    const r2 = evaluatePlayerStanding(this.state);
    const lose = r === 'lose' || r2 === 'lose';
    const win = r === 'win' || r2 === 'win';
    if (win) this.advanceOrShowWin();
    else if (lose) this.loseOpen = true;
    this.emit();
  }

  private loadTask(index: number): void {
    const task = TASKS[index];
    if (!task) throw new Error(`Invalid task index ${index}`);
    this.stopNpcTimer();
    this.disposeGrid();

    this.taskIndex = index;
    this.state = task.init();
    applyExitTile(this.state);
    this.gridShakeGeneration = 0;
    this.layoutGeneration += 1;

    this.initGrid();
    this.startNpcTimer();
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

  clickCell(x: number, y: number): void {
    if (this.winOpen || this.loseOpen || !this.grid) {
      return;
    }
    if (x < 0 || y < 0 || x >= this.state.width || y >= this.state.height) {
      return;
    }
    if (!tileWalkableForPlayer(this.state, x, y)) {
      return;
    }

    this.grid.stopMovement('player');
    this.syncStateFromGrid();

    this.playerPathSub?.unsubscribe();
    const moveToConfig = {
      isPositionAllowedFn: (pos: { x: number; y: number }) =>
        tileWalkableForPlayer(this.state, pos.x, pos.y),
    };
    this.playerPathSub = this.grid.moveTo('player', { x, y }, moveToConfig).subscribe({
      error: () => {
        /* moveTo can error if blocked; ignore */
      },
    });

    this.emit();
  }

  primaryAction(): void {
    if (this.winOpen || this.loseOpen) return;
    if (this.grid?.isMoving('player')) {
      this.grid.stopMovement('player');
      this.syncStateFromGrid();
    }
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
