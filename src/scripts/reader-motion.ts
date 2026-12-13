/**
 * 05 · Leitura do post: a camada abre a partir do toast clicado (FLIP, 420ms power3.inOut),
 * o corpo entra nos últimos 180ms; fecha com o FLIP reverso (300ms). Reduced motion: só fade de 150ms.
 */
import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';

gsap.registerPlugin(Flip);

const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const source = (opener: HTMLElement | null) => opener?.closest<HTMLElement>('.toast, .card') ?? null;

export function enter(el: HTMLElement, opener: HTMLElement | null) {
  const from = source(opener);
  if (reduce() || !from) {
    return gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: reduce() ? 0.15 : 0.3, ease: 'power1.out', clearProps: 'opacity' });
  }
  const kids = el.children;
  const tl = gsap.timeline({ onComplete: () => void gsap.set([el, ...kids], { clearProps: 'all' }) });
  tl.set(kids, { opacity: 0 });
  tl.from(el, { ...Flip.fit(el, from, { scale: true, getVars: true }), borderRadius: 12, duration: 0.42, ease: 'power3.inOut' });
  tl.to(kids, { opacity: 1, duration: 0.18, ease: 'power1.out' }, 0.42 - 0.18);
  return tl;
}

export function leave(el: HTMLElement, opener: HTMLElement | null) {
  const to = source(opener);
  return new Promise<void>((resolve) => {
    if (reduce() || !to || !to.isConnected) {
      gsap.to(el, { opacity: 0, duration: reduce() ? 0.15 : 0.22, ease: 'power1.out', onComplete: resolve });
      return;
    }
    el.scrollTop = 0;
    const tl = gsap.timeline({ onComplete: resolve });
    tl.to(el.children, { opacity: 0, duration: 0.12 });
    tl.to(el, { ...Flip.fit(el, to, { scale: true, getVars: true }), borderRadius: 12, duration: 0.3, ease: 'power3.inOut' }, 0);
    tl.to(el, { opacity: 0, duration: 0.1 }, 0.2);
  });
}
