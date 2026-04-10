/** Worlds: JSON-friendly grids (tile ids). Vocabulary aligned with lipu sona nanpa wan. */

/** Tile ids → base emoji (player drawn on top). */
export const TILE_EMOJI = {
  floor: '',
  wall: '⬛',
  soweli: '🐕',
  kili: '🍎',
};

function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const TILE_WORDS = ['soweli', 'kili'];

export function buildWorldForWords({
  width,
  height,
  words = TILE_WORDS,
  seed = 1,
  walls = [],
  reserved = [],
}) {
  const rng = mulberry32(seed >>> 0);
  const taken = new Set(reserved.map(([x, y]) => `${x},${y}`));
  const tiles = [];
  const placeable = words.filter((w) => TILE_EMOJI[w] && w !== 'floor' && w !== 'wall');

  for (const w of placeable) {
    let placed = false;
    for (let attempt = 0; attempt < width * height * 2 && !placed; attempt++) {
      const x = (rng() * width) | 0;
      const y = (rng() * height) | 0;
      const key = `${x},${y}`;
      if (taken.has(key)) continue;
      tiles.push([x, y, w]);
      taken.add(key);
      placed = true;
    }
  }

  return makeWorld({ width, height, tiles, walls });
}

export function makeWorld({ width, height, tiles, walls = [] }) {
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

/** Random floor cell to start on (never on soweli/kili). */
export function pickPlayerStart(world, seed) {
  const rng = mulberry32(seed >>> 0);
  const floors = [];
  for (let y = 0; y < world.height; y++) {
    for (let x = 0; x < world.width; x++) {
      if (world.rows[y][x] === 'floor') floors.push({ x, y });
    }
  }
  if (floors.length === 0) return { x: 0, y: 0 };
  return floors[(rng() * floors.length) | 0];
}

/**
 * 10 tasks: toki pona line only. Complete by moving onto the matching tile and pressing Space.
 * Subject of the sentence names which tile (soweli / kili). ona = the lone thing on the map.
 */
export const TASKS = [
  {
    id: 1,
    toki: 'soweli li pona.',
    targetTile: 'soweli',
    seed: 0x111,
    world: () =>
      buildWorldForWords({
        width: 6,
        height: 4,
        words: TILE_WORDS,
        seed: 0xa01,
      }),
  },
  {
    id: 2,
    toki: 'kili li suli.',
    targetTile: 'kili',
    seed: 0x222,
    world: () =>
      buildWorldForWords({
        width: 6,
        height: 4,
        words: TILE_WORDS,
        seed: 0xa02,
      }),
  },
  {
    id: 3,
    toki: 'soweli li ike.',
    targetTile: 'soweli',
    seed: 0x333,
    world: () =>
      makeWorld({
        width: 7,
        height: 5,
        walls: [
          [3, 0, 'wall'],
          [3, 1, 'wall'],
          [3, 2, 'wall'],
        ],
        tiles: [
          [1, 2, 'soweli'],
          [5, 2, 'kili'],
        ],
      }),
  },
  {
    id: 4,
    toki: 'kili li lili.',
    targetTile: 'kili',
    seed: 0x444,
    world: () =>
      makeWorld({
        width: 7,
        height: 5,
        walls: [
          [2, 2, 'wall'],
          [3, 2, 'wall'],
          [4, 2, 'wall'],
        ],
        tiles: [
          [0, 4, 'soweli'],
          [6, 0, 'kili'],
        ],
      }),
  },
  {
    id: 5,
    toki: 'soweli li lili.',
    targetTile: 'soweli',
    seed: 0x555,
    world: () =>
      buildWorldForWords({
        width: 7,
        height: 5,
        words: TILE_WORDS,
        seed: 0xa05,
      }),
  },
  {
    id: 6,
    toki: 'kili li pona.',
    targetTile: 'kili',
    seed: 0x666,
    world: () =>
      buildWorldForWords({
        width: 7,
        height: 5,
        words: TILE_WORDS,
        seed: 0xa06,
      }),
  },
  {
    id: 7,
    toki: 'soweli li suli.',
    targetTile: 'soweli',
    seed: 0x777,
    world: () =>
      buildWorldForWords({
        width: 8,
        height: 5,
        words: TILE_WORDS,
        seed: 0xa07,
        walls: [
          [1, 1, 'wall'],
          [2, 1, 'wall'],
          [5, 3, 'wall'],
          [6, 3, 'wall'],
        ],
      }),
  },
  {
    id: 8,
    toki: 'kili li ike.',
    targetTile: 'kili',
    seed: 0x888,
    world: () =>
      buildWorldForWords({
        width: 8,
        height: 5,
        words: TILE_WORDS,
        seed: 0xa08,
      }),
  },
  {
    id: 9,
    toki: 'ona li soweli.',
    targetTile: 'soweli',
    seed: 0x999,
    world: () =>
      makeWorld({
        width: 5,
        height: 4,
        tiles: [[3, 1, 'soweli']],
      }),
  },
  {
    id: 10,
    toki: 'ona li kili.',
    targetTile: 'kili',
    seed: 0xaaa,
    world: () =>
      makeWorld({
        width: 5,
        height: 4,
        tiles: [[1, 2, 'kili']],
      }),
  },
];
