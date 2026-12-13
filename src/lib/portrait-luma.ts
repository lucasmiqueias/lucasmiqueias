import sharp from 'sharp';
import path from 'node:path';
import { CLAHE } from './portrait-tone';
import { LUMA_SIZE } from '../scripts/hero-layout';

let cache: string | null = null;

/**
 * Luminância da foto (CLAHE, tons de cinza) numa grade LUMA_SIZE², em base64, embutida no HTML.
 * É a fonte única do retrato ASCII: o canvas 2D e o shader leem os mesmos valores.
 * Nenhuma imagem raster vai para a página.
 */
export async function portraitLuma(): Promise<string> {
  if (cache) return cache;
  // O sharp aplica o resize antes do CLAHE num mesmo pipeline: por isso são dois passos
  // (CLAHE na foto inteira, depois a redução para a grade).
  const enhanced = await sharp(path.join(process.cwd(), 'src/assets/foto.png')).greyscale().clahe(CLAHE).png().toBuffer();
  const buf = await sharp(enhanced).greyscale().resize(LUMA_SIZE, LUMA_SIZE, { fit: 'fill' }).raw().toBuffer();
  cache = buf.toString('base64');
  return cache;
}
