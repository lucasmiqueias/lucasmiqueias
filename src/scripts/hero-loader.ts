/**
 * Retrato do hero, sempre em ASCII desde o primeiro quadro:
 * 1. canvas 2D (leve, sem three.js): faz a entrada (chuva/decode até formar o rosto);
 *    com reduced-motion, desenha o quadro final direto;
 * 2. three.js (lazy: WebGL disponível, movimento permitido, hero visível e navegador ocioso):
 *    quando fica pronto, assume no mesmo ponto com um crossfade, com a mesma geometria,
 *    a mesma luminância e o mesmo relógio de cores.
 * Sem JS, fica o <pre> ASCII gerado no build.
 */
import { mountAscii2D } from './hero-ascii2d';

export function initHero() {
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  const host2d = hero?.querySelector<HTMLElement>('[data-hero-2d]');
  const mount = hero?.querySelector<HTMLElement>('[data-hero-canvas]');
  if (!hero || !host2d || !mount) return;
  const luma = hero.dataset.luma ?? '';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  hero.dataset.live = 'pending'; // a intro do texto espera o 'hero:revealed'

  mountAscii2D(hero, host2d, luma, !reduce)
    .then((a2d) => {
      if (reduce || !hasWebGL()) return;
      const start = () =>
        import('./hero-ascii')
          .then(({ mountHeroAscii }) => mountHeroAscii(hero, mount, luma, a2d.t0))
          .then(() => a2d.ready)
          .then(() =>
            requestAnimationFrame((now) => {
              a2d.redraw((now - a2d.t0) / 1000); // mesmas cores no instante da troca
              hero.classList.add('is-live');
            }),
          )
          .catch((err) => console.warn('[hero] WebGL indisponível, mantendo o ASCII 2D.', err));
      const idle = (cb: () => void) =>
        'requestIdleCallback' in window ? window.requestIdleCallback(cb, { timeout: 1200 }) : setTimeout(cb, 200);
      const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          idle(start);
        }
      });
      io.observe(hero);
    })
    .catch(() => hero.dispatchEvent(new CustomEvent('hero:revealed')));
}

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}
