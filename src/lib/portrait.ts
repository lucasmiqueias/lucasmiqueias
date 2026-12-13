import sharp from 'sharp';
import path from 'node:path';
import { rng } from './ascii';
import { CLAHE, PORTRAIT_RAMP, tone } from './portrait-tone';

const PHOTO = path.join(process.cwd(), 'src/assets/foto.png');

let cache: string | null = null;

/**
 * Retrato ASCII estático (fallback do hero sem WebGL / com reduced-motion), gerado no build.
 * Grade de `cols × rows` células; o retrato ocupa a faixa [x0, x0+pw) e o resto recebe
 * a "chuva" esparsa do Figma. A densidade segue a luminância da foto (contraste realçado).
 */
export async function portraitAscii(cols = 250, rows = 78, pw = 140, x0 = 100): Promise<string> {
  if (cache) return cache;
  const { data, info } = await sharp(PHOTO).greyscale().clahe(CLAHE).resize(pw, rows, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
  const rand = rng(1990);
  const lines: string[] = [];
  for (let y = 0; y < rows; y++) {
    let line = '';
    for (let x = 0; x < cols; x++) {
      const px = x - x0;
      let ch = ' ';
      if (px >= 0 && px < info.width) {
        const l = data[y * info.width + px] / 255;
        const v = tone(l);
        // dissolve nas bordas do retrato
        const edge = Math.min(px, info.width - 1 - px) / 6;
        const keep = Math.min(1, edge) > rand() * 0.6;
        const i = Math.round(v * (PORTRAIT_RAMP.length - 1));
        if (keep) ch = PORTRAIT_RAMP[i];
      }
      if (ch === ' ' && rand() < 0.008) ch = rand() < 0.75 ? '.' : ':+*#%'[Math.floor(rand() * 5)];
      line += ch;
    }
    lines.push(line.replace(/\s+$/, ''));
  }
  cache = lines.join('\n');
  return cache;
}
