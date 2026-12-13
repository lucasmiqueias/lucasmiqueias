/**
 * Camada de leitura do post, sobre a página, com URL própria (/blog/slug e /en/blog/slug).
 *
 * - Link direto: a rota estática já vem com a camada aberta (funciona sem JS).
 * - Na home: clique num post busca a rota estática, injeta a camada e faz pushState.
 * - Fecha com Esc, com "Fechar" ou com o botão Voltar do navegador; devolve o foco a quem abriu.
 * - Enquanto aberta, o resto da página fica `inert` (foco preso na camada) e sem scroll.
 */
type Opts = { push?: boolean };
type Motion = typeof import('./reader-motion');

let motion: Promise<Motion> | null = null;
const loadMotion = () => (motion ??= import('./reader-motion'));

const SEL_LINK = 'a[data-post-link]';

export function initReader() {
  const root = document.querySelector<HTMLElement>('[data-reader-root]');
  if (!root) return;

  const homeUrl = root.dataset.home ?? '/';
  const homeTitle = root.dataset.homeTitle ?? document.title;
  let current: HTMLElement | null = null;
  let opener: HTMLElement | null = null;
  let pushed = false;
  let cleanup: (() => void) | null = null;
  // Busca em andamento: cada open() cancela a anterior; respostas obsoletas são descartadas.
  let pending: AbortController | null = null;
  let seq = 0;
  const cancelPending = () => {
    pending?.abort();
    pending = null;
    seq++;
  };

  const background = () =>
    [...document.body.children].filter((el) => el !== root && el.tagName !== 'SCRIPT' && !el.matches('[data-skip]')) as HTMLElement[];

  function activate(el: HTMLElement, animate = true) {
    cleanup?.();
    current = el;
    document.body.classList.add('is-locked');
    background().forEach((b) => (b.inert = true));
    document.querySelector('[data-skip]')?.setAttribute('href', '#reader-title');
    if (el.dataset.title) document.title = el.dataset.title;
    cleanup = wire(el);
    el.focus({ preventScroll: true });
    if (animate) loadMotion().then((m) => m.enter(el, opener)).catch(() => undefined);
    document.dispatchEvent(new CustomEvent('reader:open', { detail: { el, opener } }));
  }

  async function teardown() {
    cleanup?.();
    cleanup = null;
    const el = current;
    current = null;
    if (el) {
      try {
        const m = await Promise.race([loadMotion(), new Promise<null>((r) => setTimeout(() => r(null), 300))]);
        if (m) await m.leave(el, opener);
      } catch {
        /* sem animação */
      }
      el.remove();
    }
    document.body.classList.remove('is-locked');
    background().forEach((b) => (b.inert = false));
    document.querySelector('[data-skip]')?.setAttribute('href', '#conteudo');
    document.title = homeTitle;
    const target = opener && opener.isConnected ? opener : document.querySelector<HTMLElement>('#hero-title');
    target?.focus({ preventScroll: !!opener });
    opener = null;
    pushed = false;
    document.dispatchEvent(new CustomEvent('reader:closed'));
  }

  async function open(href: string, trigger: HTMLElement | null, { push = true }: Opts = {}) {
    cancelPending();
    const ctrl = (pending = new AbortController());
    const id = seq;
    const stale = () => id !== seq || ctrl.signal.aborted;
    if (trigger && !current) opener = trigger;
    try {
      const res = await fetch(href, { headers: { Accept: 'text/html' }, signal: ctrl.signal });
      if (!res.ok) throw new Error(String(res.status));
      const html = await res.text();
      if (stale()) return; // usuário já voltou/fechou ou abriu outro post
      pending = null;
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const next = doc.querySelector<HTMLElement>('[data-reader]');
      if (!next) throw new Error('reader not found');
      const node = document.importNode(next, true);
      const wasOpen = !!current;
      if (current) current.replaceWith(node);
      else root!.appendChild(node);
      if (push) {
        if (wasOpen) history.replaceState({ reader: href }, '', href);
        else {
          history.pushState({ reader: href }, '', href);
          pushed = true;
        }
      }
      current = null; // força o re-wire
      activate(node);
      node.scrollTop = 0;
    } catch {
      if (stale()) return; // cancelada: não navega nem mexe no histórico
      window.location.href = href; // fallback: navegação normal para a rota estática
    }
  }

  function close() {
    cancelPending();
    if (!current) return;
    document.dispatchEvent(new CustomEvent('reader:close', { detail: { el: current } }));
    if (pushed) {
      history.back(); // o popstate termina o fechamento
      return;
    }
    // Chegou por link direto: troca a URL para a home sem recarregar.
    history.replaceState({}, '', homeUrl);
    teardown();
  }

  // Wiring de uma camada aberta: botões, progresso, sumário e Esc.
  function wire(el: HTMLElement) {
    const ac = new AbortController();
    const { signal } = ac;

    el.querySelectorAll<HTMLElement>('[data-reader-close]').forEach((b) =>
      b.addEventListener('click', (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        close();
      }, { signal }),
    );

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
      }
    }, { signal });

    // Barra de progresso
    const bar = el.querySelector<HTMLElement>('[data-reader-progress]');
    const onScroll = () => {
      const max = el.scrollHeight - el.clientHeight;
      bar?.style.setProperty('--progress', String(max > 0 ? Math.min(1, el.scrollTop / max) : 0));
    };
    el.addEventListener('scroll', onScroll, { passive: true, signal });
    onScroll();

    // Copiar / compartilhar
    const status = el.querySelector<HTMLElement>('[data-reader-status]');
    const copy = async (btn: HTMLElement) => {
      const url = btn.dataset.url ?? location.href;
      try {
        await navigator.clipboard.writeText(url);
        if (status) status.textContent = btn.dataset.copied ?? '';
        const prev = btn.textContent;
        btn.textContent = btn.dataset.copied ?? prev;
        setTimeout(() => (btn.textContent = prev), 1800);
      } catch {
        window.prompt('URL', url);
      }
    };
    el.querySelectorAll<HTMLElement>('[data-reader-copy]').forEach((b) => b.addEventListener('click', () => copy(b), { signal }));
    el.querySelectorAll<HTMLElement>('[data-reader-share]').forEach((b) =>
      b.addEventListener('click', async () => {
        if (navigator.share) {
          try {
            await navigator.share({ title: b.dataset.title, url: b.dataset.url });
          } catch {
            /* cancelado */
          }
        } else copy(b);
      }, { signal }),
    );

    // Sumário: item ativo + rolagem dentro da camada
    const links = [...el.querySelectorAll<HTMLAnchorElement>('[data-toc-link]')];
    const details = el.querySelector<HTMLDetailsElement>('[data-toc]');
    const currentLabel = el.querySelector<HTMLElement>('[data-toc-current]');
    if (details && window.matchMedia('(max-width: 860px)').matches) details.open = false;
    const setActive = (slug: string) => {
      links.forEach((a) => a.setAttribute('aria-current', String(a.dataset.tocLink === slug)));
      const active = links.find((a) => a.dataset.tocLink === slug);
      if (currentLabel && active) currentLabel.textContent = ` · ${active.textContent}`;
    };
    const headings = links.map((a) => el.querySelector<HTMLElement>(`#${CSS.escape(a.dataset.tocLink!)}`)).filter(Boolean) as HTMLElement[];
    if (headings.length) {
      const io = new IntersectionObserver(
        (entries) => {
          const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
          if (visible[0]) setActive(visible[0].target.id);
        },
        { root: el, rootMargin: '-90px 0px -65% 0px' },
      );
      headings.forEach((h) => io.observe(h));
      signal.addEventListener('abort', () => io.disconnect());
    }
    links.forEach((a) =>
      a.addEventListener('click', (e) => {
        const target = el.querySelector<HTMLElement>(`#${CSS.escape(a.dataset.tocLink!)}`);
        if (!target) return;
        e.preventDefault();
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
        if (details && window.matchMedia('(max-width: 860px)').matches) details.open = false;
      }, { signal }),
    );

    return () => ac.abort();
  }

  // Delegação: qualquer link de post na página (toasts) ou dentro da camada (relacionados).
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element).closest<HTMLAnchorElement>(SEL_LINK);
    if (!a || a.origin !== location.origin) return;
    e.preventDefault();
    open(a.pathname, a);
  });

  // Esc durante uma busca ainda sem camada: cancela a abertura.
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && pending && !current) cancelPending();
  });

  window.addEventListener('popstate', (e) => {
    const state = e.state as { reader?: string } | null;
    if (state?.reader) {
      pushed = true;
      open(state.reader, null, { push: false });
    } else {
      cancelPending();
      if (current) {
        pushed = false;
        teardown();
      }
    }
  });

  // Link direto: a camada já veio aberta do servidor.
  const initial = root.querySelector<HTMLElement>('[data-reader]');
  if (initial) {
    history.replaceState({ reader: location.pathname }, '');
    pushed = false;
    activate(initial, false);
  }
}
