import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  // src/content/blog/<lang>/<slug>.mdx → id "<lang>/<slug>"
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    category: z.enum(['ia', 'design', 'engenharia', 'tecnologia']),
    readingTime: z.number().int().positive(),
    /** Capa gerada no build (scripts/covers.mjs); PT e EN usam a mesma. */
    cover: z.enum(['agentes', 'design-system', 'shading']).optional(),
    /** Rascunho: não entra no build de produção. */
    draft: z.boolean().default(false),
    /** Post de exemplo (conteúdo fictício): ganha o selo "EXEMPLO". */
    example: z.boolean().default(false),
  }),
});

export const collections = { blog };
