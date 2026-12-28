import { gsap } from 'gsap';
import { addBox } from './cart.js';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { WORLDS, pad } from './data.js';

const rand = gsap.utils.random;
const mobile = () => window.innerWidth < 860;

/* ---------- 02 · THE CRAFT: an exploded baklava ---------- */
function craft(reduced) {
  const layers = gsap.utils.toArray('.craft__layer');
  const sugar = document.getElementById('craftSugar');
  for (let i = 0; i < 40; i++) {
    const s = document.createElement('i');
    s.style.left = `${rand(0, 100)}%`;
    sugar.appendChild(s);
    if (!reduced) gsap.to(s, { y: '105vh', rotation: rand(-360, 360), duration: rand(4, 9), repeat: -1, delay: rand(-9, 0), ease: 'none' });
  }
  const gap = () => Math.min(window.innerHeight * 0.17, 150);
  const tl = gsap.timeline({
    scrollTrigger: { trigger: '.craft', start: 'top top', end: '+=160%', pin: '.craft__pin', scrub: 1 },
  });
  tl.from('.craft__copy > *', { y: 60, opacity: 0, stagger: 0.1, duration: 0.6 }, 0)
    .to('.craft__dish', { scale: 0.7, opacity: 0.22, rotation: -14, duration: 1 }, 0.3);
  layers.forEach((l, i) => {
    tl.fromTo(l, { opacity: 0, y: 0, scale: 0.5 }, { opacity: 1, y: () => (i - 1.5) * gap(), scale: 1, duration: 0.8, ease: 'power3.out' }, 0.45 + i * 0.14);
  });
  tl.to({}, { duration: 0.4 });
}

/* ---------- COLLECTION: intro + pinned stacking panels ---------- */
function collection() {
  gsap.from('#collTitle span', {
    rotationX: -70, yPercent: 60, opacity: 0, stagger: 0.12, transformOrigin: '50% 100%',
    scrollTrigger: { trigger: '.collection__intro', start: 'top 80%', end: 'center center', scrub: 1 },
  });

  const wrap = document.getElementById('panels');
  WORLDS.forEach((w, i) => {
    const p = document.createElement('article');
    p.className = 'panel';
    p.style.setProperty('--p1', w.bg[0]);
    p.style.setProperty('--p2', w.bg[1]);
    p.style.setProperty('--pa', w.accent);
    p.innerHTML = `
      <div class="panel__ghost">${w.word}</div>
      <img class="panel__dish" src="${w.dish}" alt="${w.name}" loading="lazy">
      <div class="panel__copy">
        <div class="panel__ar">${w.ar}</div>
        <h3 class="panel__name">${w.word}</h3>
        <p class="panel__tag">${w.title.replace('<br>', ' ')}</p>
        <p class="panel__body">${w.name} — ${w.body}</p>
        <div class="panel__btns"><a class="btn btn--line" href="#build">Add to box</a><a class="btn btn--line" href="#majlis">Taste it here</a></div>
      </div>
      `;
    wrap.appendChild(p);
  });
  const panels = gsap.utils.toArray('.panel');
  gsap.set(panels.slice(1), { yPercent: 100 });
  const tl = gsap.timeline({
    scrollTrigger: { trigger: '#collPin', start: 'top top', end: () => `+=${(panels.length - 1) * 100}%`, pin: true, scrub: 1 },
  });
  panels.forEach((p, i) => {
    const dish = p.querySelector('.panel__dish');
    const ghost = p.querySelector('.panel__ghost');
    gsap.set(ghost, { xPercent: 10 });
    if (i === 0) {
      tl.to(ghost, { xPercent: -10, duration: 1, ease: 'none' }, 0);
      return;
    }
    const at = i - 1;
    const prev = panels[i - 1];
    tl.to(p, { yPercent: 0, duration: 1, ease: 'power2.inOut' }, at)
      .to(prev.querySelector('.panel__dish'), { scale: 0.8, rotation: 20, opacity: 0.3, duration: 1, ease: 'power2.inOut' }, at)
      .to(prev.querySelector('.panel__copy'), { y: -80, opacity: 0, duration: 0.8 }, at)
      .from(dish, { rotation: -60, scale: 0.6, xPercent: -30, duration: 1, ease: 'power3.out' }, at)
      .from(p.querySelectorAll('.panel__copy > *'), { y: 70, opacity: 0, stagger: 0.06, duration: 0.6 }, at + 0.4)
      .to(ghost, { xPercent: -10, duration: 1.2, ease: 'none' }, at);
  });
}

/* ---------- 03 · BUILD YOUR BOX ---------- */
function build() {
  const picks = document.getElementById('picks');
  const grid = document.getElementById('boxGrid');
  const ribbon = document.getElementById('boxRibbon');
  const count = document.getElementById('boxCount');
  const total = document.getElementById('boxTotal');
  const slots = Array.from({ length: 6 }, () => {
    const s = document.createElement('div');
    s.className = 'slot';
    grid.appendChild(s);
    return s;
  });
  picks.innerHTML = WORLDS.map((w, i) => `<button class="pick" data-i="${i}" aria-label="Add ${w.name}"><img src="${w.dish}" alt="" loading="lazy"><span>${w.word}</span></button>`).join('');
  const box = [];
  const addBtn = document.getElementById('boxAdd');
  const hint = document.getElementById('boxHint');
  const update = () => {
    const full = box.length === 6;
    addBtn.disabled = !full;
    hint.textContent = full ? 'Your box is ready — tied with gold' : `Fill all six compartments to add the box · ${6 - box.length} left`;
    count.textContent = box.length;
    total.textContent = `$${box.reduce((a, i) => a + WORLDS[i].price, 0)}`;
    gsap.to(ribbon, { opacity: box.length === 6 ? 1 : 0, scale: box.length === 6 ? 1 : 1.2, duration: 0.8, ease: 'expo.out' });
  };
  picks.addEventListener('click', (e) => {
    const b = e.target.closest('.pick');
    if (!b) return;
    if (box.length >= 6) { gsap.fromTo('#box', { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, .3)' }); return; }
    const i = +b.dataset.i;
    const slot = slots[box.length];
    box.push(i);
    const img = document.createElement('img');
    img.src = WORLDS[i].dish; img.alt = WORLDS[i].name;
    slot.appendChild(img);
    const from = b.querySelector('img').getBoundingClientRect();
    const to = img.getBoundingClientRect();
    gsap.from(img, {
      x: from.left + from.width / 2 - (to.left + to.width / 2),
      y: from.top + from.height / 2 - (to.top + to.height / 2),
      scale: from.width / to.width, rotation: rand(-90, 90),
      duration: 0.9, ease: 'expo.out',
    });
    gsap.fromTo(slot, { boxShadow: 'inset 0 0 0 2px #e8c46a' }, { boxShadow: 'inset 0 6px 14px rgba(0,0,0,.6)', duration: 1.2 });
    update();
  });
  const empty = () => {
    box.length = 0;
    slots.forEach((s) => s.querySelectorAll('img').forEach((im) => gsap.to(im, { scale: 0, rotation: 90, opacity: 0, duration: 0.4, onComplete: () => im.remove() })));
    update();
  };
  document.getElementById('boxReset').addEventListener('click', empty);

  // the finished box shrinks and flies into the cart icon in the header
  addBtn.addEventListener('click', () => {
    if (box.length !== 6) return;
    addBox(box);
    const cartEl = document.querySelector('.nav__cart');
    const boxEl = document.getElementById('box');
    const a = boxEl.getBoundingClientRect();
    const b = cartEl.getBoundingClientRect();
    const ghost = boxEl.cloneNode(true);
    ghost.removeAttribute('id');
    ghost.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
    Object.assign(ghost.style, { position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`, margin: 0, zIndex: 300, pointerEvents: 'none', maxWidth: 'none' });
    document.body.appendChild(ghost);
    gsap.timeline({ onComplete: () => ghost.remove() })
      .to(ghost, { x: b.left + b.width / 2 - (a.left + a.width / 2), y: b.top + b.height / 2 - (a.top + a.height / 2), scale: 0.06, rotation: -12, duration: 0.9, ease: 'power3.in' })
      .to(ghost, { opacity: 0, duration: 0.15 }, '-=0.15');
    gsap.fromTo(cartEl, { scale: 1 }, { scale: 1.35, duration: 0.18, yoyo: true, repeat: 1, delay: 0.85, ease: 'power2.out' });
    empty();
    toast('Box added to your cart', '/cart.html', 'View cart');
  });
  gsap.from('.build__copy > *, .box, .build__add', {
    y: 60, opacity: 0, stagger: 0.08, duration: 1, ease: 'expo.out',
    scrollTrigger: { trigger: '.build', start: 'top 70%' },
  });
}

/* ---------- 04 · THE MAJLIS: push the camera through the room ---------- */
function majlis() {
  const tl = gsap.timeline({ scrollTrigger: { trigger: '.majlis', start: 'top top', end: '+=150%', pin: '.majlis__pin', scrub: 1 } });
  tl.fromTo('#majlisImg', { scale: 1.08 }, { scale: 1.7, duration: 1, ease: 'none' }, 0)
    .to('#majlisShade', { opacity: 1, duration: 0.5 }, 0.3)
    .from('#majlisCopy', { y: 60, opacity: 0, scale: 0.96, duration: 0.25 }, 0.5)
    .from('#majlisCopy > *', { y: 50, opacity: 0, stagger: 0.06, duration: 0.3 }, 0.5);
}

/* ---------- EVERY BITE: plates land on the brass tray ---------- */
function tray() {
  const plates = document.getElementById('trayPlates');
  const bits = document.getElementById('trayBurst');
  const spin = document.getElementById('traySpin');
  // plates sit on a ring inside the tray; positions are % of the tray, so they always line up with it
  // the tray ends turned by TURN degrees: plates then sit at 3, 9 and the four diagonals — mirror-symmetric
  // around the title — and every plate is counter-turned so it ends upright, all facing the same way
  const R = 31;
  const TURN = 30;
  const spots = WORLDS.map((_, i) => {
    const a = (i / WORLDS.length) * Math.PI * 2 - Math.PI / 2;
    return { x: 50 + Math.cos(a) * R, y: 50 + Math.sin(a) * R, rot: -TURN };
  });
  const els = WORLDS.map((w, i) => {
    const im = document.createElement('img');
    im.className = 'tray__plate';
    im.src = w.dish.replace('/dishes/', '/dishes/top/');
    im.alt = w.name; im.loading = 'lazy';
    im.style.left = `${spots[i].x}%`; im.style.top = `${spots[i].y}%`;
    plates.appendChild(im);
    return im;
  });
  // two of each world's ingredients settle on the brass in the gap after its plate
  const crumbs = WORLDS.map((w, i) => w.pieces.slice(0, 2).map((src, k) => {
    const b = document.createElement('img');
    b.src = src; b.alt = ''; b.loading = 'lazy';
    const a = ((i + 0.5) / WORLDS.length) * Math.PI * 2 - Math.PI / 2 + (k ? 0.07 : -0.05);
    const r = R + (k ? 3 : -3);
    b.style.left = `${50 + Math.cos(a) * r}%`; b.style.top = `${50 + Math.sin(a) * r}%`;
    bits.appendChild(b);
    return b;
  }));

  // centring lives in GSAP (xPercent/yPercent), so animating y/scale/rotation can never knock a plate off its spot
  gsap.set([...els, ...crumbs.flat()], { xPercent: -50, yPercent: -50 });
  gsap.set(els, { opacity: 0 });
  const lift = () => -document.querySelector('.tray__stage').offsetWidth * 0.05;
  const tl = gsap.timeline({ scrollTrigger: { trigger: '.tray', start: 'top top', end: '+=230%', pin: '.tray__pin', scrub: 1 } });
  // the tray slides onto the table with a slow turn
  tl.fromTo('.tray__table', { scale: 1.12 }, { scale: 1, duration: 3.4, ease: 'none' }, 0)
    .fromTo(spin, { scale: 0.78, rotation: -50, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 0.9, ease: 'power3.out' }, 0);
  // each plate is set down by hand: lifted, its shadow wide and soft, then it lands and the shadow tightens
  els.forEach((el, i) => {
    const at = 0.7 + i * 0.28;
    tl.fromTo(el,
      { opacity: 0, scale: 1.32, y: lift, rotation: spots[i].rot - 30, filter: 'drop-shadow(0 6cqw 5cqw rgba(0,0,0,.35))' },
      { opacity: 1, scale: 1, y: 0, rotation: spots[i].rot, filter: 'drop-shadow(0 1.2cqw 1.4cqw rgba(0,0,0,.55))', duration: 0.5, ease: 'power2.out' }, at);
    tl.fromTo(crumbs[i],
      { opacity: 0, scale: 0.4, rotation: 0 },
      { opacity: 0.95, scale: 1, rotation: () => rand(-120, 120), duration: 0.35, stagger: 0.05, ease: 'back.out(2)' }, at + 0.38);
  });
  // the title rises into the empty middle of the tray, then the whole tray turns a little more
  tl.fromTo('#trayTitle > *', { y: 30, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.12, duration: 0.5, ease: 'power3.out' }, 2.4)
    .to(spin, { rotation: TURN, duration: 1.4, ease: 'none' }, 2.3)
    .to({}, { duration: 0.3 });
}

/* ---------- FOOTER ---------- */
function footer(reduced) {
  const f = document.getElementById('footFloat');
  const picks = ['/img/ing/pistachio/pistachio-2.webp', '/img/ing/rose/petal-dried-3.webp', '/img/ing/midnight/star-anise-1.webp', '/img/ing/date/date-2.webp'];
  const spots = [[56, 9], [94, 30], [2, 44], [76, 3]];
  picks.forEach((src, i) => {
    const im = document.createElement('img');
    im.src = src; im.alt = ''; im.loading = 'lazy';
    im.style.left = `${spots[i][0]}%`; im.style.top = `${spots[i][1]}%`;
    f.appendChild(im);
    gsap.set(im, { rotation: rand(-60, 60), scale: rand(0.75, 1.1) });
    if (!reduced) gsap.to(im, { y: rand(-30, 30), rotation: `+=${rand(-40, 40)}`, duration: rand(3, 6), yoyo: true, repeat: -1, ease: 'sine.inOut' });
  });
  gsap.from('.footer__eyebrow, .footer__line, .footer__cta, .stamp', { y: 50, opacity: 0, stagger: 0.08, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.footer', start: 'top 70%' } });
  gsap.from('.footer__grid > *', { y: 30, opacity: 0, stagger: 0.07, duration: 0.9, ease: 'expo.out', scrollTrigger: { trigger: '.footer__grid', start: 'top 88%' } });
}

export function initSections({ reduced }) {
  craft(reduced);
  collection();
  build();
  majlis();
  tray();
  footer(reduced);
  ScrollTrigger.refresh();
}

function toast(text, href, label) {
  document.querySelector('.toast')?.remove();
  const t = document.createElement('div');
  t.className = 'toast';
  t.setAttribute('role', 'status');
  t.innerHTML = `<span>${text}</span><a href="${href}">${label}</a>`;
  document.body.appendChild(t);
  gsap.fromTo(t, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, delay: 0.7, ease: 'expo.out' });
  gsap.to(t, { y: 30, opacity: 0, duration: 0.4, delay: 4.5, onComplete: () => t.remove() });
}
