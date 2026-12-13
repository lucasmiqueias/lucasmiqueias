/**
 * 07 · Idioma PT ↔ EN: os textos visíveis embaralham (140ms) antes de trocar de rota
 * e decodificam (140ms) ao chegar. Com reduced motion, a troca é imediata.
 */
const KEY = 'lm:lang-switch';
const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function targets(extra = '') {
  return [...document.querySelectorAll<HTMLElement>(`[data-scramble]${extra}`)];
}

export function initLangMotion() {
  document.addEventListener('click', async (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[data-lang-link]');
    if (!a || a.getAttribute('aria-current') === 'true' || reduce()) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    try {
      const { scramble, inViewport } = await import('./scramble');
      await Promise.race([
        Promise.all(targets(', [data-hero-title]').filter(inViewport).map((el) => scramble(el, { duration: 0.14, mode: 'out' }))),
        new Promise((r) => setTimeout(r, 400)),
      ]);
      sessionStorage.setItem(KEY, '1');
    } catch {
      /* segue sem animação */
    }
    window.location.href = a.href;
  });

  let flag: string | null = null;
  try {
    flag = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
  } catch {
    /* storage indisponível */
  }
  if (flag && !reduce()) {
    import('./scramble').then(({ scramble, inViewport }) => {
      targets().filter(inViewport).forEach((el) => scramble(el, { duration: 0.14, mode: 'in' }));
    });
  }
}
