/**
 * Coreografia da home (Figma, página 04 · Animações). Só roda com
 * prefers-reduced-motion: no-preference (gsap.matchMedia); com reduce, tudo fica no estado final.
 *
 * 02 · Hero: manifesto em scramble (680ms), assinatura + CTA em fade-up, toasts em sequência (stagger 120ms).
 * 03 · Scroll hero → sobre: o retrato se dissolve e gira em Y (scrub 0.6).
 * 04 · Sobre: bio em fade-up, linha do tempo desenhada no scroll (scrub 0.5), chips em cascata (45ms).
 * 06 · Rodapé: o campo ASCII sobe em paralaxe (scrub 0.7).
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { scramble } from './scramble';
import type { HeroAscii } from './hero-ascii';

gsap.registerPlugin(ScrollTrigger);

const ready = () => document.documentElement.classList.add('motion-ready');

export function initMotion() {
  const mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    heroIntro();
    heroScroll();
    about();
    footer();
  });

  mm.add('(prefers-reduced-motion: reduce)', ready);
}

function heroIntro() {
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  if (!hero) return ready();
  const title = hero.querySelector<HTMLElement>('[data-hero-title]');
  const fadeUps = hero.querySelectorAll<HTMLElement>('[data-hero-signature], [data-hero-cta]');
  const toastsHead = hero.querySelector<HTMLElement>('.toasts__header');
  const toasts = hero.querySelectorAll<HTMLElement>('[data-toast]');

  // Rede lenta: o texto já apareceu pela rede de segurança do Base.astro — não esconde de novo.
  if (document.documentElement.classList.contains('motion-skip')) return ready();

  gsap.set(fadeUps, { opacity: 0, y: 10 });
  gsap.set([toastsHead, ...toasts].filter(Boolean), { opacity: 0, y: 16, scale: 0.98 });
  if (title) gsap.set(title, { opacity: 0 });
  ready();

  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    const tl = gsap.timeline();
    if (title) {
      tl.set(title, { opacity: 1 }, 0);
      tl.add(() => void scramble(title, { duration: 0.68, mode: 'in', hideBeforeWave: true }), 0);
    }
    tl.to(fadeUps, { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out', stagger: 0.08 }, 0.1);
    tl.to([toastsHead, ...toasts].filter(Boolean), { opacity: 1, y: 0, scale: 1, duration: 0.58, ease: 'expo.out', stagger: 0.12 }, 0.52);
  };

  // O texto entra junto com a chuva do retrato, sem esperar o fim dela: com carregamento lento,
  // o manifesto, a assinatura, o CTA e os toasts não ficam escondidos.
  start();
}

function heroScroll() {
  const hero = document.querySelector<HTMLElement & { heroAscii?: HeroAscii }>('[data-hero]');
  const about = document.querySelector<HTMLElement>('#sobre');
  if (!hero || !about) return;
  const layers = hero.querySelectorAll<HTMLElement>('[data-hero-canvas], [data-hero-2d], [data-hero-static]');
  const light = about.querySelector<HTMLElement>('.about__light');
  const tl = gsap.timeline({
    scrollTrigger: { trigger: about, start: 'top bottom', end: 'top 35%', scrub: 0.6 },
    onUpdate() {
      hero.heroAscii?.setDissolve(tl.progress());
    },
  });
  tl.fromTo(layers, { rotateY: 0, transformPerspective: 1400 }, { rotateY: 42, ease: 'none', duration: 1 }, 0);
  tl.to(hero.querySelector('[data-hero-2d]'), { opacity: 0.15, ease: 'none', duration: 1 }, 0);
  if (light) tl.fromTo(light, { opacity: 0.2, scale: 0.92, rotateY: -30, transformPerspective: 1200 }, { opacity: 1, scale: 1, rotateY: 0, ease: 'none', duration: 1 }, 0);
}

function about() {
  const section = document.querySelector<HTMLElement>('#sobre');
  if (!section) return;

  const left = section.querySelectorAll<HTMLElement>('.about__eyebrow, .about__summary, .about__cv');
  // fromTo com valores finais explícitos: evita ler opacidade no meio de uma transição CSS no refresh.
  gsap.fromTo(left, { opacity: 0, y: 16 }, {
    opacity: 1, y: 0, duration: 0.45, ease: 'power2.out', stagger: 0.06,
    scrollTrigger: { trigger: section, start: 'top 80%', once: true },
  });

  const timeline = section.querySelector<HTMLElement>('[data-timeline]');
  if (timeline) {
    const items = [...timeline.querySelectorAll<HTMLElement>('[data-milestone]')];
    const tl = gsap.timeline({
      scrollTrigger: { trigger: timeline, start: 'top 75%', end: 'bottom 45%', scrub: 0.5 },
    });
    items.forEach((m, i) => {
      const dot = m.querySelector('.milestone__dot');
      const info = m.querySelector('.milestone__info');
      const line = m.querySelector('.milestone__line');
      tl.fromTo(dot, { scale: 0 }, { scale: 1, duration: 0.2, ease: 'none' }, i);
      tl.fromTo(info, { opacity: 0, x: -8 }, { opacity: 1, x: 0, duration: 0.4, ease: 'none' }, i);
      if (line) tl.fromTo(line, { scaleY: 0 }, { scaleY: 1, duration: 1, ease: 'none' }, i + 0.1);
    });
  }

  const chips = section.querySelectorAll<HTMLElement>('.stack__chips .chip');
  gsap.fromTo(chips, { opacity: 0, scale: 0.94 }, {
    opacity: 1, scale: 1, duration: 0.42, ease: 'power2.out', stagger: 0.045,
    scrollTrigger: { trigger: section.querySelector('.stack'), start: 'top 88%', once: true },
  });
}

function footer() {
  const el = document.querySelector<HTMLElement>('.footer');
  const field = el?.querySelector<HTMLElement>('.ascii-field--footer pre');
  if (!el || !field) return;
  gsap.fromTo(field, { y: 48, opacity: 0.35 }, {
    y: 0, opacity: 0.72, ease: 'none',
    scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom bottom', scrub: 0.7 },
  });
}
