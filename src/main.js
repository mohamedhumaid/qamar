import './style.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initHero } from './hero.js';
import { initSections } from './sections.js';
import { WORLDS } from './data.js';
import { bindBadges } from './cart.js';

gsap.registerPlugin(ScrollTrigger);
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- smooth scroll ---------- */
const lenis = new Lenis({ lerp: 0.09, smoothWheel: !reduced });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);
lenis.stop();

document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    const el = id === '#top' ? 0 : document.querySelector(id);
    if (el === null) return;
    e.preventDefault();
    lenis.scrollTo(el, { duration: 1.6 });
  });
});

const nav = document.querySelector('.nav');
lenis.on('scroll', ({ scroll }) => nav.classList.toggle('is-solid', scroll > 60));

/* ---------- build the page ---------- */
bindBadges();
document.body.classList.add('is-loading');
const hero = initHero({ reduced });
initSections({ reduced });

/* ---------- loader: moon rises, wordmark, honey sweep reveals the hero ---------- */
function preload() {
  const srcs = [...WORLDS.map((w) => w.dish), ...WORLDS[0].pieces];
  return Promise.all(srcs.map((s) => new Promise((res) => { const i = new Image(); i.onload = i.onerror = res; i.src = s; })))
    .then(() => document.fonts?.ready);
}

function runLoader() {
  const loader = document.getElementById('loader');
  const count = document.getElementById('loaderCount');
  const ribbon = document.getElementById('loaderRibbon');
  const L = ribbon.getTotalLength();
  gsap.set(ribbon, { strokeDasharray: L, strokeDashoffset: L });
  const progress = { v: 0 };
  const ready = preload();

  if (reduced) {
    return ready.then(() => {
      loader.remove();
      document.body.classList.remove('is-loading');
      document.documentElement.classList.remove('is-loading');
      lenis.start();
      hero.intro().progress(1);
    });
  }

  const tl = gsap.timeline();
  tl.from('.loader__moon', { scale: 0, rotation: -40, duration: 1.4, ease: 'expo.out' }, 0)
    .fromTo('.loader__shade', { attr: { cx: 100, cy: 100 } }, { attr: { cx: 150, cy: 80 }, duration: 1.6, ease: 'power3.inOut' }, 0.2)
    .from('.loader__word span', { yPercent: 110, duration: 0.9, stagger: 0.07, ease: 'expo.out' }, 0.5)
    .from('.loader__ar', { opacity: 0, y: 20, duration: 0.8 }, 1)
    .to(progress, { v: 100, duration: 2, ease: 'power1.inOut', onUpdate: () => { count.textContent = String(Math.round(progress.v)).padStart(2, '0'); } }, 0);
  // start states are set now (moon at scale 0, letters below, ribbon undrawn): safe to show the loader contents
  loader.classList.add('is-ready');

  return Promise.all([ready, tl.then()]).then(() => {
    const out = gsap.timeline({
      onComplete: () => {
        loader.remove();
        document.body.classList.remove('is-loading');
      document.documentElement.classList.remove('is-loading');
        lenis.start();
      },
    });
    out.to(ribbon, { strokeDashoffset: 0, duration: 0.6, ease: 'power2.in' })
      .to('.loader__moon, .loader__word, .loader__ar, .loader__count', { scale: 1.1, opacity: 0, duration: 0.4 }, '-=0.25')
      .to(loader, { clipPath: 'inset(0 0 100% 0)', duration: 0.9, ease: 'expo.inOut' }, '-=0.1')
      .add(hero.intro(), '-=0.55');
  });
}

gsap.set('#loader', { clipPath: 'inset(0 0 0% 0)' });
runLoader();
window.addEventListener('load', () => ScrollTrigger.refresh());

// back to top: shows once the footer's bottom line is in view
const toTop = document.getElementById('toTop');
if (toTop) {
  new IntersectionObserver(([e]) => toTop.classList.toggle('is-on', e.isIntersecting), { threshold: 0.5 }).observe(toTop.parentElement);
  toTop.addEventListener('click', () => lenis.scrollTo(0, { duration: 2.2 }));
}
