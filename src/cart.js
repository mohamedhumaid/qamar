// QAMAR cart — boxes of six sweets, kept in localStorage so the cart and checkout pages share it.
import { WORLDS } from './data.js';

const KEY = 'qamar-cart-v1';
export const DELIVERY_FEE = 4;
export const FREE_DELIVERY_FROM = 60;

const read = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v.filter((l) => Array.isArray(l.items) && l.items.length) : [];
  } catch { return []; }
};
const write = (lines) => {
  localStorage.setItem(KEY, JSON.stringify(lines));
  window.dispatchEvent(new CustomEvent('cart:change', { detail: lines }));
};

export const getCart = read;
export const boxPrice = (items) => items.reduce((a, i) => a + WORLDS[i].price, 0);
export const count = (lines = read()) => lines.reduce((a, l) => a + l.qty, 0);
export const subtotal = (lines = read()) => lines.reduce((a, l) => a + boxPrice(l.items) * l.qty, 0);
export const money = (n) => `$${n.toFixed(2).replace(/\.00$/, '')}`;

// the same six sweets in any order are the same box
const sig = (items) => [...items].sort((a, b) => a - b).join('-');

export function addBox(items) {
  const lines = read();
  const s = sig(items);
  const hit = lines.find((l) => sig(l.items) === s);
  if (hit) hit.qty = Math.min(hit.qty + 1, 20);
  else lines.push({ id: `b${Date.now().toString(36)}`, items: [...items], qty: 1 });
  write(lines);
}
export function setQty(id, qty) {
  const lines = read();
  const l = lines.find((x) => x.id === id);
  if (!l) return;
  l.qty = Math.max(1, Math.min(20, qty));
  write(lines);
}
export function removeLine(id) { write(read().filter((l) => l.id !== id)); }
export function clearCart() { write([]); }

// group a box's sweets: [{ i, n }]
export const grouped = (items) => {
  const m = new Map();
  items.forEach((i) => m.set(i, (m.get(i) || 0) + 1));
  return [...m].map(([i, n]) => ({ i, n }));
};

// keep every cart badge on the page in step (also across tabs)
export function bindBadges() {
  const paint = () => document.querySelectorAll('[data-cart-count]').forEach((el) => {
    const n = count();
    el.textContent = n;
    el.closest('.nav__cart')?.classList.toggle('has-items', n > 0);
  });
  paint();
  window.addEventListener('cart:change', paint);
  window.addEventListener('storage', (e) => { if (e.key === KEY) paint(); });
}
