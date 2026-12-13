/** Rampa de densidade (claro → denso), a mesma do Figma: " .:-=+*#%@". */
export const RAMP = ' .:-=+*#%@';

/** PRNG determinístico (mulberry32) para o build gerar sempre o mesmo campo. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Light = { cx: number; cy: number; rx: number; ry: number; power?: number };

/**
 * "Luz em ASCII": campo de caracteres cuja densidade segue uma ou mais fontes de luz elípticas
 * (coordenadas normalizadas 0–1), com grão para parecer o gradiente granulado do moodboard.
 */
export function lightField(cols: number, rows: number, lights: Light[], seed = 7, grain = 0.18) {
  const rand = rng(seed);
  const lines: string[] = [];
  for (let y = 0; y < rows; y++) {
    let line = '';
    for (let x = 0; x < cols; x++) {
      const nx = x / (cols - 1);
      const ny = y / (rows - 1);
      let v = 0;
      for (const l of lights) {
        const dx = (nx - l.cx) / l.rx;
        const dy = (ny - l.cy) / l.ry;
        v = Math.max(v, Math.exp(-(dx * dx + dy * dy)) * (l.power ?? 1));
      }
      v += (rand() - 0.5) * grain;
      const i = Math.max(0, Math.min(RAMP.length - 1, Math.floor(v * RAMP.length)));
      line += RAMP[i];
    }
    lines.push(line);
  }
  return lines.join('\n');
}
