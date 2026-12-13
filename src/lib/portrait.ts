import sharp from 'sharp';
import path from 'node:path';
import { RAMP, rng } from './ascii';

const PHOTO = path.join(process.cwd(), 'src/assets/foto.png');

let cache: string | null = null;

/**
 * Retrato ASCII estático (fallback do hero sem WebGL / com reduced-motion), gerado no build.
 * Grade de `cols × rows` células; o retrato ocupa a faixa [x0, x0+pw) e o resto recebe
 * a "chuva" esparsa do Figma. A densidade segue a luminância da foto (contraste realçado).
 */
export async function portraitAscii(cols = 170, rows = 50, pw = 96, x0 = 64): Promise<string> {
  if (cache) return cache;
  const { data, info } = await sharp(PHOTO).greyscale().resize(pw, rows, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
  const rand = rng(1990);
  const lines: string[] = [];
  for (let y = 0; y < rows; y++) {
    let line = '';
    for (let x = 0; x < cols; x++) {
      const px = x - x0;
      let ch = ' ';
      if (px >= 0 && px < info.width) {
        const l = data[y * info.width + px] / 255;
        // curva de contraste: o fundo preto vira espaço, a luz lateral vira #%@
        const v = Math.min(1, Math.max(0, (Math.pow(l, 0.6) - 0.2) * 1.8));
        // dissolve nas bordas do retrato
        const edge = Math.min(px, info.width - 1 - px) / 6;
        const keep = Math.min(1, edge) > rand() * 0.6;
        const i = Math.floor(v * (RAMP.length - 1) + 0.25);
        if (keep) ch = RAMP[i];
      }
      if (ch === ' ' && rand() < 0.012) ch = rand() < 0.75 ? '.' : RAMP[2 + Math.floor(rand() * 7)];
      line += ch;
    }
    lines.push(line.replace(/\s+$/, ''));
  }
  cache = lines.join('\n');
  return cache;
}
