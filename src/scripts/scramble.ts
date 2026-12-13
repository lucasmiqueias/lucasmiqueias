import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(SplitText);

export const GLYPHS = '·:+*#%@';
const pick = () => GLYPHS[(Math.random() * GLYPHS.length) | 0];

/**
 * Scramble por caractere sem layout shift: cada letra fica transparente e um glifo mono
 * é desenhado por cima (::after, ver .scr em global.css) até ela "assentar".
 *
 * mode 'in'  → começa embaralhado e decodifica em onda esquerda → direita.
 * mode 'out' → texto legível vira glifos em onda esquerda → direita.
 */
export function scramble(el: HTMLElement, { duration = 0.68, mode = 'in' as 'in' | 'out', hideBeforeWave = false } = {}) {
  const split = new SplitText(el, { type: 'words,chars', charsClass: 'scr-char' });
  const chars = split.chars as HTMLElement[];
  const n = chars.length || 1;
  const state = { p: 0 };
  let frame = 0;
  chars.forEach((c) => {
    c.dataset.g = pick();
    if (mode === 'in') c.classList.add('scr');
    if (hideBeforeWave) c.style.opacity = '0';
  });
  return new Promise<void>((resolve) => {
    gsap.to(state, {
      p: 1,
      duration,
      ease: 'none',
      onUpdate() {
        frame++;
        chars.forEach((c, i) => {
          const start = (i / n) * 0.6;
          const end = start + 0.4;
          if (mode === 'in') {
            if (state.p >= end) c.classList.remove('scr');
            else if (state.p >= start) {
              c.style.opacity = '';
              if (frame % 2 === 0) c.dataset.g = pick(); // 2–3 glifos antes de assentar
            }
          } else if (state.p >= start) {
            c.classList.add('scr');
            if (frame % 2 === 0) c.dataset.g = pick();
          }
        });
      },
      onComplete() {
        if (mode === 'in') split.revert();
        resolve();
      },
    });
  });
}

/** Está (pelo menos em parte) na viewport? */
export function inViewport(el: Element) {
  const r = el.getBoundingClientRect();
  return r.bottom > 0 && r.top < window.innerHeight && r.width > 0;
}
