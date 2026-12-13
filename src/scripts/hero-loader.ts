/**
 * Carrega a ilha three.js do hero só quando faz sentido:
 * - movimento permitido (prefers-reduced-motion: no-preference);
 * - WebGL disponível;
 * - o hero visível (IntersectionObserver) e o navegador ocioso.
 * Caso contrário, fica o retrato ASCII estático gerado no build.
 */
export function initHero() {
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  const mount = hero?.querySelector<HTMLElement>('[data-hero-canvas]');
  if (!hero || !mount) return;

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches || !hasWebGL()) return;

  hero.dataset.live = 'pending';
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    import('./hero-ascii')
      .then(({ mountHeroAscii }) => mountHeroAscii(hero, mount, mount.dataset.photo ?? ''))
      .catch((err) => {
        console.warn('[hero] WebGL indisponível, mantendo o fallback estático.', err);
        hero.dataset.live = 'failed';
        hero.dispatchEvent(new CustomEvent('hero:revealed'));
      });
  };

  const idle = (cb: () => void) =>
    'requestIdleCallback' in window ? window.requestIdleCallback(cb, { timeout: 1200 }) : setTimeout(cb, 200);

  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      io.disconnect();
      idle(start);
    }
  });
  io.observe(hero);
}

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}
