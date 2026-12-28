import { gsap } from 'gsap';
import { WORLDS, pad } from './data.js';
import { Specks } from './specks.js';

const TAU = Math.PI * 2;
const N = WORLDS.length;
const STEP = TAU / N;
const mod = (n, m) => ((n % m) + m) % m;
const rand = gsap.utils.random;

// Composition slots for floating ingredients (fractions of the hero box).
// l: 'f' = in front of the plates, 'b' = behind (blurred, smaller parallax).
const SLOTS = [
  { x: .07, y: .17, s: 130, l: 'f' }, { x: .93, y: .19, s: 118, l: 'f' },
  { x: .29, y: .27, s: 70, l: 'b' }, { x: .71, y: .25, s: 82, l: 'b' },
  { x: .23, y: .52, s: 92, l: 'f' }, { x: .79, y: .50, s: 104, l: 'f' },
  { x: .63, y: .84, s: 74, l: 'f' }, { x: .40, y: .88, s: 60, l: 'f' },
  { x: .15, y: .37, s: 58, l: 'b' }, { x: .87, y: .38, s: 64, l: 'b' },
  { x: .52, y: .16, s: 54, l: 'b' }, { x: .97, y: .68, s: 92, l: 'f' },
  { x: .44, y: .44, s: 46, l: 'f' }, { x: .58, y: .40, s: 50, l: 'b' },
];

export function initHero({ reduced }) {
  const root = document.documentElement;
  const hero = document.getElementById('hero');
  const stage = document.getElementById('stage');
  const platesEl = document.getElementById('plates');
  const wordEl = document.getElementById('heroWord');
  const titleEl = document.getElementById('heroTitle');
  const bodyEl = document.getElementById('heroBody');
  const metaEl = document.getElementById('heroMeta');
  const idxEl = null;
  const ingEl = document.getElementById('heroIng');
  const arEl = document.getElementById('heroAr');
  const nowEl = document.getElementById('pagerNow');
  const dotsEl = document.getElementById('dots');
  const ribbon = document.getElementById('ribbon');
  const floatFront = document.getElementById('floatFront');
  const floatBack = document.getElementById('floatBack');

  const state = { rot: 0, current: 0, busy: false };
  let drag = null;
  let heroVisible = true;
  const specks = new Specks(document.getElementById('specks'), WORLDS[0].specks, reduced);

  /* ---------- plates on the tilted oval ---------- */
  const plates = WORLDS.map((w, i) => {
    const el = document.createElement('div');
    el.className = 'plate';
    el.innerHTML = `<img src="${w.dish}" alt="${w.name}" draggable="false">`;
    platesEl.appendChild(el);
    return el;
  });

  const trayEl = document.getElementById('tray');
  const TRAY = { ratio: 2200 / 582, scale: 1.2, cy: 0.5, dy: -0.06 };
  const geo = { tw: 0 };

  let box = { w: 0, h: 0 };
  const measure = () => { box = { w: stage.clientWidth, h: stage.clientHeight }; };
  measure();

  function layout() {
    const { w, h } = box;
    const cx = w / 2;
    const cy = h * 0.7;           // centre of the oval track
    // orbit and tray follow the plate size (like the video: tray ≈ 2.8× the front dish)
    const pw0 = plates[0].offsetWidth || 400;
    const rx = Math.min(pw0 * 0.92, w * 0.4);
    const ry = rx * 0.24;
    // brass tray: plates orbit its inner floor (image ratio ≈ 3.78:1)
    const tw = rx * 2 * TRAY.scale;
    if (tw !== geo.tw) {
      gsap.set(trayEl, { width: tw, x: cx - tw / 2, y: cy - (tw / TRAY.ratio) * TRAY.cy + h * TRAY.dy });
      geo.tw = tw;
    }
    plates.forEach((el, i) => {
      const a = (i - state.rot) * STEP;
      const d = (Math.cos(a) + 1) / 2;            // 1 = front, 0 = back
      const scale = 0.38 + 0.62 * Math.pow(d, 1.3);
      const pw = el.offsetWidth || 400;
      const x = cx + rx * Math.sin(a) - pw / 2;
      const y = cy + ry * Math.cos(a) - pw * 0.62 - (1 - d) * h * 0.07;
      gsap.set(el, {
        x, y, scale,
        zIndex: Math.round(d * 100),
        opacity: gsap.utils.clamp(0, 1, (d - 0.04) / 0.28),
        filter: `brightness(${(0.42 + 0.58 * d).toFixed(3)})`,
      });
    });
  }
  gsap.ticker.add(layout);

  /* ---------- word / copy rendering ---------- */
  const renderWord = (word) => {
    wordEl.setAttribute('aria-label', word);
    wordEl.innerHTML = [...word].map((c) => `<span class="clip"><span class="ch">${c}</span></span>`).join('');
    return wordEl.querySelectorAll('.ch');
  };
  const lines = (html) => html.split('<br>').map((l) => `<span class="line"><span>${l}</span></span>`).join('');
  const renderCopy = (w, i) => {
    if (idxEl) idxEl.textContent = pad(i + 1);
    titleEl.innerHTML = lines(w.title);
    bodyEl.innerHTML = `<span class="line"><span>${w.body}</span></span>`;
    metaEl.innerHTML = `<span class="line"><span>${w.meta}</span></span>`;
    ingEl.innerHTML = w.list.map(([n, img]) => `<li>${n}<img src="/img/ing/${img}.webp" alt=""></li>`).join('');
    arEl.textContent = w.ar;
    if (nowEl) nowEl.textContent = pad(i + 1);
    [...dotsEl.children].forEach((b, k) => b.setAttribute('aria-selected', String(k === i)));
    plates.forEach((p, k) => p.querySelector('img').setAttribute('aria-hidden', String(k !== i)));
  };

  dotsEl.innerHTML = WORLDS.map((w, i) => `<button role="tab" aria-label="${w.word}" aria-selected="${i === 0}"><img src="${w.dish}" alt=""></button>`).join('');

  /* ---------- floating ingredients ---------- */
  let pieces = [];
  const parallax = { x: 0, y: 0 };

  function spawnPieces(world, fromOutside = true) {
    const scaleK = Math.min(window.innerHeight / 900, window.innerWidth / 1440) * (window.innerWidth < 860 ? 1.3 : 1);
    const hw = hero.clientWidth, hh = hero.clientHeight;
    const list = SLOTS.map((slot, k) => {
      const outer = document.createElement('div');
      outer.className = 'piece';
      const size = slot.s * scaleK * rand(0.85, 1.15);
      outer.style.width = `${size}px`;
      outer.style.left = `${slot.x * hw - size / 2}px`;
      outer.style.top = `${slot.y * hh - size / 2}px`;
      const mid = document.createElement('div');
      const img = document.createElement('img');
      img.src = world.pieces[k % world.pieces.length];
      img.alt = '';
      mid.appendChild(img);
      outer.appendChild(mid);
      (slot.l === 'f' ? floatFront : floatBack).appendChild(outer);
      const dx = slot.x - 0.5, dy = slot.y - 0.6;
      const len = Math.hypot(dx, dy) || 1;
      const p = { outer, mid, img, slot, dir: [dx / len, dy / len], depth: slot.l === 'f' ? 1 : 0.4 };
      gsap.set(img, { rotation: rand(-40, 40) });
      if (!reduced) {
        p.float = gsap.to(img, { y: rand(-22, 22), rotation: `+=${rand(-25, 25)}`, duration: rand(2.8, 5.4), ease: 'sine.inOut', yoyo: true, repeat: -1 });
      }
      if (fromOutside) {
        gsap.from(mid, {
          x: p.dir[0] * hw * 0.7, y: p.dir[1] * hh * 0.8, rotation: rand(-180, 180), scale: 0.3, opacity: 0,
          duration: reduced ? 0.01 : rand(1.0, 1.4), ease: 'expo.out', delay: reduced ? 0 : 0.25 + k * 0.025,
        });
      }
      return p;
    });
    pieces = list;
  }

  function scatterPieces() {
    const hw = hero.clientWidth, hh = hero.clientHeight;
    const old = pieces;
    pieces = [];
    old.forEach((p) => {
      p.float?.kill();
      gsap.to(p.mid, {
        x: p.dir[0] * hw * rand(0.7, 1.1), y: p.dir[1] * hh * rand(0.8, 1.2), rotation: rand(-220, 220), scale: 0.6, opacity: 0,
        duration: reduced ? 0.01 : rand(0.55, 0.8), ease: 'power3.in', onComplete: () => p.outer.remove(),
      });
    });
  }

  // mouse parallax for pieces, word and moon
  if (!reduced) {
    hero.addEventListener('pointermove', (e) => {
      parallax.x = (e.clientX / window.innerWidth - 0.5) * 2;
      parallax.y = (e.clientY / window.innerHeight - 0.5) * 2;
      specks.parallax(parallax.x, parallax.y);
    });
    gsap.ticker.add(() => {
      pieces.forEach((p) => {
        const tx = -parallax.x * 34 * p.depth, ty = -parallax.y * 24 * p.depth;
        p._x = (p._x || 0) + (tx - (p._x || 0)) * 0.06;
        p._y = (p._y || 0) + (ty - (p._y || 0)) * 0.06;
        p.outer.style.transform = `translate3d(${p._x}px, ${p._y}px, 0)`;
      });
    });
    const wordX = gsap.quickTo(wordEl, 'x', { duration: 1.2, ease: 'power3' });
    const moonX = gsap.quickTo('.hero__moon', 'x', { duration: 1.4, ease: 'power3' });
    hero.addEventListener('pointermove', () => { wordX(parallax.x * -14); moonX(parallax.x * 10); });
  }

  /* ---------- ribbon sweep ---------- */
  const ribbonLen = ribbon.getTotalLength();
  gsap.set(ribbon, { strokeDasharray: ribbonLen, strokeDashoffset: ribbonLen });
  const sweep = (color) => gsap.timeline()
    .set(ribbon, { stroke: color, strokeDashoffset: ribbonLen })
    .to(ribbon, { strokeDashoffset: 0, duration: 0.55, ease: 'power2.in' })
    .to(ribbon, { strokeDashoffset: -ribbonLen, duration: 0.6, ease: 'power2.out' });

  /* ---------- the serving moment: each dish gets its own utensil and gesture ----------
     ax/ay  = the point on the prop image that meets the dish (food centre, drop tip, spout)
     tx/ty  = where on the plate image that point lands
     w      = prop width as a fraction of the plate width; ratio = image h / w            */
  const PROPS = {
    pistachio: { kind: 'lift', src: '/img/hero/kunafa-server.webp', ratio: 717 / 720, w: 0.64, ax: 0.31, ay: 0.6, tx: 0.5, ty: 0.44, rise: 0.3, tilt: -6,
      bits: ['crumbs-1', 'crumbs-2', 'crumbs-3', 'pistachio-2'] },
    rose: { kind: 'scoop', src: '/img/hero/rose-spoon.webp', ratio: 609 / 720, w: 0.64, ax: 0.226, ay: 0.82, tx: 0.5, ty: 0.36,
      bits: ['petal-fresh-1', 'petal-fresh-2', 'petal-fresh-3', 'petal-dried-1', 'petal-dried-3'] },
    saffron: { kind: 'lift', src: '/img/hero/basbousa-server.webp', ratio: 441 / 720, w: 0.66, ax: 0.31, ay: 0.64, tx: 0.47, ty: 0.42, rise: 0.32, tilt: 5,
      bits: ['thread-1', 'thread-2', 'thread-3', 'coconut-1', 'coconut-2'] },
    honey: { kind: 'drip', src: '/img/hero/honey-dipper.webp', ratio: 720 / 618, w: 0.44, ax: 0.19, ay: 0.99, tx: 0.5, ty: 0.42, hover: 0.3,
      bits: ['honey-drop-1', 'honey-drop-2', 'honey-drop-3', 'honey-drop-4'] },
    date: { kind: 'lift', src: '/img/hero/date-fork.webp', ratio: 720 / 702, w: 0.52, ax: 0.18, ay: 0.73, tx: 0.42, ty: 0.42, rise: 0.34, tilt: -8,
      bits: ['chocolate-1', 'chocolate-2', 'almond-1'] },
    midnight: { kind: 'pour', src: '/img/hero/dallah.webp', ratio: 620 / 640, w: 0.5, ax: 0.004, ay: 0.734, tx: 0.36, ty: 0.38, fall: 0.5 },
  };
  // real coffee stream (photographed), top/bottom centre as fractions of its width
  const STREAM = { ratio: 900 / 94, top: 0.78, bottom: 0.1 };
  Object.values(PROPS).forEach((p) => { new Image().src = p.src; });

  const serveEl = document.getElementById('serve');
  const prop = document.getElementById('serveProp');
  const streamEl = document.getElementById('serveStream');
  const bitsEl = document.getElementById('serveBits');
  let liftCall, serveTl;

  // only ever one pending serve; a newer request always replaces the older one
  function scheduleServe(delay) {
    liftCall?.kill();
    liftCall = gsap.delayedCall(delay, lift);
  }

  // the carousel is at rest on the current plate (no drag, no spin, plate in front)
  const settled = () => !drag && !gsap.isTweening(state) && Math.abs(state.rot - Math.round(state.rot)) < 0.002 && mod(Math.round(state.rot), N) === state.current;

  function stopPour() {
    liftCall?.kill();
    liftCall = null;
    serveTl?.kill();
    serveTl = null;
    gsap.killTweensOf([prop, streamEl]);
    gsap.to([prop, streamEl], { opacity: 0, duration: 0.2, overwrite: true });
    // fade each falling bit on its own, so clearing them can never wipe the next serve's bits
    [...bitsEl.children].forEach((img) => {
      gsap.killTweensOf(img);
      gsap.to(img, { opacity: 0, duration: 0.2, onComplete: () => img.remove() });
    });
  }

  // real ingredient photos tumbling from (x, y) down onto the dish at floorY
  function dropBits(key, names, x, y, floorY, size, { n = 6, spread = 0.5, delay = 0, petals = false } = {}) {
    const tl = gsap.timeline();
    for (let k = 0; k < n; k++) {
      const img = document.createElement('img');
      img.src = `/img/ing/${key}/${names[k % names.length]}.webp`;
      img.alt = '';
      bitsEl.appendChild(img);
      const s = size * rand(0.55, 1);
      const dx = rand(-1, 1) * size * spread * 4;
      gsap.set(img, { width: s, x: x - s / 2 + rand(-0.3, 0.3) * size, y: y - s / 2, opacity: 0, rotation: rand(-90, 90) });
      const t = delay + k * (petals ? 0.22 : 0.12);
      const dur = petals ? rand(1.6, 2.2) : rand(0.55, 0.8);
      tl.to(img, { opacity: 1, duration: 0.15 }, t)
        .to(img, { y: floorY - s / 2 + rand(-0.12, 0.12) * size * 3, duration: dur, ease: petals ? 'sine.in' : 'power2.in' }, t)
        .to(img, { x: `+=${dx}`, rotation: `+=${rand(-200, 200)}`, duration: dur, ease: petals ? 'sine.inOut' : 'none' }, t)
        .to(img, { opacity: 0, scale: 0.6, duration: 0.35, onComplete: () => img.remove() }, t + dur + (petals ? 0.4 : 0.05));
    }
    return tl;
  }

  function lift() {
    if (reduced) return;
    // still spinning, being dragged, or off screen: try again shortly instead of serving on a moving plate
    if (!settled() || !heroVisible || document.hidden) { scheduleServe(0.35); return; }
    stopPour();
    gsap.killTweensOf([prop, streamEl]);
    gsap.set(streamEl, { opacity: 0, clipPath: 'inset(0% 0% 100% 0%)', scaleX: 1 });
    const w = WORLDS[state.current];
    const p = PROPS[w.key];
    const sr = stage.getBoundingClientRect();
    const r = plates[state.current].getBoundingClientRect();
    const P = { x: r.left - sr.left + r.width * p.tx, y: r.top - sr.top + r.height * p.ty };
    const pw = r.width * p.w;
    const ph = pw * p.ratio;
    const bit = r.width * 0.07;

    prop.src = p.src;
    gsap.set(prop, {
      width: pw, left: 0, top: 0, x: 0, y: 0, rotation: 0, scale: 1, opacity: 0,
      transformOrigin: `${p.ax * 100}% ${p.ay * 100}%`,
    });
    const at = (dx, dy) => ({ left: P.x - p.ax * pw + dx, top: P.y - p.ay * ph + dy });
    const tl = serveTl = gsap.timeline({ onComplete: () => { serveTl = null; scheduleServe(4.5); } });

    if (p.kind === 'lift') {
      // the utensil slides in under the piece, raises it, lets the toppings fall, sets it back
      const up = -r.height * p.rise;
      gsap.set(prop, at(r.width * 0.06, r.height * 0.02));
      tl.to(prop, { opacity: 1, duration: 0.3 })
        .to(prop, { left: at(0, 0).left, duration: 0.35, ease: 'power2.out' }, 0)
        .to(prop, { y: up, rotation: p.tilt, duration: 1.1, ease: 'power3.out' }, 0.3)
        .add(dropBits(w.key, p.bits, P.x, P.y + up * 0.85, P.y + r.height * 0.02, bit, { n: 7 }), 0.75)
        .to(prop, { y: up * 0.92, rotation: p.tilt * -0.3, duration: 0.55, ease: 'sine.inOut' }, 1.3)
        .to(prop, { y: 0, rotation: 0, duration: 0.6, ease: 'power3.inOut' }, 1.85)
        .to(prop, { opacity: 0, x: r.width * 0.08, duration: 0.3, ease: 'power2.in' }, 2.4);
    } else if (p.kind === 'scoop') {
      // the spoon dips in from the right, comes up with a spoonful, petals drift down
      gsap.set(prop, at(r.width * 0.32, -r.height * 0.32));
      const base = at(0, 0);
      tl.to(prop, { opacity: 1, duration: 0.3 })
        .to(prop, { left: base.left, top: base.top + r.height * 0.03, rotation: 10, duration: 0.8, ease: 'power3.inOut' }, 0)
        .to(prop, { y: -r.height * 0.3, x: r.width * 0.06, rotation: -6, duration: 1.1, ease: 'power3.out' }, 0.85)
        .add(dropBits(w.key, p.bits, P.x, P.y - r.height * 0.75, P.y + r.height * 0.04, bit * 1.25, { n: 6, spread: 0.9, petals: true }), 0.6)
        .to(prop, { y: -r.height * 0.27, rotation: -2, duration: 0.5, ease: 'sine.inOut' }, 1.95)
        .to(prop, { x: r.width * 0.35, y: -r.height * 0.55, rotation: -18, opacity: 0, duration: 0.6, ease: 'power3.in' }, 2.45);
    } else if (p.kind === 'drip') {
      // the dipper hovers and turns; real honey drops fall one by one and settle into the baklava
      const hover = -r.height * p.hover;
      gsap.set(prop, at(r.width * 0.3, hover - r.height * 0.3));
      tl.to(prop, { opacity: 1, duration: 0.3 })
        .to(prop, { left: at(0, 0).left, top: at(0, hover).top, rotation: -4, duration: 0.9, ease: 'power3.out' }, 0)
        .to(prop, { rotation: 4, duration: 0.8, ease: 'sine.inOut', repeat: 1, yoyo: true }, 0.9);
      for (let k = 0; k < 3; k++) {
        const img = document.createElement('img');
        img.src = `/img/ing/honey/${p.bits[k]}.webp`;
        img.alt = '';
        bitsEl.appendChild(img);
        const s = bit * rand(0.8, 1.05);
        gsap.set(img, { width: s, x: P.x - s / 2, y: P.y + hover - s * 0.3, opacity: 0, scale: 0.3, transformOrigin: '50% 100%' });
        const t = 1.0 + k * 0.4;
        tl.to(img, { opacity: 1, scale: 1, scaleY: 1.25, duration: 0.25, ease: 'power2.out' }, t)
          .to(img, { y: P.y - s * 0.8 + rand(-4, 4), scaleY: 1.1, duration: 0.42, ease: 'power2.in' }, t + 0.25)
          .to(img, { scaleY: 0.45, scaleX: 1.5, duration: 0.14, ease: 'power2.out' }, t + 0.67)
          .to(img, { opacity: 0, scaleX: 1.9, scaleY: 0.2, duration: 0.6, ease: 'power1.out', onComplete: () => img.remove() }, t + 0.81);
      }
      tl.to(prop, { left: `+=${r.width * 0.3}`, top: `-=${r.height * 0.35}`, opacity: 0, rotation: -14, duration: 0.6, ease: 'power3.in' }, 2.55);
    } else if (p.kind === 'pour') {
      // the dallah tilts in; a photographed stream of qahwa runs into the finjan
      const len = r.height * p.fall;
      const sw = len / STREAM.ratio;
      const S = { x: P.x + (STREAM.top - STREAM.bottom) * sw, y: P.y - len };
      gsap.set(prop, { left: S.x - p.ax * pw, top: S.y - p.ay * ph, x: pw * 0.6, y: -ph * 0.8, rotation: -26 });
      gsap.set(streamEl, { width: sw, height: len, left: S.x - STREAM.top * sw, top: S.y - len * 0.01, opacity: 1, clipPath: 'inset(0% 0% 100% 0%)' });
      tl.to(prop, { opacity: 1, x: 0, y: 0, rotation: -4, duration: 0.95, ease: 'power3.out' })
        .to(prop, { rotation: 3, duration: 0.4, ease: 'sine.inOut' })
        .to(streamEl, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.45, ease: 'power1.in' }, '-=0.1')
        .call(() => specks.drizzle(P.x + sr.left - hero.getBoundingClientRect().left, P.y + sr.top - hero.getBoundingClientRect().top, 6))
        .to(streamEl, { scaleX: 1.12, duration: 0.4, yoyo: true, repeat: 1, ease: 'sine.inOut', transformOrigin: '50% 0%' }, '<')
        .to(prop, { rotation: 6, duration: 0.8, ease: 'sine.inOut' }, '<')
        .to(prop, { rotation: -16, duration: 0.45, ease: 'power2.inOut' })
        .to(streamEl, { clipPath: 'inset(100% 0% 0% 0%)', duration: 0.45, ease: 'power2.in' }, '<')
        .to(prop, { opacity: 0, x: pw * 0.55, y: -ph * 0.7, rotation: -30, duration: 0.8, ease: 'power3.in' }, '<0.15');
    }
  }

  /* ---------- world change ---------- */
  function applyTheme(w, duration) {
    gsap.to(root, { '--bg1': w.bg[0], '--bg2': w.bg[1], '--accent': w.accent, duration, ease: 'power2.inOut' });
  }

  let worldTl;
  function setWorld(i, { instant = false } = {}) {
    i = mod(i, N);
    if (i === state.current && !instant) return;
    const w = WORLDS[i];
    state.current = i;
    stopPour();
    if (instant) {
      applyTheme(w, 0);
      renderCopy(w, i);
      renderWord(w.word);
      specks.setColors(w.specks);
      return;
    }
    const oldChars = wordEl.querySelectorAll('.ch');
    const oldLines = hero.querySelectorAll('.hero__copy .line > span');
    worldTl?.kill();
    const tl = worldTl = gsap.timeline({ onComplete: () => scheduleServe(0.6) });
    tl.add(sweep(w.accent), 0)
      .to(oldChars, { yPercent: -110, filter: 'blur(6px)', duration: 0.45, stagger: 0.03, ease: 'power3.in' }, 0)
      .to(oldLines, { yPercent: -110, duration: 0.4, stagger: 0.04, ease: 'power3.in' }, 0)
      .to('.hero__ing li', { x: 30, opacity: 0, duration: 0.3, stagger: 0.03 }, 0)
      .to(arEl, { opacity: 0, y: -20, duration: 0.3 }, 0)
      .call(() => { scatterPieces(); specks.burst(w.specks); }, null, 0)
      .call(() => applyTheme(w, 1.1), null, 0.1)
      .call(() => {
        renderCopy(w, i);
        const chars = renderWord(w.word);
        gsap.from(chars, { yPercent: 110, filter: 'blur(6px)', duration: 0.7, stagger: 0.04, ease: 'expo.out' });
        gsap.from(hero.querySelectorAll('.hero__copy .line > span'), { yPercent: 110, duration: 0.8, stagger: 0.06, ease: 'expo.out' });
        gsap.from('.hero__ing li', { x: 30, opacity: 0, duration: 0.6, stagger: 0.06, ease: 'power3.out' });
        gsap.fromTo(arEl, { opacity: 0, y: 20 }, { opacity: 0.9, y: 0, duration: 0.6 });
        spawnPieces(w);
      }, null, 0.5);
  }

  function goTo(i) {
    const target = mod(i, N);
    let diff = target - mod(Math.round(state.rot), N);
    if (diff > N / 2) diff -= N;
    if (diff < -N / 2) diff += N;
    const to = Math.round(state.rot) + diff;
    gsap.to(state, { rot: to, duration: 1.3, ease: 'power3.inOut', overwrite: true });
    setWorld(target);
  }
  const next = () => goTo(state.current + 1);
  const prev = () => goTo(state.current - 1);

  /* ---------- drag with momentum + snapping ---------- */
  let lastUser = 0;
  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    gsap.killTweensOf(state);
    stopPour();
    drag = { x: e.clientX, rot: state.rot, t: performance.now(), v: 0, lx: e.clientX };
    stage.classList.add('is-dragging');
    stage.setPointerCapture(e.pointerId);
    lastUser = performance.now();
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const now = performance.now();
    const unit = box.w * 0.32;
    state.rot = drag.rot - (e.clientX - drag.x) / unit;
    const dt = Math.max(1, now - drag.t);
    drag.v = drag.v * 0.6 + ((-(e.clientX - drag.lx) / unit) / (dt / 1000)) * 0.4;
    drag.t = now; drag.lx = e.clientX;
  });
  const release = () => {
    if (!drag) return;
    stage.classList.remove('is-dragging');
    const target = Math.round(state.rot + gsap.utils.clamp(-1.5, 1.5, drag.v * 0.1));
    drag = null;
    gsap.to(state, { rot: target, duration: 1.1, ease: 'power3.out' });
    if (mod(target, N) === state.current) scheduleServe(1.2);
    else setWorld(target);
    lastUser = performance.now();
  };
  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', release);

  document.getElementById('next').addEventListener('click', () => { lastUser = performance.now(); next(); });
  document.getElementById('prev').addEventListener('click', () => { lastUser = performance.now(); prev(); });
  dotsEl.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    lastUser = performance.now();
    goTo([...dotsEl.children].indexOf(b));
  });

  new IntersectionObserver(([en]) => { heroVisible = en.isIntersecting; specks.running = heroVisible; }, { threshold: 0.35 }).observe(hero);
  window.addEventListener('keydown', (e) => {
    if (!heroVisible) return;
    if (e.key === 'ArrowRight') { lastUser = performance.now(); next(); }
    if (e.key === 'ArrowLeft') { lastUser = performance.now(); prev(); }
  });

  // autoplay while the hero is visible and the visitor is not interacting
  if (!reduced) {
    setInterval(() => {
      if (heroVisible && !drag && performance.now() - lastUser > 9000 && !document.hidden) next();
    }, 6500);
  }

  window.addEventListener('resize', () => { measure(); specks.resize(); });

  /* ---------- first paint + intro ---------- */
  setWorld(0, { instant: true });

  function intro() {
    const tl = gsap.timeline();
    tl.from('.hero__moon', { scale: 0, duration: 1.4, ease: 'expo.out' }, 0)
      .from('.hero__pattern', { scale: 1.15, autoAlpha: 0, duration: 2, ease: 'expo.out' }, 0)
      .from(wordEl.querySelectorAll('.ch'), { yPercent: 110, duration: 1, stagger: 0.05, ease: 'expo.out' }, 0.1)
      .from(trayEl, { scale: 0.6, opacity: 0, duration: 1.3, ease: 'expo.out' }, 0.15)
      .from(plates, { yPercent: 60, opacity: 0, duration: 1.2, stagger: 0.06, ease: 'expo.out', clearProps: 'opacity' }, 0.25)
      .from(hero.querySelectorAll('.hero__copy .line > span'), { yPercent: 110, duration: 0.9, stagger: 0.06, ease: 'expo.out' }, 0.5)
      .from('.hero__copy .eyebrow, .hero__ing, .pager, .hero__drag, .hero__scroll, .hero__ar, .nav', { opacity: 0, y: 20, duration: 0.8, stagger: 0.04, ease: 'power3.out' }, 0.6)
      // the button has a CSS transform transition (hover) — animate it explicitly and hand transform back to CSS after
      .fromTo('.hero__copy .btn', { opacity: 0, y: 20, transition: 'none' }, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', clearProps: 'transform,transition' }, 0.64)
      .call(() => spawnPieces(WORLDS[0]), null, 0.35)
      .call(() => scheduleServe(1.2), null, 1);
    return tl;
  }

  return { intro, next, prev, goTo };
}
