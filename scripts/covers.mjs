#!/usr/bin/env node
/**
 * Capas dos artigos, geradas no build: um campo ASCII estático na linguagem do hero
 * (paleta do site sobre bg/void, grão e scanlines sutis), desenhado num canvas com a Geist Mono.
 *
 * Saída: src/assets/covers/<chave>.png (1600×840, ~1.9:1, a proporção do og:image 1200×630).
 * O pipeline de imagens do Astro gera a partir delas as variantes responsivas em AVIF/WebP
 * (cards, toasts, topo do post) e o og:image 1200×630.
 *
 * Uso: node scripts/covers.mjs   (roda antes do `astro check`/`astro build` e do `astro dev`)
 */
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
GlobalFonts.registerFromPath(
  path.join(root, 'node_modules/@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2'),
  'GeistMonoCover',
);

const W = 1600;
const H = 840;
const COLS = 72;
const ROWS = 22;
const CW = W / COLS;
const CH = H / ROWS;
const RAMP = " .'`^\",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";
const BG = [8, 9, 12]; // bg/void #08090c

// Paleta do site em ciclo: cobalt → sky → glow-white → amber → solar → prism-mint.
const PAL = [
  [0.169, 0.42, 1.0],
  [0.482, 0.682, 0.91],
  [0.957, 0.969, 0.988],
  [0.961, 0.635, 0.365],
  [0.941, 0.42, 0.18],
  [0.455, 0.678, 0.573],
];
const fract = (x) => x - Math.floor(x);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
function palette(t) {
  const x = fract(t) * 6;
  const i = Math.floor(x);
  const f = smooth(0, 1, x - i);
  const a = PAL[i % 6];
  const b = PAL[(i + 1) % 6];
  return a.map((v, k) => v + (b[k] - v) * f);
}
/** PRNG determinístico: a mesma capa em todo build. */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const segDist = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax;
  const dy = by - ay;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
};

/* ---------- Motivos: brilho 0..1 por célula (x, y em px do quadro 1600×840) ---------- */

/** Agentes: nós conectados, uma rede. */
function network(seed) {
  const r = rng(seed);
  const nodes = [
    [0.18, 0.3], [0.34, 0.62], [0.47, 0.24], [0.58, 0.55], [0.72, 0.3],
    [0.83, 0.66], [0.27, 0.84], [0.66, 0.85], [0.9, 0.2], [0.08, 0.6],
  ].map(([u, v]) => [u * W, v * H, 0.75 + r() * 0.25]);
  const edges = [];
  nodes.forEach((a, i) =>
    nodes.forEach((b, j) => {
      if (j > i && Math.hypot(a[0] - b[0], a[1] - b[1]) < W * 0.24) edges.push([a, b]);
    }),
  );
  // o "orquestrador": um nó central maior
  nodes[3][2] = 1.15;
  const lineChar = (a, c) => {
    const ang = Math.atan2(c[1] - a[1], (c[0] - a[0]) * (CH / CW)); // ângulo em "células"
    const t = ((ang % Math.PI) + Math.PI) % Math.PI;
    if (t < Math.PI / 8 || t > (7 * Math.PI) / 8) return '-';
    if (t < (3 * Math.PI) / 8) return '\\';
    if (t < (5 * Math.PI) / 8) return '|';
    return '/';
  };
  return (x, y) => {
    for (const [nx, ny, k] of nodes) {
      const d = Math.hypot((x - nx) / CW, (y - ny) / CH); // distância em células
      if (d < 0.8 * k) return [1, '@'];
      if (d < 1.6 * k) return [0.85, d < 1.2 * k ? '#' : '*'];
      if (Math.abs(d - 2.6 * k) < 0.45) return [0.5, 'o'];
    }
    let best = null;
    for (const [a, c] of edges) {
      const d = segDist(x, y, a[0], a[1], c[0], c[1]);
      if (d < CW * 0.55 && (!best || d < best[0])) best = [d, lineChar(a, c)];
    }
    if (best) return [0.55, best[1]];
    return 0;
  };
}

/** Design systems: uma grade de componentes (cards, botões, chips, linhas de conteúdo). */
function componentGrid(seed) {
  const r = rng(seed);
  // [col, row, colSpan, rowSpan] numa grade 6×4 com gutter
  const tiles = [
    [0, 0, 2, 2], [2, 0, 1, 1], [3, 0, 2, 1], [5, 0, 1, 2],
    [2, 1, 2, 2], [4, 1, 1, 1], [0, 2, 1, 2], [1, 2, 1, 1],
    [4, 2, 2, 2], [1, 3, 3, 1],
  ];
  const gx = W * 0.07;
  const gy = H * 0.1;
  const cw = (W - gx * 2) / 6;
  const ch = (H - gy * 2) / 4;
  const gut = CW * 0.9;
  const rects = tiles.map(([c, rr, cs, rs], i) => ({
    x0: gx + c * cw + gut / 2,
    y0: gy + rr * ch + gut / 2,
    x1: gx + (c + cs) * cw - gut / 2,
    y1: gy + (rr + rs) * ch - gut / 2,
    hi: i === 4 ? 1 : 0.55 + r() * 0.3, // um componente em destaque
    lines: 1 + Math.floor(r() * 3),
  }));
  return (x, y) => {
    for (const t of rects) {
      if (x < t.x0 || x > t.x1 || y < t.y0 || y > t.y1) continue;
      const left = x - t.x0 < CW;
      const right = t.x1 - x < CW;
      const top = y - t.y0 < CH;
      const bottom = t.y1 - y < CH;
      if ((left || right) && (top || bottom)) return [0.9 * t.hi, '+'];
      if (top || bottom) return [0.8 * t.hi, '-'];
      if (left || right) return [0.8 * t.hi, '|'];
      const ly = (y - t.y0) / CH;
      const lx = (x - t.x0) / (t.x1 - t.x0);
      if (ly > 1 && ly < 2 && lx > 0.08 && lx < 0.55) return [0.75 * t.hi, '#']; // título
      for (let k = 0; k < t.lines; k++) {
        if (ly > 2.2 + k && ly < 3 + k && lx > 0.08 && lx < 0.85 - k * 0.15) return [0.45 * t.hi, '=']; // texto
      }
      if (t.y1 - y < CH * 2 && t.y1 - y > CH && lx > 0.08 && lx < 0.36) return [0.95 * t.hi, '@']; // botão
      return [0.1, '.'];
    }
    return 0;
  };
}

/** Shading ASCII: uma esfera iluminada (Lambert + especular) e um gradiente no chão. */
function sphere() {
  const cx = W * 0.6;
  const cy = H * 0.46;
  const R = H * 0.36;
  const L = [-0.55, -0.6, 0.58];
  const ln = Math.hypot(...L);
  const l = L.map((v) => v / ln);
  return (x, y) => {
    const dx = (x - cx) / R;
    const dy = (y - cy) / R;
    const d2 = dx * dx + dy * dy;
    if (d2 <= 1) {
      const nz = Math.sqrt(1 - d2);
      const diff = Math.max(0, dx * l[0] + dy * l[1] + nz * l[2]);
      // especular (Blinn-Phong)
      const h = [l[0], l[1], l[2] + 1];
      const hn = Math.hypot(...h);
      const spec = Math.pow(Math.max(0, (dx * h[0] + dy * h[1] + nz * h[2]) / hn), 40);
      return clamp(0.06 + diff * 0.85 + spec * 0.6);
    }
    // sombra elíptica no chão + gradiente horizontal à esquerda
    const sx = (x - cx - R * 0.35) / (R * 1.25);
    const sy = (y - (cy + R * 1.02)) / (R * 0.2);
    const shadowRing = Math.exp(-(sx * sx + sy * sy)) * 0.18;
    return shadowRing;
  };
}

const COVERS = [
  { key: 'agentes', field: network(7), phase: 0.0 },
  { key: 'design-system', field: componentGrid(11), phase: 0.33 },
  { key: 'shading', field: sphere(), phase: 0.62 },
];

/* ---------- Render ---------- */
function render({ field, phase }, seed) {
  const r = rng(seed);
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = `rgb(${BG.join(',')})`;
  ctx.fillRect(0, 0, W, H);
  ctx.font = `500 ${CW / 0.6}px GeistMonoCover`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const x = (col + 0.5) * CW;
      const y = (row + 0.5) * CH;
      // campo de luz ambiente bem fraco (os pontos esparsos do hero)
      const amb = r() < 0.09 ? 0.05 + r() * 0.06 : 0;
      const f = field(x, y);
      let b = Array.isArray(f) ? f[0] : f;
      let ch = Array.isArray(f) ? f[1] : null;
      if (!ch && amb > b) {
        b = amb;
        ch = '.';
      }
      b = clamp(b);
      const idx = Math.round(b * (RAMP.length - 1));
      if (!ch && idx < 1) continue;
      ch = ch ?? RAMP[idx];
      const u = x / W;
      const v = y / H;
      const p = palette(u * 0.55 + v * 0.22 + 0.06 * Math.sin(v * 7 + u * 3) + phase);
      const m = b * 0.28;
      const k = 0.3 + b;
      const c = p.map((pv, i) => Math.min(255, Math.round(BG[i] + (pv + (1 - pv) * m) * k * 255)));
      ctx.fillStyle = `rgb(${c.join(',')})`;
      ctx.fillText(ch, x, y + CH * 0.04);
    }
  }
  // grão sutil
  const img = ctx.getImageData(0, 0, W, H);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (r() - 0.5) * 10;
    img.data[i] = clamp(img.data[i] + n, 0, 255);
    img.data[i + 1] = clamp(img.data[i + 1] + n, 0, 255);
    img.data[i + 2] = clamp(img.data[i + 2] + n, 0, 255);
  }
  ctx.putImageData(img, 0, 0);
  // scanlines sutis (como as do hero)
  ctx.fillStyle = 'rgba(234, 244, 255, 0.018)';
  for (let y = 2; y < H; y += 6) ctx.fillRect(0, y, W, 1);
  return canvas.toBuffer('image/png');
}

const out = path.join(root, 'src/assets/covers');
mkdirSync(out, { recursive: true });
COVERS.forEach((c, i) => {
  writeFileSync(path.join(out, `${c.key}.png`), render(c, 101 + i));
});
console.log(`[covers] ${COVERS.length} capas em src/assets/covers`);
