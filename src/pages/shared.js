import '../style.css';
import '../shop.css';
import { WORLDS } from '../data.js';
import { boxPrice, grouped, money, subtotal, DELIVERY_FEE, FREE_DELIVERY_FROM } from '../cart.js';

// a little top-down box: the six sweets in their compartments
export const miniBox = (items) => `<div class="mini-box" aria-hidden="true">${items
  .map((i) => `<span><img src="${WORLDS[i].dish}" alt="" loading="lazy"></span>`).join('')}</div>`;

export const contents = (items) => grouped(items)
  .map(({ i, n }) => `<li><i style="background:${WORLDS[i].accent}"></i>${n} × ${WORLDS[i].name}</li>`).join('');

export const lineTotal = (l) => boxPrice(l.items) * l.qty;

export function totals(lines, { pickup = false } = {}) {
  const sub = subtotal(lines);
  const free = sub >= FREE_DELIVERY_FROM;
  const fee = pickup || free || !lines.length ? 0 : DELIVERY_FEE;
  return { sub, fee, free, total: sub + fee };
}

export function summaryRows(t, { pickup = false } = {}) {
  const feeText = pickup ? 'Free · pickup' : t.fee ? money(t.fee) : 'Free';
  const nudge = !pickup && !t.free && t.sub > 0
    ? `<p class="sum__note">Add ${money(FREE_DELIVERY_FROM - t.sub)} more for free delivery</p>` : '';
  return `
    <div class="sum__row"><span>Subtotal</span><b>${money(t.sub)}</b></div>
    <div class="sum__row"><span>Delivery</span><b>${feeText}</b></div>
    ${nudge}
    <div class="sum__row sum__total"><span>Total</span><b>${money(t.total)}</b></div>`;
}
