import '../style.css';
import '../shop.css';
import { bindBadges } from '../cart.js';

// contact details shown on the page — replace with the real ones before launch
const INFO = {
  address: ['Rainbow Street 24', 'Jabal Amman, Amman'],
  hours: ['Every night · 6pm – 2am', 'Longer hours in Ramadan'],
  phone: '+962 6 000 0000',
  whatsapp: '962790000000',
  email: 'hello@qamar.example',
};

const TOPICS = [
  ['general', 'A question', 'Boxes, delivery, ingredients'],
  ['gathering', 'Private gathering', 'Book the whole majlis'],
  ['gifts', 'Gifts & corporate', 'Boxes for a team or an event'],
  ['feedback', 'Feedback', 'Tell us how it was'],
];

const view = document.getElementById('contactView');
bindBadges();

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fld = (name, label, attrs, full = false) => `
  <label class="fld${full ? ' fld--full' : ''}"><span>${label}</span><input name="${name}" ${attrs}><em class="fld__err"></em></label>`;

function render() {
  view.className = 'shop__grid ct';
  view.innerHTML = `
    <form class="co ct__form" novalidate>
      <fieldset class="co__step">
        <legend>What is it about</legend>
        <div class="choice ct__topics">${TOPICS.map(([v, b, s], i) => `
          <label><input type="radio" name="topic" value="${v}"${i ? '' : ' checked'}><span><b>${b}</b><small>${s}</small></span></label>`).join('')}
        </div>
      </fieldset>
      <fieldset class="co__step">
        <legend>Your message</legend>
        <div class="co__fields">
          ${fld('name', 'Full name', 'type="text" autocomplete="name" required maxlength="80"')}
          ${fld('email', 'Email', 'type="email" autocomplete="email" required maxlength="120"')}
          ${fld('phone', 'Phone <small>optional</small>', 'type="tel" autocomplete="tel" maxlength="20"', true)}
          <label class="fld fld--full"><span>Message</span><textarea name="message" rows="5" required minlength="10" maxlength="1200" placeholder="How can we help?"></textarea><em class="fld__err"></em></label>
        </div>
      </fieldset>
      <button class="btn btn--gold co__submit" type="submit"><span>Send message</span><svg class="ct__send" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 3 10 14"/><path d="M21 3 14.5 21l-4.5-7-7-4.5L21 3Z"/></svg></button>
    </form>

    <aside class="ct__info">
      <div class="ct__photo" aria-hidden="true"></div>
      <div class="ct__body">
        <div class="ct__item"><b>Visit</b><p>${INFO.address.join('<br>')}</p></div>
        <div class="ct__item"><b>Hours</b><p>${INFO.hours.join('<br>')}</p></div>
        <div class="ct__item"><b>Call</b><p><a href="tel:${INFO.phone.replace(/\s/g, '')}">${INFO.phone}</a></p></div>
        <div class="ct__item"><b>Email</b><p><a href="mailto:${INFO.email}">${INFO.email}</a></p></div>
        <a class="btn btn--line ct__wa" href="https://wa.me/${INFO.whatsapp}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M9 8.2c.3-.4.8-.4 1 0l.7 1.5c.1.3 0 .6-.2.8l-.5.5c.5 1.1 1.4 2 2.5 2.5l.5-.5c.2-.2.5-.3.8-.2l1.5.7c.4.2.4.7 0 1-.6.6-1.5 1-2.4.7A7 7 0 0 1 8.3 10.6c-.3-.9.1-1.8.7-2.4Z" fill="currentColor"/></svg><span>Chat on WhatsApp</span></a>
        <p class="ct__ar" lang="ar" dir="rtl">أهلاً وسهلاً</p>
      </div>
    </aside>`;

  const form = view.querySelector('form');
  form.addEventListener('input', (e) => {
    const f = e.target.closest('.fld');
    if (f?.classList.contains('is-bad') && e.target.checkValidity()) { f.classList.remove('is-bad'); f.querySelector('.fld__err').textContent = ''; }
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let first = null;
    form.querySelectorAll('.fld').forEach((f) => {
      const i = f.querySelector('input, textarea');
      const bad = !i.checkValidity() || (i.required && !i.value.trim());
      f.classList.toggle('is-bad', bad);
      const err = f.querySelector('.fld__err');
      if (err) err.textContent = bad ? (i.type === 'email' && i.value ? 'Check this email' : i.name === 'message' && i.value ? 'A little more, please' : 'Required') : '';
      if (bad && !first) first = i;
    });
    if (first) { first.focus(); return; }
    const d = Object.fromEntries(new FormData(form));
    done(d.name.trim().split(' ')[0]);
  });
}

function done(name) {
  view.className = 'shop__done';
  view.innerHTML = `
    <div class="done__seal" aria-hidden="true"></div>
    <p class="eyebrow eyebrow--c">Message sent</p>
    <h2 class="mega">Shukran, <span class="gold">${esc(name)}</span></h2>
    <p>We read every message ourselves and will write back within a day.</p>
    <a class="btn btn--gold" href="/">Back to QAMAR</a>`;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

render();
