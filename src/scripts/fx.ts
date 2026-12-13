/**
 * Micro-interações dos botões e dos toasts de post, na linguagem do ASCII do hero:
 * - hover/foco: o texto faz scramble → decode, um glitch RGB sutil e caracteres que se
 *   reorganizam sobre a borda;
 * - entrada: decode quando o elemento aparece na tela;
 * - clique: um pulso.
 * Sem JS extra pesado (nada de GSAP aqui) e desligado com prefers-reduced-motion.
 * O texto real nunca muda: cada letra fica transparente e o glifo é desenhado por cima (.scr),
 * então leitores de tela e o layout não são afetados.
 */
const SEL = '.btn, .toast, .card';
const GLYPHS = '·:+*#%@<>/|=';
const EDGE = ' ·.:-=+*#%@';
const pick = (s = GLYPHS) => s[(Math.random() * s.length) | 0];

type Fx = { chars: HTMLElement[]; edge: HTMLElement; top: HTMLElement; bottom: HTMLElement; timer: number; playing: boolean };
const state = new WeakMap<HTMLElement, Fx>();

function wrapChars(root: HTMLElement): HTMLElement[] {
  const out: HTMLElement[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement?.closest('[aria-hidden="true"], .fx-edge, .sr-only') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  for (const node of nodes) {
    const text = node.data;
    if (!text.trim()) continue;
    // Um único wrapper por nó de texto: dentro de um flex (.btn), cada letra viraria um item com gap.
    const frag = document.createElement('span');
    frag.className = 'fx-t';
    for (const ch of text) {
      if (ch === ' ' || ch === '\n') {
        frag.append(ch);
        continue;
      }
      const span = document.createElement('span');
      span.className = 'fx-c';
      span.textContent = ch;
      frag.append(span);
      out.push(span);
    }
    node.replaceWith(frag);
  }
  return out;
}

function setup(el: HTMLElement): Fx {
  let fx = state.get(el);
  if (fx) return fx;
  const label = el.classList.contains('toast')
    ? el.querySelector<HTMLElement>('.toast__title') ?? el
    : el.classList.contains('card')
      ? el.querySelector<HTMLElement>('.card__title a') ?? el
      : el;
  const edge = document.createElement('span');
  edge.className = 'fx-edge';
  edge.setAttribute('aria-hidden', 'true');
  const top = document.createElement('span');
  const bottom = document.createElement('span');
  top.className = 'fx-edge__row fx-edge__row--top';
  bottom.className = 'fx-edge__row fx-edge__row--bottom';
  edge.append(top, bottom);
  fx = { chars: wrapChars(label), edge, top, bottom, timer: 0, playing: false };
  el.append(edge);
  el.dataset.fx = '';
  state.set(el, fx);
  return fx;
}

/** Decode: as letras passam por 2–3 glifos e assentam em onda esquerda → direita. */
function decode(fx: Fx, duration = 320) {
  if (fx.playing || !fx.chars.length) return;
  fx.playing = true;
  const n = fx.chars.length;
  const t0 = performance.now();
  fx.chars.forEach((c) => {
    c.classList.add('scr');
    c.dataset.g = pick();
  });
  let frame = 0;
  const step = (now: number) => {
    const p = Math.min(1, (now - t0) / duration);
    frame++;
    fx.chars.forEach((c, i) => {
      const end = (i / n) * 0.6 + 0.4;
      if (p >= end) c.classList.remove('scr');
      else if (frame % 2 === 0) c.dataset.g = pick();
    });
    if (p < 1) requestAnimationFrame(step);
    else fx.playing = false;
  };
  requestAnimationFrame(step);
}

/** Borda: caracteres que se reorganizam por ~420ms e assentam num pontilhado. */
function edgeRows(el: HTMLElement, fx: Fx, settle = false) {
  const inset = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
  const count = Math.max(4, Math.floor((el.clientWidth - inset * 1.2) / 5.4));
  const row = () =>
    Array.from({ length: count }, (_, i) => (settle ? (i % 3 === 0 ? '·' : ' ') : pick(EDGE))).join('');
  fx.top.textContent = row();
  fx.bottom.textContent = row();
  el.style.setProperty('--fx-inset', `${inset * 0.6}px`);
}

function play(el: HTMLElement) {
  const fx = setup(el);
  decode(fx);
  el.classList.add('fx-on', 'fx-glitch');
  window.clearInterval(fx.timer);
  const t0 = performance.now();
  edgeRows(el, fx);
  fx.timer = window.setInterval(() => {
    const done = performance.now() - t0 > 420;
    edgeRows(el, fx, done);
    if (done) window.clearInterval(fx.timer);
  }, 55);
  window.setTimeout(() => el.classList.remove('fx-glitch'), 280);
}

function stop(el: HTMLElement) {
  const fx = state.get(el);
  if (!fx) return;
  if (el.matches(':hover') || el.matches(':focus-visible') || !!el.querySelector(':focus-visible')) return;
  window.clearInterval(fx.timer);
  el.classList.remove('fx-on');
}

function pulse(el: HTMLElement) {
  el.classList.remove('fx-pulse');
  void el.offsetWidth; // reinicia a animação
  el.classList.add('fx-pulse');
  window.setTimeout(() => el.classList.remove('fx-pulse'), 420);
}

export function initFx() {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches) return;

  const target = (e: Event) => (e.target instanceof Element ? e.target.closest<HTMLElement>(SEL) : null);
  const enabled = () => !motion.matches;

  document.addEventListener('pointerover', (e) => {
    const el = target(e);
    if (el && enabled() && !el.contains(e.relatedTarget as Node)) play(el);
  });
  document.addEventListener('pointerout', (e) => {
    const el = target(e);
    if (el && !el.contains(e.relatedTarget as Node)) stop(el);
  });
  document.addEventListener('focusin', (e) => {
    const el = target(e);
    if (el && enabled() && (e.target as Element).matches(':focus-visible')) play(el);
  });
  document.addEventListener('focusout', (e) => {
    const el = target(e);
    if (el) window.setTimeout(() => stop(el), 0);
  });
  document.addEventListener('pointerdown', (e) => {
    const el = target(e);
    if (el && enabled()) pulse(el);
  });
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && document.activeElement instanceof HTMLElement && document.activeElement.matches(SEL) && enabled()) {
      pulse(document.activeElement);
    }
  });

  // Entrada: decode quando aparece (no hero, depois da intro). Cards entram em sequência (stagger).
  const cards = [...document.querySelectorAll<HTMLElement>('.card')];
  cards.forEach((c) => c.classList.add('fx-enter'));
  let batch = 0;
  let batchTimer = 0;
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        io.unobserve(entry.target);
        const el = entry.target as HTMLElement;
        if (el.classList.contains('fx-enter')) {
          const delay = batch++ * 90;
          window.clearTimeout(batchTimer);
          batchTimer = window.setTimeout(() => (batch = 0), 400);
          window.setTimeout(() => {
            el.classList.remove('fx-enter');
            if (enabled()) decode(setup(el), 480);
          }, delay);
          continue;
        }
        const delay = el.closest('[data-hero]') ? 1500 : 0;
        window.setTimeout(() => enabled() && decode(setup(el), 420), delay);
      }
    },
    { rootMargin: '0px 0px -8% 0px' },
  );
  document.querySelectorAll<HTMLElement>(SEL).forEach((el) => io.observe(el));
}
