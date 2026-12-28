import { miniBox, contents, lineTotal, totals, summaryRows } from './shared.js';
import { getCart, clearCart, bindBadges, money } from '../cart.js';

const view = document.getElementById('checkoutView');
bindBadges();

// next seven days, starting tomorrow
const days = Array.from({ length: 7 }, (_, k) => {
  const d = new Date();
  d.setDate(d.getDate() + k + 1);
  return { value: d.toISOString().slice(0, 10), label: d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) };
});
const slots = ['12:00 – 14:00', '14:00 – 16:00', '16:00 – 18:00', '18:00 – 20:00', '20:00 – 22:00'];

const state = { pickup: false };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function emptyState() {
  view.className = 'shop__empty';
  view.innerHTML = `
    <div class="empty__moon" aria-hidden="true"></div>
    <h2>Nothing to check out yet</h2>
    <p>Your cart is empty. Fill a box of six first.</p>
    <a class="btn btn--gold" href="/#build">Build a box</a>`;
}

function summary(lines) {
  return `
    <h2>Your order</h2>
    <ul class="sum__lines">${lines.map((l) => `
      <li>${miniBox(l.items)}<div><b>Box of six${l.qty > 1 ? ` × ${l.qty}` : ''}</b><ul class="line__items">${contents(l.items)}</ul></div><span>${money(lineTotal(l))}</span></li>`).join('')}
    </ul>
    <div id="sumRows">${summaryRows(totals(lines, state), state)}</div>`;
}

const field = (name, label, attrs = '', full = false) => `
  <label class="fld${full ? ' fld--full' : ''}"><span>${label}</span><input name="${name}" ${attrs}><em class="fld__err"></em></label>`;

function render() {
  const lines = getCart();
  if (!lines.length) return emptyState();
  view.className = 'shop__grid';
  view.innerHTML = `
    <form class="co" id="coForm" novalidate>
      <fieldset class="co__step">
        <legend><i>01</i>Contact</legend>
        <div class="co__fields">
          ${field('name', 'Full name', 'autocomplete="name" required', true)}
          ${field('phone', 'Phone', 'type="tel" autocomplete="tel" required inputmode="tel"')}
          ${field('email', 'Email', 'type="email" autocomplete="email" required')}
        </div>
      </fieldset>

      <fieldset class="co__step">
        <legend><i>02</i>Delivery or pickup</legend>
        <div class="choice">
          <label><input type="radio" name="mode" value="delivery" checked><span><b>Delivery</b><small>To your door, in a gold-tied box</small></span></label>
          <label><input type="radio" name="mode" value="pickup"><span><b>Pickup</b><small>From the majlis counter · free</small></span></label>
        </div>
        <div class="co__fields" id="addr">
          ${field('street', 'Street & building', 'autocomplete="street-address" required', true)}
          ${field('city', 'City', 'autocomplete="address-level2" required')}
          ${field('area', 'Area / district', '')}
        </div>
        <div class="co__fields">
          <label class="fld"><span>Day</span><select name="day">${days.map((d) => `<option value="${d.value}">${d.label}</option>`).join('')}</select></label>
          <label class="fld"><span>Time</span><select name="slot">${slots.map((s) => `<option>${s}</option>`).join('')}</select></label>
          <label class="fld fld--full"><span>Note for the kitchen <small>optional</small></span><textarea name="note" rows="2" maxlength="240" placeholder="A message for the card, allergies, a gate code…"></textarea></label>
        </div>
      </fieldset>

      <fieldset class="co__step">
        <legend><i>03</i>Payment</legend>
        <div class="choice">
          <label><input type="radio" name="pay" value="cash" checked><span><b id="payLabel">Cash on delivery</b><small>Pay when your box arrives</small></span></label>
          <label><input type="radio" name="pay" value="card-in-person"><span><b>Card in person</b><small>We bring a card machine</small></span></label>
        </div>
        <p class="co__note">Online card payment is not available yet.</p>
      </fieldset>

      <button class="btn btn--gold co__submit" type="submit">Place order</button>
    </form>
    <aside class="sum" id="sum">${summary(lines)}</aside>`;

  const form = document.getElementById('coForm');
  const addr = document.getElementById('addr');
  form.addEventListener('change', (e) => {
    if (e.target.name !== 'mode') return;
    state.pickup = e.target.value === 'pickup';
    addr.hidden = state.pickup;
    addr.querySelectorAll('input[required], input[data-req]').forEach((i) => {
      if (state.pickup) { i.dataset.req = '1'; i.required = false; } else { i.required = true; }
    });
    document.getElementById('payLabel').textContent = state.pickup ? 'Cash at pickup' : 'Cash on delivery';
    document.getElementById('sumRows').innerHTML = summaryRows(totals(getCart(), state), state);
  });
  form.addEventListener('input', (e) => {
    const f = e.target.closest('.fld');
    if (f?.classList.contains('is-bad') && e.target.checkValidity()) { f.classList.remove('is-bad'); f.querySelector('.fld__err').textContent = ''; }
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let first = null;
    form.querySelectorAll('input').forEach((i) => {
      const f = i.closest('.fld');
      if (!f) return;
      const bad = !i.checkValidity() || (i.required && !i.value.trim()) || (i.name === 'phone' && i.value.trim() && i.value.replace(/\D/g, '').length < 7);
      f.classList.toggle('is-bad', bad);
      f.querySelector('.fld__err').textContent = bad ? (i.value.trim() ? 'Please check this' : 'Required') : '';
      if (bad && !first) first = i;
    });
    if (first) { first.focus(); first.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    confirm(new FormData(form));
  });
}

function confirm(data) {
  const lines = getCart();
  const t = totals(lines, state);
  const no = `QM-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  const day = days.find((d) => d.value === data.get('day'))?.label;
  clearCart();
  view.className = 'shop__done';
  view.innerHTML = `
    <div class="done__seal" aria-hidden="true"></div>
    <p class="eyebrow"><i></i>Order ${no}</p>
    <h2 class="mega">Shukran<br><span class="gold">${esc(String(data.get('name')).trim().split(/\s+/)[0])}</span></h2>
    <p>Your ${lines.reduce((a, l) => a + l.qty, 0) === 1 ? 'box is' : 'boxes are'} being prepared. ${state.pickup ? 'Pick up at the majlis counter' : 'Delivery'} on <b>${day}</b>, <b>${data.get('slot')}</b>.</p>
    <p>Total <b>${money(t.total)}</b> · ${data.get('pay') === 'cash' ? (state.pickup ? 'cash at pickup' : 'cash on delivery') : 'card in person'}</p>
    <a class="btn btn--line" href="/">Back to QAMAR</a>`;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

render();
