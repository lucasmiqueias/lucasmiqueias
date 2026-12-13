import { portraitLuma } from './portrait-luma';
import { PORTRAIT_RAMP } from './portrait-tone';
import { heroLayout } from '../scripts/hero-layout';
import { buildCells } from '../scripts/hero-ascii2d';

/** Viewport de referência do retrato em texto (sem JS). */
export const STATIC_VIEW = { w: 1440, h: 900 } as const;

let cache: { text: string; cellW: number; cellH: number; faceX: number; faceY: number } | null = null;

/**
 * Retrato ASCII em texto para quem está sem JS, gerado no build com a MESMA grade,
 * luminância e geometria do canvas 2D / WebGL (num viewport de referência 1440×900).
 */
export async function portraitAscii() {
  if (cache) return cache;
  const luma = new Uint8Array(Buffer.from(await portraitLuma(), 'base64'));
  const { w, h } = STATIC_VIEW;
  const L = heroLayout(w, h);
  const cols = Math.ceil(w / L.cellW);
  const rows = Math.ceil(h / L.cellH);
  const grid = Array.from({ length: rows }, () => Array<string>(cols).fill(' '));
  for (const c of buildCells(luma, w, h, L)) {
    grid[Math.floor(c.y / L.cellH)][Math.floor(c.x / L.cellW)] = PORTRAIT_RAMP[c.idx];
  }
  const text = grid.map((r) => r.join('').replace(/\s+$/, '')).join('\n');
  cache = { text, cellW: L.cellW, cellH: L.cellH, faceX: L.faceX, faceY: L.faceY };
  return cache;
}
