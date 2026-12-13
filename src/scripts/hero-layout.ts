/**
 * Geometria do retrato ASCII, compartilhada pelo canvas 2D (entrada/fallback) e pelo shader WebGL.
 * Mesmo tamanho de célula, mesmo centro e mesmo enquadramento: a troca entre os dois não dá salto.
 */
export type HeroLayout = { cellW: number; cellH: number; faceX: number; faceY: number; faceSize: number; radius: number };

export function heroLayout(w: number, h: number): HeroLayout {
  const mobile = w < 768;
  // Célula pequena para o rosto ser legível, com teto de células (desempenho, sobretudo no mobile).
  const fit = (cw: number, maxCells: number) => {
    const k = Math.max(1, Math.sqrt((w * h) / (cw * cw * 1.83) / maxCells));
    return [cw * k, cw * 1.83 * k] as const;
  };
  if (mobile) {
    const s = Math.min(w * 1.5, 620);
    const [cellW, cellH] = fit(4.2, 12000);
    return { cellW, cellH, faceX: w * 0.5, faceY: 64 + s * 0.4, faceSize: s, radius: 96 };
  }
  const s = Math.min(h * 1.12, w * 0.8);
  const [cellW, cellH] = fit(5.2, 40000);
  return { cellW, cellH, faceX: w * 0.69, faceY: h * 0.53, faceSize: s, radius: 140 };
}

/** Lado da grade de luminância embutida no HTML (gerada no build a partir da foto). */
export const LUMA_SIZE = 160;

export function decodeLuma(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
