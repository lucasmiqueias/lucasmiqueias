import type { ImageMetadata } from 'astro';
import type { Post } from './posts';

// Gerados no build por scripts/covers.mjs (1600×840).
const files = import.meta.glob<{ default: ImageMetadata }>('../assets/covers/*.png', { eager: true });

export function postCover(post: Post): ImageMetadata | undefined {
  const key = post.data.cover;
  if (!key) return undefined;
  return files[`../assets/covers/${key}.png`]?.default;
}
