/**
 * Tom do retrato ASCII (compartilhado entre o shader do hero e o fallback estático).
 * A foto tem luz lateral forte: metade do rosto fica na sombra. Por isso o build gera uma
 * versão com realce de contraste local (CLAHE) e o mapeamento usa janela + gamma.
 */
// 70 níveis, do mais claro ao mais denso (rampa clássica de Paul Bourke, sem "\").
export const PORTRAIT_RAMP = " .'`^\",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";
/** Janela de luminância útil da foto realçada (abaixo vira fundo/espaço). */
export const TONE = { lo: 0.085, hi: 0.7, gamma: 0.72 } as const;
/** Parâmetros do CLAHE (sharp). */
export const CLAHE = { width: 32, height: 32, maxSlope: 3 } as const;

export function tone(l: number) {
  const v = Math.min(1, Math.max(0, (l - TONE.lo) / (TONE.hi - TONE.lo)));
  return Math.pow(v, TONE.gamma);
}
