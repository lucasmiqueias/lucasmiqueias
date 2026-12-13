/**
 * Retrato ASCII em canvas 2D: é o primeiro quadro do hero (antes do three.js) e o fallback
 * sem WebGL / com reduced-motion. Usa a mesma geometria (hero-layout) e a mesma luminância
 * do shader, então o WebGL assume no mesmo ponto, sem salto.
 *
 * Entrada (loader do Figma, página 04): pontos esparsos → os caracteres caem em chuva e
 * decodificam até formar o rosto, numa onda que parte do centro do retrato (~1,2s).
 */
import { PORTRAIT_RAMP, TONE } from '../lib/portrait-tone';
import { decodeLuma, heroLayout, LUMA_SIZE, type HeroLayout } from './hero-layout';

const FONT = '"Geist Mono Variable", "Geist Mono", ui-monospace, monospace';
const RAIN = '01<>/|+*#%@:=';
const ENTRY_MS = 1250;

export type Cell = { x: number; y: number; idx: number; b: number; start: number; nx: number; ny: number };

export type Ascii2D = {
  /** Instante (performance.now) em que o tempo das cores começou: o WebGL continua dele. */
  t0: number;
  /** Resolve quando a entrada termina. */
  ready: Promise<void>;
  /** Redesenha o quadro final com as cores do instante `t` (s) — usado logo antes do crossfade. */
  redraw: (t: number) => void;
  destroy: () => void;
};

const fract = (x: number) => x - Math.floor(x);
const hash = (x: number, y: number) => fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453123);
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Paleta do site em ciclo (igual ao shader): cobalt → sky → glow-white → amber → solar → prism-mint.
const PAL = [
  [0.169, 0.42, 1.0],
  [0.482, 0.682, 0.91],
  [0.957, 0.969, 0.988],
  [0.961, 0.635, 0.365],
  [0.941, 0.42, 0.18],
  [0.455, 0.678, 0.573],
];
function palette(t: number) {
  const x = fract(t) * 6;
  const i = Math.floor(x);
  const f = smooth(0, 1, x - i);
  const a = PAL[i % 6];
  const b = PAL[(i + 1) % 6];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}
/** Cor do glifo e da célula, com a mesma fórmula do shader (tinta + halo da célula). */
function colorAt(nx: number, ny: number, b: number, t: number) {
  const wave = 0.07 * Math.sin(ny * 7 + t * 0.35) + 0.05 * Math.sin(nx * 5 - t * 0.22);
  const phase = nx * 0.55 + ny * 0.22 + wave + t * 0.025 + (window.scrollY / window.innerHeight) * 0.35;
  const p = palette(phase);
  const m = b * 0.28;
  const base = p.map((v) => v + (1 - v) * m);
  const bg = [0.027, 0.035, 0.059];
  const cyan = [0.298, 0.788, 1.0];
  // fundo da célula: #07090f + halo (base·b·0.06 + cyan·b·0.05)
  const cell = bg.map((v, i) => v + base[i] * b * 0.06 + cyan[i] * b * 0.05);
  // glifo: fundo da célula + base·(0.3 + b); o atlas do shader tem traço um pouco mais cheio (×1.25)
  const ink = cell.map((v, i) => v + base[i] * (0.3 + b) * 1.25);
  const css = (c: number[]) => `rgb(${c.map((v) => Math.min(255, Math.round(v * 255))).join(',')})`;
  return [css(cell), css(ink)] as const;
}

/** Amostragem bilinear da grade de luminância (como o LinearFilter da textura no WebGL). */
function sample(luma: Uint8Array, u: number, v: number) {
  const n = LUMA_SIZE;
  const x = Math.min(n - 1, Math.max(0, u * n - 0.5));
  const y = Math.min(n - 1, Math.max(0, v * n - 0.5));
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(n - 1, x0 + 1);
  const y1 = Math.min(n - 1, y0 + 1);
  const fx = x - x0;
  const fy = y - y0;
  const a = luma[y0 * n + x0] * (1 - fx) + luma[y0 * n + x1] * fx;
  const c = luma[y1 * n + x0] * (1 - fx) + luma[y1 * n + x1] * fx;
  return (a * (1 - fy) + c * fy) / 255;
}

export function buildCells(luma: Uint8Array, w: number, h: number, L: HeroLayout): Cell[] {
  const cells: Cell[] = [];
  const cols = Math.ceil(w / L.cellW);
  const rows = Math.ceil(h / L.cellH);
  const maxD = Math.max(w, h);
  for (let cy = 0; cy < rows; cy++) {
    for (let cx = 0; cx < cols; cx++) {
      const x = (cx + 0.5) * L.cellW;
      const y = (cy + 0.5) * L.cellH;
      const u = (x - (L.faceX - L.faceSize / 2)) / L.faceSize;
      const v = (y - (L.faceY - L.faceSize / 2)) / L.faceSize;
      let lum = 0;
      if (u > 0 && u < 1 && v > 0 && v < 1) {
        const l = sample(luma, u, v);
        lum = Math.pow(Math.min(1, Math.max(0, (l - TONE.lo) / (TONE.hi - TONE.lo))), TONE.gamma);
        const edge = Math.min(u, 1 - u, v, 1 - v);
        lum *= smooth(0, 0.09, edge + (hash(cx, cy) - 0.5) * 0.05);
      }
      // halo ambiente (o mesmo campo de luz do shader)
      const ax = (x - L.faceX - 0.14 * L.faceSize) / (0.5 * L.faceSize);
      const ay = (y - L.faceY - 0.04 * L.faceSize) / (0.42 * L.faceSize);
      let amb = 0.07 * Math.exp(-(ax * ax + ay * ay) * 1.6) + (hash(cx + 9.1, cy + 9.1) - 0.5) * 0.03;
      if (hash(cx + 4.2, cy + 4.2) < 0.7) amb = 0;
      const b = Math.max(lum, amb);
      const idx = Math.floor(b * (PORTRAIT_RAMP.length - 1) + 0.5);
      if (idx < 1) continue;
      // entrada: onda radial a partir do rosto + chuva (atraso por linha e coluna)
      const rd = Math.hypot(x - L.faceX, y - L.faceY) / maxD;
      const start = rd * 0.75 + hash(cx + 1.3, 0) * 0.18 + (cy / rows) * 0.12;
      cells.push({ x, y, idx, b, start: Math.min(0.78, start), nx: x / w, ny: y / h });
    }
  }
  return cells;
}

export async function mountAscii2D(hero: HTMLElement, mount: HTMLElement, lumaB64: string, animate: boolean): Promise<Ascii2D> {
  const luma = decodeLuma(lumaB64);
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  mount.append(canvas);
  const ctx = canvas.getContext('2d', { alpha: false })!;
  await document.fonts?.load(`500 12px ${FONT}`).catch(() => undefined);

  const t0 = performance.now();
  let cells: Cell[] = [];
  let L: HeroLayout;
  let w = 0;
  let h = 0;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const resize = () => {
    w = mount.clientWidth || hero.clientWidth;
    h = mount.clientHeight || hero.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    L = heroLayout(w, h);
    cells = buildCells(luma, w, h, L);
  };

  const draw = (p: number, t: number) => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#07090f';
    ctx.fillRect(0, 0, w, h);
    // mesma proporção do atlas do shader: fonte 50px numa célula de 60px de altura
    ctx.font = `500 ${L.cellH * (50 / 60)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const yOff = L.cellH * (3 / 60);
    for (const c of cells) {
      let ch: string;
      let b = c.b;
      if (p >= 1 || p >= c.start + 0.22) ch = PORTRAIT_RAMP[c.idx];
      else if (p >= c.start) {
        // chuva/scramble: glifo aleatório e mais claro antes de assentar
        ch = RAIN[(Math.random() * RAIN.length) | 0];
        b = Math.min(1, c.b + 0.35);
      } else {
        // KF 01: só pontos esparsos, pulsando com baixa luminância
        if (hash(c.x, c.y + Math.floor(t * 4)) > 0.985) {
          ch = '.';
          b = 0.25;
        } else continue;
      }
      const [cellCol, inkCol] = colorAt(c.nx, c.ny, b, t);
      ctx.fillStyle = cellCol;
      ctx.fillRect(c.x - L.cellW / 2, c.y - L.cellH / 2, L.cellW, L.cellH);
      ctx.fillStyle = inkCol;
      ctx.fillText(ch, c.x, c.y + yOff);
    }
  };

  resize();
  let finished = false;
  let resolveReady!: () => void;
  const ready = new Promise<void>((r) => (resolveReady = r));
  const finish = () => {
    if (finished) return;
    finished = true;
    draw(1, (performance.now() - t0) / 1000);
    resolveReady();
    hero.dispatchEvent(new CustomEvent('hero:revealed'));
  };

  let raf = 0;
  if (animate) {
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / ENTRY_MS);
      // ease power3.out, como o uReveal do Figma
      draw(1 - Math.pow(1 - p, 3), (now - t0) / 1000);
      if (p < 1) raf = requestAnimationFrame(tick);
      else finish();
    };
    raf = requestAnimationFrame(tick);
  } else finish();

  const ro = new ResizeObserver(() => {
    resize();
    if (finished) draw(1, (performance.now() - t0) / 1000);
  });
  ro.observe(mount);

  return {
    t0,
    ready,
    redraw: (t) => finished && draw(1, t),
    destroy: () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.remove();
    },
  };
}
