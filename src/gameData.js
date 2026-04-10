/** Worlds + task initial state. Meaning is shown through play, not glosses. */

export const TILE_EMOJI = {
  floor: '',
  wall: '⬛',
  exit: '🚪',
  kili_s: '🍎',
  kili_m: '🍎',
  kili_l: '🍎',
  kili_rotten: '🍎',
};

/** @typedef {{ id: string, role: 'npc' | 'soweli', x: number, y: number, variant?: 'lili' | 'suli', caught?: boolean, escaped?: boolean, lastAte?: 's' | 'm' | 'l' | 'rotten' }} Entity */

/** @typedef {{ rows: string[][], width: number, height: number, player: {x:number,y:number}, entities: Entity[], exit: {x:number,y:number}|null, mode: string, dogFriendly: boolean, seed: number }} GameState */

export function makeWorld({ width, height, tiles = [], walls = [] }) {
  const rows = Array.from({ length: height }, () =>
    Array.from({ length: width }, () => 'floor'),
  );
  for (const [x, y] of walls) {
    if (y >= 0 && y < height && x >= 0 && x < width) rows[y][x] = 'wall';
  }
  for (const [x, y, id] of tiles) {
    if (y >= 0 && y < height && x >= 0 && x < width && rows[y][x] !== 'wall') {
      rows[y][x] = id;
    }
  }
  return { width, height, rows };
}

function cloneRows(rows) {
  return rows.map((r) => [...r]);
}

/** Deep initial state for each task. */
function baseState(world, rest) {
  return {
    rows: cloneRows(world.rows),
    width: world.width,
    height: world.height,
    player: { ...rest.player },
    entities: rest.entities.map((e) => ({ ...e })),
    exit: rest.exit ? { ...rest.exit } : null,
    mode: rest.mode,
    dogFriendly: rest.dogFriendly,
    seed: rest.seed,
    eatTarget: rest.eatTarget ?? null,
    playerAteWrong: false,
  };
}

export const TASKS = [
  {
    id: 1,
    toki: 'soweli li ike.',
    init: () => {
      const world = makeWorld({
        width: 9,
        height: 6,
        walls: [
          [4, 0, 'wall'],
          [4, 1, 'wall'],
          [4, 2, 'wall'],
          [4, 3, 'wall'],
        ],
        tiles: [],
      });
      return baseState(world, {
        mode: 'flee_bad_soweli',
        dogFriendly: false,
        seed: 0x101,
        exit: { x: 8, y: 3 },
        player: { x: 0, y: 3 },
        entities: [
          { id: 's', role: 'soweli', x: 3, y: 3, variant: 'ike' },
          { id: 'n1', role: 'npc', x: 1, y: 1 },
          { id: 'n2', role: 'npc', x: 2, y: 5 },
        ],
      });
    },
  },
  {
    id: 2,
    toki: 'kili li lili.',
    init: () => {
      const world = makeWorld({
        width: 8,
        height: 5,
        walls: [],
        tiles: [
          [1, 2, 'kili_l'],
          [3, 2, 'kili_m'],
          [5, 2, 'kili_s'],
          [6, 1, 'kili_m'],
          [2, 4, 'kili_s'],
        ],
      });
      return baseState(world, {
        mode: 'eat_kili',
        eatTarget: 's',
        dogFriendly: true,
        seed: 0x202,
        exit: null,
        player: { x: 0, y: 2 },
        entities: [
          { id: 'n1', role: 'npc', x: 7, y: 0 },
          { id: 'n2', role: 'npc', x: 0, y: 4 },
        ],
      });
    },
  },
  {
    id: 3,
    toki: 'soweli li pona.',
    init: () => {
      const world = makeWorld({
        width: 7,
        height: 5,
        tiles: [],
        walls: [
          [2, 0, 'wall'],
          [2, 1, 'wall'],
        ],
      });
      return baseState(world, {
        mode: 'greet_soweli',
        dogFriendly: true,
        seed: 0x303,
        exit: null,
        player: { x: 0, y: 2 },
        entities: [
          { id: 's', role: 'soweli', x: 5, y: 2, variant: 'pona' },
          { id: 'n1', role: 'npc', x: 3, y: 4 },
          { id: 'n2', role: 'npc', x: 1, y: 0 },
        ],
      });
    },
  },
  {
    id: 4,
    toki: 'kili li suli.',
    init: () => {
      const world = makeWorld({
        width: 8,
        height: 5,
        tiles: [
          [2, 2, 'kili_s'],
          [4, 2, 'kili_l'],
          [6, 2, 'kili_m'],
          [1, 4, 'kili_m'],
        ],
      });
      return baseState(world, {
        mode: 'eat_kili',
        eatTarget: 'l',
        dogFriendly: true,
        seed: 0x404,
        exit: null,
        player: { x: 0, y: 2 },
        entities: [
          { id: 'n1', role: 'npc', x: 7, y: 4 },
          { id: 'n2', role: 'npc', x: 0, y: 0 },
        ],
      });
    },
  },
  {
    id: 5,
    toki: 'kili li ike.',
    init: () => {
      const world = makeWorld({
        width: 8,
        height: 5,
        walls: [
          [3, 1, 'wall'],
          [3, 2, 'wall'],
        ],
        tiles: [
          [5, 0, 'kili_rotten'],
          [6, 3, 'kili_rotten'],
          [1, 3, 'kili_rotten'],
        ],
      });
      return baseState(world, {
        mode: 'flee_bad_kili',
        dogFriendly: true,
        seed: 0x505,
        exit: { x: 7, y: 2 },
        player: { x: 0, y: 2 },
        entities: [
          { id: 'n1', role: 'npc', x: 4, y: 0 },
          { id: 'n2', role: 'npc', x: 2, y: 4 },
        ],
      });
    },
  },
  {
    id: 6,
    toki: 'soweli li lili.',
    init: () => {
      const world = makeWorld({
        width: 8,
        height: 5,
        tiles: [],
        walls: [],
      });
      return baseState(world, {
        mode: 'greet_lili_soweli',
        dogFriendly: true,
        seed: 0x606,
        exit: null,
        player: { x: 0, y: 2 },
        entities: [
          { id: 's', role: 'soweli', x: 5, y: 2, variant: 'lili' },
          { id: 'b', role: 'soweli', x: 2, y: 2, variant: 'suli' },
          { id: 'n1', role: 'npc', x: 6, y: 0 },
        ],
      });
    },
  },
  {
    id: 7,
    toki: 'soweli li suli.',
    init: () => {
      const world = makeWorld({
        width: 8,
        height: 5,
        tiles: [],
        walls: [[4, 2, 'wall']],
      });
      return baseState(world, {
        mode: 'greet_suli_soweli',
        dogFriendly: true,
        seed: 0x707,
        exit: null,
        player: { x: 0, y: 2 },
        entities: [
          { id: 's', role: 'soweli', x: 6, y: 2, variant: 'suli' },
          { id: 'b', role: 'soweli', x: 2, y: 2, variant: 'lili' },
          { id: 'n1', role: 'npc', x: 1, y: 4 },
        ],
      });
    },
  },
];
