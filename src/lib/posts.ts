import { getCollection, type CollectionEntry } from 'astro:content';
import type { Lang } from '../i18n/ui';

export type Post = CollectionEntry<'blog'>;

export const postLang = (post: Post): Lang => (post.id.startsWith('en/') ? 'en' : 'pt');
export const postSlug = (post: Post) => post.id.replace(/^(pt|en)\//, '');
export const postUrl = (post: Post) => (postLang(post) === 'en' ? `/en/blog/${postSlug(post)}/` : `/blog/${postSlug(post)}/`);

/** Posts publicados de um idioma, do mais novo ao mais antigo. Rascunhos só aparecem no `astro dev`. */
export async function getPosts(lang: Lang) {
  const posts = await getCollection('blog', (p) => postLang(p) === lang && (import.meta.env.DEV || !p.data.draft));
  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}
