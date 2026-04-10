import { TASKS, TILE_EMOJI, pickPlayerStart } from './gameData.js';

const gridEl = document.getElementById('grid');
const taskTokiEl = document.getElementById('task-toki');
const progressTextEl = document.getElementById('progress-text');
const winBanner = document.getElementById('win-banner');
const restartBtn = document.getElementById('restart');

let taskIndex = 0;
/** @type {{ width: number, height: number, rows: string[][] }} */
let world;
let player = { x: 0, y: 0 };
let currentTask;

function tileAt(px, py) {
  return world.rows[py]?.[px] ?? 'wall';
}

function renderGrid() {
  gridEl.replaceChildren();
  gridEl.style.gridTemplateColumns = `repeat(${world.width}, 2.75rem)`;

  for (let y = 0; y < world.height; y++) {
    for (let x = 0; x < world.width; x++) {
      const cell = document.createElement('div');
      const id = world.rows[y][x];
      cell.className = 'cell';
      if (id === 'floor') cell.classList.add('floor');

      const inner = document.createElement('div');
      inner.className = 'cell-inner';

      const base = TILE_EMOJI[id] ?? '';
      if (base) {
        const span = document.createElement('span');
        span.textContent = base;
        span.setAttribute('aria-hidden', 'true');
        inner.appendChild(span);
      }

      if (player.x === x && player.y === y) {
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

function loadTask(index) {
  taskIndex = index;
  currentTask = TASKS[index];
  taskTokiEl.textContent = currentTask.toki;
  progressTextEl.textContent = `${index + 1} / ${TASKS.length}`;

  world = currentTask.world();
  player = pickPlayerStart(world, currentTask.seed);
  renderGrid();
}

function tryComplete() {
  const here = tileAt(player.x, player.y);
  if (here !== currentTask.targetTile) {
    gridEl.classList.remove('shake');
    void gridEl.offsetWidth;
    gridEl.classList.add('shake');
    return;
  }
  if (taskIndex + 1 >= TASKS.length) {
    winBanner.hidden = false;
    return;
  }
  loadTask(taskIndex + 1);
}

function move(dx, dy) {
  const nx = player.x + dx;
  const ny = player.y + dy;
  if (nx < 0 || ny < 0 || nx >= world.width || ny >= world.height) return;
  const tile = world.rows[ny][nx];
  if (tile === 'wall') return;
  player = { x: nx, y: ny };
  renderGrid();
}

function onKeydown(e) {
  if (winBanner.hidden === false) return;

  const key = e.key.toLowerCase();
  if (key === 'arrowup' || key === 'w') {
    e.preventDefault();
    move(0, -1);
  } else if (key === 'arrowdown' || key === 's') {
    e.preventDefault();
    move(0, 1);
  } else if (key === 'arrowleft' || key === 'a') {
    e.preventDefault();
    move(-1, 0);
  } else if (key === 'arrowright' || key === 'd') {
    e.preventDefault();
    move(1, 0);
  } else if (key === ' ' || key === 'spacebar') {
    e.preventDefault();
    tryComplete();
  }
}

loadTask(0);

document.addEventListener('keydown', onKeydown);
restartBtn.addEventListener('click', () => {
  winBanner.hidden = true;
  loadTask(0);
});

gridEl.addEventListener('animationend', () => {
  gridEl.classList.remove('shake');
});
