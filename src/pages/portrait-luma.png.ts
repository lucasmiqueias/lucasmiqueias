import type { APIRoute } from 'astro';
import sharp from 'sharp';
import path from 'node:path';
import { CLAHE } from '../lib/portrait-tone';

/** Foto em tons de cinza com contraste local realçado, usada como textura do retrato ASCII (gerada no build). */
export const GET: APIRoute = async () => {
  const png = await sharp(path.join(process.cwd(), 'src/assets/foto.png'))
    .greyscale()
    .clahe(CLAHE)
    .png({ compressionLevel: 9 })
    .toBuffer();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
