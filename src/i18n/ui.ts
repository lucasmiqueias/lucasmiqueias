export const languages = { pt: 'Português', en: 'English' } as const;
export type Lang = keyof typeof languages;
export const defaultLang: Lang = 'pt';

export const social = {
  email: 'contato@lucasmiqueias.com.br',
  linkedin: 'https://www.linkedin.com/in/lucasmiqueias',
  github: 'https://github.com/lucasmiqueias',
  x: 'https://x.com/lucasmiqueias',
} as const;

type Milestone = { period: string; role: string; summary: string; current?: boolean };

const pt = {
  'meta.title': 'Lucas Miqueias · Designer Engineer',
  'meta.description':
    'Designer Engineer em Natal/RN. Bom software nasce quando o olhar de design encontra o rigor do código.',
  'skip': 'Pular para o conteúdo',
  'lang.label': 'Idioma',
  'brand.home': 'Lucas Miqueias, início',
  'header.label': 'Lucas Miqueias',
  'blog.back': '← Lucas Miqueias, início',
  'hero.signature': 'LUCAS MIQUEIAS  ·  DESIGNER ENGINEER',
  'hero.manifesto': 'Bom software nasce quando o olhar de design encontra o rigor do código.',
  'hero.cta': 'Sobre mim',
  'hero.scroll': 'ROLE PARA EXPLORAR · DECODE NO MANIFESTO, CHUVA ASCII & GLITCH NO CURSOR',
  'hero.portraitAlt': 'Retrato de Lucas Miqueias desenhado em caracteres ASCII',
  'toasts.title': 'ÚLTIMOS POSTS',
  'toasts.all': 'ver todos →',
  'toasts.empty': 'Os primeiros textos estão a caminho.',
  'about.eyebrow': 'SOBRE',
  'about.summary':
    'Designer Engineer em Natal/RN, com mais de 12 anos em design (desde 2010) — passando por UX e interfaces de produtos digitais, design de chatbots e experiência conversacional na Blip, e hoje atuando em engenharia de software com IA (RAG e LLMs).',
  'about.cv': 'Ver CV no LinkedIn ↗',
  'about.timeline': 'TRAJETÓRIA',
  'about.stack': 'STACK',
  'footer.eyebrow': 'CONTATO',
  'footer.title': 'Vamos conversar.',
  'footer.rights': '© 2026 Lucas Miqueias',
  'post.close': 'Fechar · Esc',
  'post.closeLabel': 'Fechar artigo',
  'post.back': 'Voltar ao início · Esc',
  'post.toc': 'NESTE ARTIGO',
  'post.readTime': 'MIN DE LEITURA',
  'post.readShort': 'MIN',
  'post.example': 'EXEMPLO',
  'post.share': 'Compartilhar ↗',
  'post.shareX': 'Compartilhar no X',
  'post.dialog': 'Artigo',
  'post.copy': 'Copiar link',
  'post.copied': 'Link copiado',
  'post.related': 'Continuar lendo',
  'post.authorBio': 'Designer Engineer construindo produtos entre design, código e IA.',
  'post.loading': 'Carregando artigo…',
  'post.error': 'Não foi possível carregar o artigo.',
  'blog.title': 'Blog',
  'blog.intro': 'Ensaios sobre tecnologia, design, IA e programação.',
  'blog.empty': 'Nenhum artigo publicado ainda.',
  '404.eyebrow': 'ERRO 404 · PÁGINA NÃO ENCONTRADA',
  '404.title': 'Esta página se perdeu na luz.',
  '404.body': 'O endereço não existe ou foi movido. Volte para o início ou continue explorando os ensaios do blog.',
  '404.home': 'Voltar ao início →',
  '404.blog': 'Ir para o blog',
} as const;

export type UIKey = keyof typeof pt;

const en: Record<UIKey, string> = {
  'meta.title': 'Lucas Miqueias · Designer Engineer',
  'meta.description':
    'Designer Engineer based in Natal, Brazil. Good software is born when a designer’s eye meets the rigor of code.',
  'skip': 'Skip to content',
  'lang.label': 'Language',
  'brand.home': 'Lucas Miqueias, home',
  'header.label': 'Lucas Miqueias',
  'blog.back': '← Lucas Miqueias, home',
  'hero.signature': 'LUCAS MIQUEIAS  ·  DESIGNER ENGINEER',
  'hero.manifesto': 'Good software is born when a designer’s eye meets the rigor of code.',
  'hero.cta': 'About me',
  'hero.scroll': 'SCROLL TO EXPLORE · MANIFESTO DECODE, ASCII RAIN & CURSOR GLITCH',
  'hero.portraitAlt': 'Portrait of Lucas Miqueias drawn in ASCII characters',
  'toasts.title': 'LATEST POSTS',
  'toasts.all': 'view all →',
  'toasts.empty': 'The first essays are on their way.',
  'about.eyebrow': 'ABOUT',
  'about.summary':
    'Designer Engineer based in Natal, Brazil, with 12+ years in design (since 2010) — spanning digital product UX/UI, chatbot design and conversational experience at Blip, and now AI software engineering (RAG and LLMs).',
  'about.cv': 'View CV on LinkedIn ↗',
  'about.timeline': 'CAREER TIMELINE',
  'about.stack': 'STACK',
  'footer.eyebrow': 'CONTACT',
  'footer.title': 'Let’s talk.',
  'footer.rights': '© 2026 Lucas Miqueias',
  'post.close': 'Close · Esc',
  'post.closeLabel': 'Close article',
  'post.back': 'Back to home · Esc',
  'post.toc': 'IN THIS ARTICLE',
  'post.readTime': 'MIN READ',
  'post.readShort': 'MIN',
  'post.example': 'EXAMPLE',
  'post.share': 'Share ↗',
  'post.shareX': 'Share on X',
  'post.dialog': 'Article',
  'post.copy': 'Copy link',
  'post.copied': 'Link copied',
  'post.related': 'Keep reading',
  'post.authorBio': 'Designer Engineer building products across design, code and AI.',
  'post.loading': 'Loading article…',
  'post.error': 'Could not load the article.',
  'blog.title': 'Blog',
  'blog.intro': 'Essays on technology, design, AI and programming.',
  'blog.empty': 'No articles published yet.',
  '404.eyebrow': 'ERROR 404 · PAGE NOT FOUND',
  '404.title': 'This page got lost in the light.',
  '404.body': 'The address doesn’t exist or has moved. Head back home or keep exploring the blog.',
  '404.home': 'Back to home →',
  '404.blog': 'Go to the blog',
};

export const ui: Record<Lang, Record<UIKey, string>> = { pt, en };

export const timeline: Record<Lang, Milestone[]> = {
  pt: [
    { period: 'mai 2026 — hoje', role: 'Engenheiro de software sênior · Blip', summary: 'Engenharia de software com IA — soluções com LLMs, RAG e produtos conversacionais.', current: true },
    { period: 'jul 2021 — hoje', role: 'Designer de produtos · Blip', summary: 'Experiência conversacional e chatbots (finanças, varejo, e-commerce, telecom); pesquisa, UI/UX, GPT e Ollama (API, RAG, fine-tuning).' },
    { period: 'out 2020 — mai 2021', role: 'Designer de produtos · Klever', summary: 'DeFi: wallet, exchange, início do Design System (tokens e componentes) e front-end UI.' },
    { period: 'mai 2019 — set 2020', role: 'Designer de produtos · Nurad', summary: 'Saúde e radiologia: pesquisa, UI no Figma, direção de arte, jornadas e protótipos.' },
    { period: 'out 2018 — abr 2019', role: 'Designer de produtos · EasyJur', summary: 'Software jurídico — design de produto e interfaces (Belo Horizonte).' },
    { period: '2016 — 2017', role: 'Designer & Dev Front End · Início de carreira', summary: 'Getty/IO, Evolux, Mix Internet, BrodyCast (co-fundador) e Ratts Rats.' },
  ],
  en: [
    { period: 'May 2026 — present', role: 'Senior Software Engineer · Blip', summary: 'AI software engineering — LLM-powered solutions, RAG, and conversational products.', current: true },
    { period: 'Jul 2021 — present', role: 'Product Designer · Blip', summary: 'Conversational UX and chatbots across finance, retail, e-commerce, and telecom; research, UI/UX, GPT, and Ollama (API, RAG, fine-tuning).' },
    { period: 'Oct 2020 — May 2021', role: 'Product Designer · Klever', summary: 'DeFi: wallet, exchange, Design System foundations (tokens and components), and front-end UI.' },
    { period: 'May 2019 — Sep 2020', role: 'Product Designer · Nurad', summary: 'Healthtech & radiology: research, UI in Figma, art direction, user journeys, and prototypes.' },
    { period: 'Oct 2018 — Apr 2019', role: 'Product Designer · EasyJur', summary: 'Legaltech software — product and interface design (Belo Horizonte).' },
    { period: '2016 — 2017', role: 'Designer & Front-End Dev · Early career', summary: 'Getty/IO, Evolux, Mix Internet, BrodyCast (co-founder), and Ratts Rats.' },
  ],
};

export const stack: { label: string; prism?: boolean }[] = [
  { label: 'React' },
  { label: 'React Flow', prism: true },
  { label: 'TypeScript / JavaScript' },
  { label: 'Figma' },
  { label: 'Penpot' },
  { label: 'LangChain / Python', prism: true },
  { label: 'LLMs', prism: true },
];

export function useTranslations(lang: Lang) {
  return (key: UIKey) => ui[lang][key];
}

/** Caminho localizado: pt na raiz, en em /en. */
export function localePath(lang: Lang, path = '/') {
  const clean = path.startsWith('/') ? path : `/${path}`;
  if (lang === defaultLang) return clean;
  return clean === '/' ? '/en/' : `/en${clean}`;
}

export function getLangFromUrl(url: URL): Lang {
  const [, first] = url.pathname.split('/');
  return first === 'en' ? 'en' : 'pt';
}

/** Equivalente da URL atual no outro idioma. */
export function switchLangPath(url: URL, target: Lang) {
  const path = url.pathname.replace(/^\/en(?=\/|$)/, '') || '/';
  return localePath(target, path);
}

export const categories = {
  ia: { pt: 'IA & AGENTES', en: 'AI & AGENTS', chip: { pt: 'IA', en: 'AI' }, color: 'var(--neon-cyan)' },
  design: { pt: 'DESIGN SYSTEMS', en: 'DESIGN SYSTEMS', chip: { pt: 'Design', en: 'Design' }, color: 'var(--neon-amber)' },
  engenharia: { pt: 'ENGENHARIA', en: 'ENGINEERING', chip: { pt: 'Engenharia', en: 'Engineering' }, color: 'var(--neon-mint)' },
  tecnologia: { pt: 'TECNOLOGIA', en: 'TECHNOLOGY', chip: { pt: 'Tecnologia', en: 'Technology' }, color: 'var(--accent-sky)' },
} as const;
export type Category = keyof typeof categories;

/** "10 dez" / "Dec 10" (toasts) ou "12 DEZ 2026" / "DEC 12, 2026" (leitura). */
export function formatDate(date: Date, lang: Lang, style: 'short' | 'long' = 'short') {
  const locale = lang === 'pt' ? 'pt-BR' : 'en-US';
  const parts = new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value.replace('.', '') ?? '';
  const day = String(Number(get('day')));
  const month = get('month');
  const year = get('year');
  if (lang === 'pt') return style === 'short' ? `${day} ${month}` : `${get('day')} ${month} ${year}`.toUpperCase();
  return style === 'short' ? `${month} ${day}` : `${month} ${get('day')}, ${year}`.toUpperCase();
}
