/**
 * Pure CSS-class / layout helpers for the grid (no React, no DOM).
 * A future non-React renderer can reuse these strings.
 */

import type { Entity, TileId } from '../../game/types.js';

export function kiliSizeClass(t: TileId): string {
  if (t === 'kili_s') return 'kili-s';
  if (t === 'kili_m') return 'kili-m';
  if (t === 'kili_l') return 'kili-l';
  if (t === 'kili_rotten') return 'kili-rotten';
  return '';
}

export function soweliSizeClass(e: Entity): string {
  if (e.variant === 'lili') return 'soweli-lili';
  if (e.variant === 'suli') return 'soweli-suli';
  return 'soweli-norm';
}

/** Read `--cell-size` from the document (browser UI only). */
export function readCellSizeRem(): number {
  if (typeof document === 'undefined') return 5.5;
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--cell-size').trim();
  const n = parseFloat(raw);
  return Number.isFinite(n) ? n : 5.5;
}
