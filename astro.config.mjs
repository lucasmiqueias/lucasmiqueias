// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://lucasmiqueias.com.br',
  integrations: [
    mdx(),
    sitemap({
      i18n: { defaultLocale: 'pt', locales: { pt: 'pt-BR', en: 'en' } },
    }),
  ],
  i18n: {
    defaultLocale: 'pt',
    locales: ['pt', 'en'],
    routing: { prefixDefaultLocale: false },
  },
  vite: {
    // three.js entra só na ilha do hero, carregada sob demanda (chunk próprio, ~500 KB / ~130 KB gzip).
    build: { chunkSizeWarningLimit: 700 },
  },
  markdown: {
    shikiConfig: { theme: 'github-dark-dimmed' },
  },
});
