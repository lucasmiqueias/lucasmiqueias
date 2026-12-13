/**
 * Retrato ASCII em tela cheia (fundo do hero), em three.js.
 *
 * Um único plano com ShaderMaterial divide a tela numa grade de células. Para cada célula:
 *  - lê a luminância da foto e escolhe um glifo da rampa " .:-=+*#%@" (atlas em textura);
 *  - soma a "chuva" (colunas que descem e densificam no rosto);
 *  - perto do cursor: deslocamento radial (falloff gaussiano), shift de 2 níveis no charset,
 *    troca aleatória de glifos e RGB split (-3px sky / +3px solar) proporcional à velocidade.
 * Spec: Figma, página 04 (02 · Hero) e nó 01b (Cursor deformando o retrato ASCII).
 */
import {
  CanvasTexture,
  LinearFilter,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  NoColorSpace,
  LinearMipmapLinearFilter,
  Texture,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { PORTRAIT_RAMP, TONE } from '../lib/portrait-tone';

const RAMP = PORTRAIT_RAMP;
const EXTRA = '01<>/\\|+*#%@:=';
const GLYPHS = RAMP + EXTRA;
const FONT = '"Geist Mono Variable", "Geist Mono", ui-monospace, monospace';

export type HeroAscii = {
  /** 0 → 1: dissolve do retrato no scroll (hero → sobre). */
  setDissolve: (v: number) => void;
  destroy: () => void;
};

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const fragmentShader = /* glsl */ `
  precision highp float;
  uniform vec2 uRes;        // px CSS
  uniform float uDpr;
  uniform vec2 uCell;       // tamanho da célula (px CSS)
  uniform float uTime;
  uniform sampler2D uPhoto;
  uniform sampler2D uAtlas;
  uniform float uGlyphs;    // total de glifos no atlas
  uniform float uRamp;      // glifos da rampa de densidade
  uniform vec2 uFace;       // centro do retrato (px CSS, origem no topo)
  uniform float uFaceSize;  // lado do quadrado da foto (px CSS)
  uniform vec2 uMouse;      // px CSS, origem no topo
  uniform float uPointer;   // 0..1 (mola)
  uniform float uVel;       // 0..1 velocidade do cursor (decai)
  uniform float uRadius;    // raio de influência
  uniform float uReveal;    // loader 0..1
  uniform float uDissolve;  // scroll 0..1
  uniform float uScroll;    // scrollY / altura da viewport
  uniform vec3 uTone;       // janela lo, hi e gamma da luminância (portrait-tone.ts)

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
  float hash1(float n) { return fract(sin(n * 91.3458) * 47453.5453); }

  // Paleta do site em ciclo fechado: cobalt → sky → glow-white → amber → solar → prism-mint → cobalt.
  vec3 palette(float t) {
    t = fract(t) * 6.0;
    vec3 cobalt = vec3(0.169, 0.420, 1.0);  // #2b6bff
    vec3 sky    = vec3(0.482, 0.682, 0.910); // #7baee8
    vec3 glow   = vec3(0.957, 0.969, 0.988); // #f4f7fc
    vec3 amber  = vec3(0.961, 0.635, 0.365); // #f5a25d
    vec3 solar  = vec3(0.941, 0.420, 0.180); // #f06b2e
    vec3 mint   = vec3(0.455, 0.678, 0.573); // #74ad92
    float f = smoothstep(0.0, 1.0, fract(t));
    if (t < 1.0) return mix(cobalt, sky, f);
    if (t < 2.0) return mix(sky, glow, f);
    if (t < 3.0) return mix(glow, amber, f);
    if (t < 4.0) return mix(amber, solar, f);
    if (t < 5.0) return mix(solar, mint, f);
    return mix(mint, cobalt, f);
  }

  vec3 prism(float x) {
    vec3 c0 = vec3(0.169, 0.420, 1.0);    // #2b6bff
    vec3 c1 = vec3(0.298, 0.788, 1.0);    // #4cc9ff
    vec3 c2 = vec3(0.957, 0.969, 1.0);    // #f4f7ff
    vec3 c3 = vec3(1.0, 0.722, 0.302);    // #ffb84d
    vec3 c4 = vec3(1.0, 0.494, 0.180);    // #ff7e2e
    vec3 c5 = vec3(0.298, 0.949, 0.800);  // #4cf2cc
    if (x < 0.30) return mix(c0, c1, x / 0.30);
    if (x < 0.56) return mix(c1, c2, (x - 0.30) / 0.26);
    if (x < 0.76) return mix(c2, c3, (x - 0.56) / 0.20);
    if (x < 0.90) return mix(c3, c4, (x - 0.76) / 0.14);
    return mix(c4, c5, (x - 0.90) / 0.10);
  }

  // Intensidade do cursor num ponto (falloff gaussiano).
  float influence(vec2 p) {
    vec2 d = p - uMouse;
    return exp(-dot(d, d) / (uRadius * uRadius * 0.5)) * uPointer;
  }

  // Tinta do glifo no ponto p (px CSS). Devolve também o brilho da célula.
  float glyphInk(vec2 p, out float bright) {
    float g = influence(p);
    vec2 dir = normalize(p - uMouse + 0.0001);
    // deslocamento radial até 28px (força 0.72) + dispersão do dissolve
    vec2 q = p - dir * 28.0 * 0.72 * g;
    vec2 cell = floor(q / uCell);
    vec2 jitter = (vec2(hash(cell), hash(cell + 3.7)) - 0.5) * 90.0 * uDissolve;
    q += jitter;
    cell = floor(q / uCell);
    vec2 local = fract(q / uCell);
    vec2 cc = (cell + 0.5) * uCell;

    // Foto
    vec2 uv = (cc - (uFace - 0.5 * uFaceSize)) / uFaceSize;
    float lum = 0.0;
    if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) {
      float l = dot(texture2D(uPhoto, vec2(uv.x, 1.0 - uv.y)).rgb, vec3(0.299, 0.587, 0.114));
      lum = pow(clamp((l - uTone.x) / (uTone.y - uTone.x), 0.0, 1.0), uTone.z);
      float edge = min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y));
      lum *= smoothstep(0.0, 0.09, edge + (hash(cell) - 0.5) * 0.05);
    }

    // Chuva: colunas esparsas que descem com velocidade orgânica
    float col = cell.x;
    float rows = uRes.y / uCell.y;
    float epoch = floor(uTime / 7.0 + hash1(col));
    float colOn = step(hash1(col * 1.37 + epoch), 0.16 + lum * 0.6);
    float speed = 5.0 + hash1(col + 11.0) * 11.0;
    float trail = 5.0 + hash1(col + 23.0) * 16.0;
    float head = mod(uTime * speed + hash1(col + 5.0) * 200.0, rows + trail);
    float dist = head - cell.y;
    float rain = (dist > 0.0 && dist < trail) ? (1.0 - dist / trail) : 0.0;
    rain *= colOn;

    // Loader: onda radial a partir do rosto
    float rd = length(cc - uFace) / max(uRes.x, uRes.y);
    float reveal = smoothstep(uReveal * 1.15, uReveal * 1.15 - 0.12, rd);
    float idle = step(0.985, hash(cell + floor(uTime * 2.0))) * 0.25 * (1.0 - uReveal);

    // Campo de luz ambiente (halo de '.:-' ao redor do retrato, como no Figma)
    vec2 ad = (cc - uFace - vec2(0.14, 0.04) * uFaceSize) / (vec2(0.5, 0.42) * uFaceSize);
    float amb = 0.07 * exp(-dot(ad, ad) * 1.6) + (hash(cell + 9.1) - 0.5) * 0.03;
    amb *= step(0.7, hash(cell + 4.2)); // granulado

    float b = max(max(lum, amb) * reveal, rain * (0.35 + 0.5 * lum)) + idle;
    b *= 1.0 - uDissolve * 0.85;
    bright = b;

    float idx = floor(b * (uRamp - 1.0) + 0.5);
    // shift no charset perto do cursor (≈2 níveis da rampa antiga de 10 → 14 dos 70 atuais)
    idx = min(uRamp - 1.0, idx + floor(g * uRamp * 0.2) * step(0.05, b));
    // glifos de chuva e troca aleatória perto do cursor
    float swap = step(hash(cell + floor(uTime * 12.0)), g * 0.45) + step(0.5, rain) * step(lum, 0.08) * step(0.6, hash(cell + floor(uTime * 8.0)));
    if (swap > 0.0 && b > 0.04) idx = uRamp + floor(hash(cell + floor(uTime * 15.0)) * (uGlyphs - uRamp));
    if (idx < 0.5) return 0.0;

    vec2 guv = vec2((idx + local.x) / uGlyphs, 1.0 - local.y);
    return texture2D(uAtlas, guv).r;
  }

  void main() {
    vec2 p = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;
    float b, bR, bB;
    float ink = glyphInk(p, b);
    float g = influence(p);
    float split = 3.0 * clamp(uVel, 0.0, 1.0) * g + 1.2 * g;
    float inkSky = split > 0.05 ? glyphInk(p + vec2(split, 0.0), bR) : 0.0;   // canal deslocado -3px
    float inkSolar = split > 0.05 ? glyphInk(p - vec2(split, 0.0), bB) : 0.0; // canal deslocado +3px

    // Cor em movimento: a paleta desliza em diagonal, com ondas lentas; o cursor e o scroll empurram a fase.
    vec2 n = p / uRes;
    float wave = 0.07 * sin(n.y * 7.0 + uTime * 0.35) + 0.05 * sin(n.x * 5.0 - uTime * 0.22);
    float phase = n.x * 0.55 + n.y * 0.22 + wave + uTime * 0.025 + uScroll * 0.35 + g * 0.18;
    // cores escuras (cobalt) clareiam com o brilho da célula: o rosto continua legível em qualquer fase
    vec3 base = mix(palette(phase), vec3(1.0), b * 0.28);
    vec3 col = vec3(0.027, 0.035, 0.059); // #07090f
    col += base * ink * (0.3 + 1.0 * b);
    col += vec3(0.298, 0.788, 1.0) * inkSky * 0.55;
    col += vec3(0.941, 0.420, 0.180) * inkSolar * 0.55;
    // bloom barato: halo da célula
    col += base * b * 0.06 + vec3(0.298, 0.788, 1.0) * b * 0.05;
    // scanline local perto do cursor
    col *= 1.0 - 0.22 * g * step(0.5, fract(p.y / 3.0));
    gl_FragColor = vec4(col, 1.0);
  }
`;

function makeAtlas(): CanvasTexture {
  const cw = 32;
  const ch = 60;
  const canvas = document.createElement('canvas');
  canvas.width = cw * GLYPHS.length;
  canvas.height = ch;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#fff';
  ctx.font = `500 50px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  [...GLYPHS].forEach((g, i) => ctx.fillText(g, i * cw + cw / 2, ch / 2 + 3));
  const tex = new CanvasTexture(canvas);
  // células pequenas: mipmaps evitam cintilação dos glifos
  tex.minFilter = LinearMipmapLinearFilter;
  tex.magFilter = LinearFilter;
  tex.generateMipmaps = true;
  return tex;
}

export async function mountHeroAscii(hero: HTMLElement, mount: HTMLElement, photoSrc: string): Promise<HeroAscii> {
  await document.fonts?.load(`500 32px ${FONT}`).catch(() => undefined);

  const photo: Texture = await new TextureLoader().loadAsync(photoSrc);
  photo.colorSpace = NoColorSpace; // luminância crua, igual à do fallback gerado no build
  photo.minFilter = LinearFilter;
  photo.generateMipmaps = false;

  const renderer = new WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'low-power' });
  renderer.setClearColor(0x07090f, 1);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  mount.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden', 'true');

  const uniforms = {
    uRes: { value: new Vector2(1, 1) },
    uDpr: { value: dpr },
    uCell: { value: new Vector2(8.8, 16.5) },
    uTime: { value: 0 },
    uPhoto: { value: photo },
    uAtlas: { value: makeAtlas() },
    uGlyphs: { value: GLYPHS.length },
    uRamp: { value: RAMP.length },
    uFace: { value: new Vector2(0, 0) },
    uFaceSize: { value: 800 },
    uMouse: { value: new Vector2(-9999, -9999) },
    uPointer: { value: 0 },
    uVel: { value: 0 },
    uRadius: { value: 140 },
    uReveal: { value: 0 },
    uDissolve: { value: 0 },
    uScroll: { value: 0 },
    uTone: { value: new Vector3(TONE.lo, TONE.hi, TONE.gamma) },
  };

  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const material = new ShaderMaterial({ uniforms, vertexShader, fragmentShader, depthTest: false, depthWrite: false });
  const mesh = new Mesh(new PlaneGeometry(2, 2), material);
  scene.add(mesh);

  // Se o shader não compilar (GPU/driver), aborta e mantém o fallback estático.
  let shaderFailed = false;
  renderer.debug.onShaderError = () => {
    shaderFailed = true;
  };
  renderer.compile(scene, camera);
  renderer.render(scene, camera);
  if (shaderFailed) {
    material.dispose();
    renderer.dispose();
    renderer.domElement.remove();
    throw new Error('hero shader failed to compile');
  }

  // Layout responsivo: desktop com o rosto à direita; mobile no topo, centralizado.
  const layout = () => {
    const w = mount.clientWidth || hero.clientWidth;
    const h = mount.clientHeight || hero.clientHeight;
    renderer.setSize(w, h, false);
    uniforms.uRes.value.set(w, h);
    const mobile = w < 768;
    // Célula pequena para o rosto ser legível, com teto de células (desempenho, sobretudo no mobile).
    const fit = (cw: number, maxCells: number) => {
      const k = Math.max(1, Math.sqrt((w * h) / (cw * cw * 1.83) / maxCells));
      uniforms.uCell.value.set(cw * k, cw * 1.83 * k);
    };
    if (mobile) {
      const s = Math.min(w * 1.5, 620);
      fit(4.2, 12000);
      uniforms.uFace.value.set(w * 0.5, 64 + s * 0.4);
      uniforms.uFaceSize.value = s;
      uniforms.uRadius.value = 96;
    } else {
      const s = Math.min(h * 1.12, w * 0.8);
      fit(5.2, 40000);
      uniforms.uFace.value.set(w * 0.69, h * 0.53);
      uniforms.uFaceSize.value = s;
      uniforms.uRadius.value = 140;
    }
  };
  layout();
  const ro = new ResizeObserver(layout);
  ro.observe(mount);

  // Cursor: uMouse com lerp 0.12, velocidade com decay 0.92, mola (stiffness 180, damping 22) no uPointer.
  const target = new Vector2(-9999, -9999);
  let pointerTarget = 0;
  let pointerVel = 0;
  let lastMove = 0;
  const onMove = (e: PointerEvent) => {
    const r = hero.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (target.x < -999) uniforms.uMouse.value.set(x, y);
    const dx = x - target.x;
    const dy = y - target.y;
    target.set(x, y);
    uniforms.uVel.value = Math.min(1, uniforms.uVel.value + Math.hypot(dx, dy) / 60);
    pointerTarget = 1;
    lastMove = performance.now();
  };
  const onLeave = () => {
    pointerTarget = 0;
  };
  hero.addEventListener('pointermove', onMove, { passive: true });
  hero.addEventListener('pointerleave', onLeave);

  // Loader: uReveal 0 → 1 em 950ms (power3.out), depois dispara a entrada do hero.
  const revealStart = performance.now();
  let revealed = false;

  let raf = 0;
  let running = false;
  let last = performance.now();
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    uniforms.uTime.value += dt;
    uniforms.uScroll.value += (window.scrollY / window.innerHeight - uniforms.uScroll.value) * 0.08;

    const rt = Math.min(1, (now - revealStart) / 950);
    uniforms.uReveal.value = 1 - Math.pow(1 - rt, 3);
    if (rt >= 1 && !revealed) {
      revealed = true;
      hero.dispatchEvent(new CustomEvent('hero:revealed'));
    }

    uniforms.uMouse.value.lerp(target, 0.12);
    uniforms.uVel.value *= 0.92;
    if (now - lastMove > 900) pointerTarget = 0;
    // mola amortecida (≈650ms de retorno)
    const force = 180 * (pointerTarget - uniforms.uPointer.value) - 22 * pointerVel;
    pointerVel += force * dt;
    uniforms.uPointer.value = Math.max(0, Math.min(1.2, uniforms.uPointer.value + pointerVel * dt));

    renderer.render(scene, camera);
  };
  const start = () => {
    // Não anima atrás da camada de leitura.
    if (running || document.body.classList.contains('is-locked')) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  const stop = () => {
    running = false;
    cancelAnimationFrame(raf);
  };

  // Só anima com o hero visível e a aba ativa.
  let visible = true;
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !document.hidden) start();
    else stop();
  });
  io.observe(hero);
  const onVis = () => (document.hidden || !visible ? stop() : start());
  document.addEventListener('visibilitychange', onVis);
  // Pausa com o leitor aberto; retoma ao fechar.
  const onReaderOpen = () => stop();
  const onReaderClosed = () => (document.hidden || !visible ? undefined : start());
  document.addEventListener('reader:open', onReaderOpen);
  document.addEventListener('reader:closed', onReaderClosed);
  // reduced-motion ligado ao vivo: desmonta o WebGL e volta ao retrato estático.
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const onMotionChange = () => motionQuery.matches && api.destroy();
  motionQuery.addEventListener('change', onMotionChange);

  start();
  hero.classList.add('is-live');

  const api: HeroAscii = {
    setDissolve: (v) => {
      uniforms.uDissolve.value = Math.max(0, Math.min(1, v));
    },
    destroy: () => {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      document.removeEventListener('reader:open', onReaderOpen);
      document.removeEventListener('reader:closed', onReaderClosed);
      motionQuery.removeEventListener('change', onMotionChange);
      (hero as HTMLElement & { heroAscii?: HeroAscii }).heroAscii = undefined;
      hero.removeEventListener('pointermove', onMove);
      hero.removeEventListener('pointerleave', onLeave);
      material.dispose();
      mesh.geometry.dispose();
      photo.dispose();
      uniforms.uAtlas.value.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      hero.classList.remove('is-live');
    },
  };
  (hero as HTMLElement & { heroAscii?: HeroAscii }).heroAscii = api;
  hero.dispatchEvent(new CustomEvent('hero:ready', { detail: api }));
  return api;
}
