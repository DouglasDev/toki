import { TASKS, TILE_EMOJI } from './gameData.js';
import type { Entity, GameState, TileId } from './types.js';
import {
  applyExitTile,
  afterPlayerStep,
  buildThoughts,
  tileAt,
  tryMovePlayer,
  tryPlayerAction,
} from './sim.js';

function mustGetElementById<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing element #${id}`);
  return el as T;
}

const gridEl = mustGetElementById<HTMLDivElement>('grid');
const thoughtsEl = mustGetElementById<HTMLElement>('thoughts');
const taskTokiEl = mustGetElementById<HTMLElement>('task-toki');
const progressTextEl = mustGetElementById<HTMLElement>('progress-text');
const winBanner = mustGetElementById<HTMLElement>('win-banner');
const loseBanner = mustGetElementById<HTMLElement>('lose-banner');
const restartBtn = mustGetElementById<HTMLButtonElement>('restart');
const restartLoseBtn = mustGetElementById<HTMLButtonElement>('restart-lose');
const resetStageBtn = mustGetElementById<HTMLButtonElement>('reset-stage');
const skipStageBtn = mustGetElementById<HTMLButtonElement>('skip-stage');

function cellSizeRem(): number {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--cell-size').trim();
  const n = parseFloat(raw);
  return Number.isFinite(n) ? n : 5.5;
}

let taskIndex = 0;
let state: GameState;

function kiliSizeClass(t: TileId): string {
  if (t === 'kili_s') return 'kili-s';
  if (t === 'kili_m') return 'kili-m';
  if (t === 'kili_l') return 'kili-l';
  if (t === 'kili_rotten') return 'kili-rotten';
  return '';
}

function soweliSizeClass(e: Entity): string {
  if (e.variant === 'lili') return 'soweli-lili';
  if (e.variant === 'suli') return 'soweli-suli';
  return 'soweli-norm';
}

function renderThoughts(): void {
  thoughtsEl.replaceChildren();
  for (const row of buildThoughts(state)) {
    const line = document.createElement('div');
    line.className = 'thought-row';
    const g = document.createElement('span');
    g.className = 'thought-glyph';
    g.textContent = row.glyph;
    const b = document.createElement('span');
    b.className = 'thought-bubble';
    b.textContent = row.bubble;
    line.appendChild(g);
    line.appendChild(b);
    thoughtsEl.appendChild(line);
  }
}

function renderGrid(): void {
  gridEl.replaceChildren();
  gridEl.style.gridTemplateColumns = `repeat(${state.width}, ${cellSizeRem()}rem)`;

  for (let y = 0; y < state.height; y++) {
    for (let x = 0; x < state.width; x++) {
      const cell = document.createElement('div');
      const id = tileAt(state, x, y);
      cell.className = 'cell';
      if (id === 'floor') cell.classList.add('floor');

      const inner = document.createElement('div');
      inner.className = 'cell-inner';

      const base = TILE_EMOJI[id] ?? '';
      if (base) {
        const span = document.createElement('span');
        span.textContent = base;
        span.className = `tile-base ${kiliSizeClass(id)}`;
        span.setAttribute('aria-hidden', 'true');
        inner.appendChild(span);
      }

      const here = state.entities.filter((e) => e.x === x && e.y === y);
      here.sort((a, b) => {
        const o: Record<string, number> = { npc: 0, soweli: 1 };
        return (o[a.role] ?? 2) - (o[b.role] ?? 2);
      });
      let npcIdx = 0;
      for (const ent of here) {
        const sp = document.createElement('span');
        sp.className = `entity ${ent.role === 'npc' ? 'npc-layer' : 'soweli-layer'} ${ent.role === 'soweli' ? soweliSizeClass(ent) : ''}`;
        if (ent.role === 'npc') {
          sp.textContent = ent.caught ? '🧎' : npcIdx % 2 ? '🧒' : '🧑';
          npcIdx += 1;
        } else {
          sp.textContent = '🐕';
        }
        inner.appendChild(sp);
      }

      if (state.player.x === x && state.player.y === y) {
        const p = document.createElement('span');
        p.className = 'player';
        p.textContent = '🧍';
        inner.appendChild(p);
      }

      cell.appendChild(inner);
      gridEl.appendChild(cell);
    }
  }
}

function renderAll(): void {
  renderGrid();
  renderThoughts();
}

function loadTask(index: number): void {
  taskIndex = index;
  const task = TASKS[index];
  if (!task) throw new Error(`Invalid task index ${index}`);
  taskTokiEl.textContent = task.toki;
  progressTextEl.textContent = `${index + 1} / ${TASKS.length}`;

  state = task.init();
  applyExitTile(state);
  renderAll();
}

function advanceWin(): void {
  if (taskIndex + 1 >= TASKS.length) {
    winBanner.hidden = false;
    return;
  }
  loadTask(taskIndex + 1);
}

function shake(el: HTMLElement): void {
  el.classList.remove('shake');
  void el.offsetWidth;
  el.classList.add('shake');
}

function onKeydown(e: KeyboardEvent): void {
  if (winBanner.hidden === false || loseBanner.hidden === false) return;

  const key = e.key.toLowerCase();
  if (key === 'arrowup' || key === 'w') {
    e.preventDefault();
    if (tryMovePlayer(state, 0, -1)) {
      const r = afterPlayerStep(state);
      if (r === 'win') advanceWin();
      else if (r === 'lose') loseBanner.hidden = false;
      renderAll();
    }
  } else if (key === 'arrowdown' || key === 's') {
    e.preventDefault();
    if (tryMovePlayer(state, 0, 1)) {
      const r = afterPlayerStep(state);
      if (r === 'win') advanceWin();
      else if (r === 'lose') loseBanner.hidden = false;
      renderAll();
    }
  } else if (key === 'arrowleft' || key === 'a') {
    e.preventDefault();
    if (tryMovePlayer(state, -1, 0)) {
      const r = afterPlayerStep(state);
      if (r === 'win') advanceWin();
      else if (r === 'lose') loseBanner.hidden = false;
      renderAll();
    }
  } else if (key === 'arrowright' || key === 'd') {
    e.preventDefault();
    if (tryMovePlayer(state, 1, 0)) {
      const r = afterPlayerStep(state);
      if (r === 'win') advanceWin();
      else if (r === 'lose') loseBanner.hidden = false;
      renderAll();
    }
  } else if (key === ' ' || key === 'spacebar') {
    e.preventDefault();
    const r = tryPlayerAction(state);
    if (r === 'win') advanceWin();
    else if (r === 'bad') shake(gridEl);
    renderAll();
  }
}

function restart(): void {
  winBanner.hidden = true;
  loseBanner.hidden = true;
  loadTask(0);
}

function resetCurrentStage(): void {
  winBanner.hidden = true;
  loseBanner.hidden = true;
  loadTask(taskIndex);
}

function skipCurrentStage(): void {
  winBanner.hidden = true;
  loseBanner.hidden = true;
  advanceWin();
}

loadTask(0);

document.addEventListener('keydown', onKeydown);
restartBtn.addEventListener('click', restart);
restartLoseBtn.addEventListener('click', resetCurrentStage);
resetStageBtn.addEventListener('click', resetCurrentStage);
skipStageBtn.addEventListener('click', skipCurrentStage);

gridEl.addEventListener('animationend', () => {
  gridEl.classList.remove('shake');
});
