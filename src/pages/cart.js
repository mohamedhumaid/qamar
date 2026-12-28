import { miniBox, contents, lineTotal, totals, summaryRows } from './shared.js';
import { getCart, setQty, removeLine, bindBadges, money, count } from '../cart.js';

const view = document.getElementById('cartView');

function render() {
  const lines = getCart();
  if (!lines.length) {
    view.className = 'shop__empty';
    view.innerHTML = `
      <div class="empty__moon" aria-hidden="true"></div>
      <h2>Your cart is empty</h2>
      <p>Pick six sweets, fill the box and it will wait for you here.</p>
      <a class="btn btn--gold" href="/#build">Build a box</a>`;
    return;
  }
  const t = totals(lines);
  view.className = 'shop__grid';
  view.innerHTML = `
    <ul class="lines" aria-label="Boxes in your cart">
      ${lines.map((l, k) => `
        <li class="line" data-id="${l.id}">
          ${miniBox(l.items)}
          <div class="line__info">
            <h3>Box of six <small>No. ${String(k + 1).padStart(2, '0')}</small></h3>
            <ul class="line__items">${contents(l.items)}</ul>
            <button class="line__remove" data-act="remove">Remove</button>
          </div>
          <div class="line__side">
            <div class="qty" role="group" aria-label="Quantity">
              <button data-act="dec" aria-label="One less" ${l.qty <= 1 ? 'disabled' : ''}>−</button>
              <output>${l.qty}</output>
              <button data-act="inc" aria-label="One more">+</button>
            </div>
            <b class="line__price">${money(lineTotal(l))}</b>
          </div>
        </li>`).join('')}
    </ul>
    <aside class="sum">
      <h2>Summary</h2>
      <p class="sum__count">${count(lines)} ${count(lines) === 1 ? 'box' : 'boxes'}</p>
      ${summaryRows(t)}
      <a class="btn btn--gold sum__cta" href="/checkout.html">Checkout</a>
      <a class="sum__back" href="/#build">Build another box</a>
    </aside>`;
}

view.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const line = b.closest('.line');
  const id = line.dataset.id;
  const l = getCart().find((x) => x.id === id);
  if (!l) return;
  if (b.dataset.act === 'inc') setQty(id, l.qty + 1);
  if (b.dataset.act === 'dec') setQty(id, l.qty - 1);
  if (b.dataset.act === 'remove') {
    line.classList.add('is-leaving');
    setTimeout(() => removeLine(id), 280);
  }
});

window.addEventListener('cart:change', render);
window.addEventListener('storage', render);
bindBadges();
render();
