import type {
  ActionResult,
  EatTarget,
  Entity,
  GameState,
  KiliCell,
  LastAte,
  SoweliVariant,
  StepResult,
  ThoughtRow,
  TileId,
  Vec2,
} from './types.js';

function manhattan(a: Vec2, b: Vec2): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

/** One step toward `to`, axis with larger delta first. */
function stepToward(from: Vec2, to: Vec2): Vec2 | null {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (dx === 0 && dy === 0) return null;
  if (Math.abs(dx) >= Math.abs(dy)) {
    if (dx !== 0) return { x: from.x + Math.sign(dx), y: from.y };
    return { x: from.x, y: from.y + Math.sign(dy) };
  }
  if (dy !== 0) return { x: from.x, y: from.y + Math.sign(dy) };
  return { x: from.x + Math.sign(dx), y: from.y };
}

function inBounds(s: GameState, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < s.width && y < s.height;
}

export function tileAt(s: GameState, x: number, y: number): TileId {
  const row = s.rows[y];
  return row?.[x] ?? 'wall';
}

function isWalkableTile(t: TileId): boolean {
  return t === 'floor' || t === 'exit' || t.startsWith('kili');
}

function blockingEntityAt(s: GameState, x: number, y: number, excludeId: string | null): Entity | null {
  for (const e of s.entities) {
    if (e.id === excludeId || e.caught || e.escaped) continue;
    if (e.x === x && e.y === y) return e;
  }
  return null;
}

function soweliAt(s: GameState, x: number, y: number): Entity | undefined {
  return s.entities.find(
    (e) => e.role === 'soweli' && e.x === x && e.y === y && !e.caught && !e.escaped,
  );
}

function canPlayerEnter(s: GameState, x: number, y: number): boolean {
  if (!inBounds(s, x, y)) return false;
  const t = tileAt(s, x, y);
  if (t === 'wall') return false;
  if (s.mode === 'flee_bad_kili' && t === 'kili_rotten') return false;

  const blocker = blockingEntityAt(s, x, y, null);
  if (!blocker) return isWalkableTile(t);
  if (blocker.role === 'npc') return false;
  if (blocker.role === 'soweli') return s.dogFriendly;
  return false;
}

function canNpcEnter(s: GameState, x: number, y: number, npcId: string): boolean {
  if (!inBounds(s, x, y)) return false;
  const t = tileAt(s, x, y);
  if (t === 'wall') return false;
  if (t === 'exit') return s.mode === 'flee_bad_soweli';
  if (!isWalkableTile(t)) return false;

  const blocker = blockingEntityAt(s, x, y, npcId);
  if (!blocker) return true;
  if (blocker.role === 'npc') return false;
  if (blocker.role === 'soweli' && !s.dogFriendly) return false;
  return false;
}

function canDogEnter(s: GameState, x: number, y: number): boolean {
  if (!inBounds(s, x, y)) return false;
  const t = tileAt(s, x, y);
  if (t === 'wall') return false;
  return isWalkableTile(t);
}

function nearestFrom(pts: Vec2[], pos: Vec2): Vec2 | null {
  let best: Vec2 | null = null;
  let d = 1e9;
  for (const p of pts) {
    const m = manhattan(pos, p);
    if (m < d) {
      d = m;
      best = p;
    }
  }
  return best;
}

function allKiliCells(s: GameState): KiliCell[] {
  const cells: KiliCell[] = [];
  for (let y = 0; y < s.height; y++) {
    for (let x = 0; x < s.width; x++) {
      const t = tileAt(s, x, y);
      if (t.startsWith('kili')) cells.push({ x, y, t });
    }
  }
  return cells;
}

type NpcDestFn = (s: GameState, npc: Entity) => Vec2 | null;

function tryMoveNpc(s: GameState, npc: Entity, destFn: NpcDestFn): void {
  const dest = destFn(s, npc);
  if (!dest) return;
  const nx = dest.x;
  const ny = dest.y;
  if (!canNpcEnter(s, nx, ny, npc.id)) return;
  const t = tileAt(s, nx, ny);
  npc.x = nx;
  npc.y = ny;
  if (t.startsWith('kili')) {
    const raw = t.replace('kili_', '');
    const kind: LastAte = raw === 'rotten' ? 'rotten' : (raw as EatTarget);
    s.rows[ny][nx] = 'floor';
    npc.lastAte = kind;
  }
}

function npcTargetExit(s: GameState, npc: Entity): Vec2 | null {
  if (!s.exit || npc.caught || npc.escaped) return null;
  return stepToward(npc, s.exit);
}

function npcTargetDogPona(s: GameState, npc: Entity): Vec2 | null {
  const dog = s.entities.find((e) => e.role === 'soweli' && e.variant === 'pona');
  if (!dog) return null;
  return stepToward(npc, dog);
}

function npcTargetNearestKili(s: GameState, npc: Entity): Vec2 | null {
  const kilis = allKiliCells(s);
  if (!kilis.length) return null;
  const nearest = nearestFrom(
    kilis.map((c) => ({ x: c.x, y: c.y })),
    npc,
  );
  if (!nearest) return null;
  return stepToward(npc, nearest);
}

function npcTargetNearestRotten(s: GameState, npc: Entity): Vec2 | null {
  const rotten = allKiliCells(s).filter((c) => c.t === 'kili_rotten');
  if (!rotten.length) return null;
  const nearest = nearestFrom(
    rotten.map((c) => ({ x: c.x, y: c.y })),
    npc,
  );
  if (!nearest) return null;
  return stepToward(npc, nearest);
}

function npcTargetSoweliVariant(s: GameState, npc: Entity, variant: SoweliVariant): Vec2 | null {
  const dog = s.entities.find((e) => e.role === 'soweli' && e.variant === variant);
  if (!dog) return null;
  return stepToward(npc, dog);
}

export function runNpcTurns(s: GameState): void {
  const npcs = s.entities.filter((e) => e.role === 'npc');
  for (const npc of npcs) {
    if (npc.caught || npc.escaped) continue;
    if (s.mode === 'flee_bad_soweli') {
      tryMoveNpc(s, npc, npcTargetExit);
    } else if (s.mode === 'greet_soweli') {
      tryMoveNpc(s, npc, npcTargetDogPona);
    } else if (s.mode === 'eat_kili') {
      tryMoveNpc(s, npc, npcTargetNearestKili);
    } else if (s.mode === 'flee_bad_kili') {
      tryMoveNpc(s, npc, npcTargetNearestRotten);
    } else if (s.mode === 'greet_lili_soweli') {
      tryMoveNpc(s, npc, (st, n) => npcTargetSoweliVariant(st, n, 'lili'));
    } else if (s.mode === 'greet_suli_soweli') {
      tryMoveNpc(s, npc, (st, n) => npcTargetSoweliVariant(st, n, 'suli'));
    }
  }

  for (const npc of npcs) {
    if (s.exit && npc.x === s.exit.x && npc.y === s.exit.y && !npc.caught) {
      npc.escaped = true;
    }
  }
}

function chaseTargets(s: GameState): Vec2[] {
  const pts: Vec2[] = [{ ...s.player }];
  for (const e of s.entities) {
    if (e.role === 'npc' && !e.caught && !e.escaped) pts.push({ x: e.x, y: e.y });
  }
  return pts;
}

function runDogTurn(s: GameState): StepResult {
  const dog = s.entities.find((e) => e.role === 'soweli' && e.variant === 'ike');
  if (!dog || s.dogFriendly) return null;

  const targets = chaseTargets(s);
  const pick = nearestFrom(targets, dog);
  if (!pick) return null;
  const next = stepToward(dog, pick);
  if (!next || !canDogEnter(s, next.x, next.y)) return null;
  dog.x = next.x;
  dog.y = next.y;

  if (dog.x === s.player.x && dog.y === s.player.y) return 'lose';

  for (const e of s.entities) {
    if (e.role === 'npc' && e.x === dog.x && e.y === dog.y && !e.escaped) {
      e.caught = true;
    }
  }
  return null;
}

function checkPlayerCaughtByDog(s: GameState): StepResult {
  const dog = s.entities.find((e) => e.role === 'soweli' && e.variant === 'ike');
  if (!dog || s.dogFriendly) return null;
  if (dog.x === s.player.x && dog.y === s.player.y) return 'lose';
  return null;
}

export function applyExitTile(s: GameState): void {
  if (s.exit) {
    const { x, y } = s.exit;
    if (inBounds(s, x, y) && tileAt(s, x, y) !== 'wall') {
      s.rows[y][x] = 'exit';
    }
  }
}

export function tryMovePlayer(s: GameState, dx: number, dy: number): boolean {
  const nx = s.player.x + dx;
  const ny = s.player.y + dy;
  if (!canPlayerEnter(s, nx, ny)) return false;
  s.player.x = nx;
  s.player.y = ny;
  return true;
}

/** Tile rules for pathfinding (walls + rotten); character collisions handled by Grid Engine. */
export function tileWalkableForPlayer(state: GameState, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= state.width || y >= state.height) return false;
  const t = tileAt(state, x, y);
  if (t === 'wall') return false;
  if (state.mode === 'flee_bad_kili' && t === 'kili_rotten') return false;
  return t === 'floor' || t === 'exit' || t.startsWith('kili');
}

export function evaluatePlayerStanding(state: GameState): StepResult {
  if (state.exit && state.player.x === state.exit.x && state.player.y === state.exit.y) {
    if (state.mode === 'flee_bad_soweli' || state.mode === 'flee_bad_kili') return 'win';
  }
  return checkPlayerCaughtByDog(state);
}

/** One autonomous tick: NPCs then dog (used on a timer, not after each player step). */
export function runAutonomousStep(state: GameState): StepResult {
  runNpcTurns(state);
  let r = checkPlayerCaughtByDog(state);
  if (r) return r;
  r = runDogTurn(state);
  if (r) return r;
  return checkPlayerCaughtByDog(state);
}

/** @deprecated NPCs advance on a timer; use `evaluatePlayerStanding` after each player tile. */
export function afterPlayerStep(s: GameState): StepResult {
  return evaluatePlayerStanding(s);
}

export function tryPlayerAction(s: GameState): ActionResult {
  const { x, y } = s.player;
  const t = tileAt(s, x, y);

  if (s.mode === 'eat_kili') {
    if (!t.startsWith('kili')) {
      return 'bad';
    }
    const kind: EatTarget | null =
      t === 'kili_s' ? 's' : t === 'kili_m' ? 'm' : t === 'kili_l' ? 'l' : null;
    if (!kind) {
      return 'bad';
    }
    const target = s.eatTarget;
    if (target && kind === target) {
      s.rows[y][x] = 'floor';
      return 'win';
    }
    s.rows[y][x] = 'floor';
    s.playerAteWrong = true;
    return 'bad';
  }

  if (s.mode === 'greet_soweli') {
    const dog = soweliAt(s, x, y);
    if (dog && dog.variant === 'pona') return 'win';
    return 'bad';
  }

  if (s.mode === 'greet_lili_soweli') {
    const dog = soweliAt(s, x, y);
    if (dog && dog.variant === 'lili') return 'win';
    return 'bad';
  }

  if (s.mode === 'greet_suli_soweli') {
    const dog = soweliAt(s, x, y);
    if (dog && dog.variant === 'suli') return 'win';
    return 'bad';
  }

  return 'noop';
}

function distToNearestBadDog(s: GameState): number {
  const dog = s.entities.find((e) => e.role === 'soweli' && e.variant === 'ike');
  if (!dog) return 99;
  return manhattan(s.player, dog);
}

function npcEatThought(s: GameState, npc: Entity): string | null {
  if (!npc.lastAte || s.mode !== 'eat_kili') return null;
  const ok = s.eatTarget;
  if (!ok) return null;
  if (npc.lastAte === ok) return '😊';
  return '🤢';
}

function npcThought(s: GameState, npc: Entity): string {
  if (npc.caught) return '😵';
  if (npc.escaped) return '😌';
  if (npc.lastAte === 'rotten') return '🤢';
  const eatT = npcEatThought(s, npc);
  if (eatT) return eatT;
  const dog = s.entities.find((e) => e.role === 'soweli' && e.variant === 'ike');
  if (dog && manhattan(npc, dog) <= 2) return '😰';
  if (s.exit && s.mode === 'flee_bad_soweli') return '🏃';
  if (s.mode === 'greet_soweli') return '😊';
  if (s.mode === 'eat_kili') return '🤔';
  if (s.mode === 'flee_bad_kili') return '😰';
  if (s.mode === 'greet_lili_soweli' || s.mode === 'greet_suli_soweli') return '🙂';
  return '·';
}

function soweliThought(_s: GameState, e: Entity): string {
  if (e.variant === 'ike') return '😠';
  if (e.variant === 'pona') return '😊';
  if (e.variant === 'lili') return '🥺';
  if (e.variant === 'suli') return '😌';
  return '🐕';
}

export function buildThoughts(s: GameState): ThoughtRow[] {
  const rows: ThoughtRow[] = [];

  const pd = distToNearestBadDog(s);
  let pThought = '🙂';
  if (s.playerAteWrong) pThought = '🤢';
  else if (pd <= 1) pThought = '😱';
  else if (pd <= 3) pThought = '😨';
  else if (s.mode === 'flee_bad_kili') pThought = '😰';
  else if (s.mode === 'eat_kili') pThought = '🤔';

  rows.push({ key: 'p', glyph: '🧍', bubble: pThought });

  let npcIdx = 0;
  for (const e of s.entities) {
    if (e.role === 'npc') {
      rows.push({
        key: e.id,
        glyph: npcIdx % 2 ? '🧒' : '🧑',
        bubble: npcThought(s, e),
      });
      npcIdx += 1;
    } else if (e.role === 'soweli') {
      rows.push({
        key: e.id,
        glyph: '🐕',
        bubble: soweliThought(s, e),
      });
    }
  }

  return rows;
}
