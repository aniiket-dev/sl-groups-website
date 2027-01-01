// ---------------------------------------------------------------------------
// SL Groups Marine Pvt. Ltd. website: page behaviour
// smooth scrolling · scroll-driven 3D story · reveal animations · forms
// ---------------------------------------------------------------------------
(() => {
'use strict';

// Contact details used by the quote form. Change them here.
const CONTACT = {
  whatsapp: '919175580802',               // country code + number, digits only
  email: 'contact@slgroupsmarine.com',
  cc: 'commercial@slgroupsmarine.com'
};
// Direct delivery of quote requests: they arrive straight in your inbox, and the visitor
// never has to open WhatsApp or their email app.
//   1. Go to https://web3forms.com, enter contact@slgroupsmarine.com and press "Create Access Key".
//   2. The key arrives by email. Paste it between the quotes below and publish again.
// Until a key is set, the form prepares the request and the visitor sends it by WhatsApp or email.
const WEB3FORMS_KEY = '';

// the other script files are added once the page is on screen, so the text never waits for the 3D
const FOLDER = document.currentScript.src.replace(/[^/]*$/, ''), VERSION = '?' + (document.currentScript.src.split('?')[1] || '');
const SLG = window.SLG = {};
const loadScript = file => new Promise((done, fail) => {
  const s = document.createElement('script');
  s.src = FOLDER + file;
  s.async = false;                                 // run them in the order they are listed
  s.onload = done;
  s.onerror = () => fail(new Error('could not load ' + file));
  document.head.appendChild(s);
});

const root = document.documentElement;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
root.classList.add('js');

const header = $('.top');
const bar = $('.progress i');
const wa = $('.wa-float');
const canvas = $('#scene');
const labelsHost = $('#labels');
const hud = $('.hud');

/* ---------- headings that animate word by word ---------- */
$$('[data-split]').forEach(el => {
  let i = 0;
  const lines = el.innerHTML.split(/<br\s*\/?>/i).map(h => { const t = document.createElement('span'); t.innerHTML = h; return t.textContent.trim(); });
  el.innerHTML = lines.map(line => line.split(/\s+/).filter(Boolean).map(w => `<span class="w"><span style="--i:${i++}">${esc(w)}</span></span>`).join(' ')).join(' <br>');
});

/* ---------- scroll stories (the 3D chapters) ---------- */
const stories = $$('[data-story]').map(el => ({
  el, name: el.dataset.story, steps: $$(':scope > .step', el),
  tops: [], hs: [], top: 0, bottom: 0, P: 0, vis: 0, idx: -1, rail: null, btns: [], railOn: null
}));
const earthStory = stories.find(s => s.name === 'earth');
const shipStory = stories.find(s => s.name === 'ship');

const shipCards = shipStory ? shipStory.steps.map(st => ({ el: $('.s-card', st), top: 0, from: 0, a: 1 })).filter(c => c.el) : [];

let vw = innerWidth, vh = innerHeight, docH = 1, headerH = 70, mobile = false;
let lenis = null, scene = null, formTop = 0, formBot = -1;

function measure() {
  vw = innerWidth; vh = innerHeight;
  mobile = vw < 860 || vw / vh < 0.9;
  root.classList.toggle('is-mobile', mobile);
  const y = scrollY;
  for (const s of stories) {
    const r = s.el.getBoundingClientRect();
    s.top = r.top + y; s.bottom = r.bottom + y;
    s.tops = s.steps.map(st => st.getBoundingClientRect().top + y);
    s.hs = s.steps.map(st => st.offsetHeight || 1);
  }
  shipCards.forEach((c, i) => {
    const r = c.el.getBoundingClientRect();
    c.top = r.top + y;
    c.from = Math.min(vh * 0.43, vh * 0.92 - r.height, c.top - stepCenter(shipStory, i) - 4);     // where on the screen the card starts to fade
  });
  docH = root.scrollHeight;
  const fc = $('.fcard');
  if (fc) { const r = fc.getBoundingClientRect(); formTop = r.top + y; formBot = r.bottom + y; }
  // the header shrinks once the page moves (padding 12px to 8px): links should stop at its small size
  headerH = header ? header.offsetHeight - 2 * (parseFloat(getComputedStyle(header).paddingBottom) - 8) : 0;
  if (scene && canvas) scene.resize(canvas.clientWidth, canvas.clientHeight, mobile);
  if (lenis) lenis.resize();
}
// progress through a story: 0 at the first step … N at the end (measured at the middle of the screen)
function storyP(s, y) {
  const n = s.steps.length;
  if (!n) return 0;
  const line = y + vh * 0.5;
  if (line < s.tops[0]) return (line - s.tops[0]) / s.hs[0];
  for (let i = n - 1; i >= 0; i--) if (line >= s.tops[i]) return Math.min(n, i + (line - s.tops[i]) / s.hs[i]);
  return 0;
}
const visibleRows = (s, y) => Math.max(0, Math.min(vh, s.bottom - y) - Math.max(0, s.top - y));
const stepCenter = (s, i) => s.tops[i] + s.hs[i] / 2 - vh / 2;

// chapter rail on the right (desktop)
for (const s of stories) {
  if (!hud) break;
  const nav = document.createElement('div');
  nav.className = 'rail';
  s.steps.forEach((st, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<span>${esc(st.dataset.label || 'Step ' + (i + 1))}</span>`;
    b.setAttribute('aria-label', 'Go to: ' + (st.dataset.label || 'step ' + (i + 1)));
    b.addEventListener('click', () => scrollToY(stepCenter(s, i)));
    nav.appendChild(b);
  });
  const skip = document.createElement('button');
  skip.type = 'button';
  skip.className = 'skip-story';
  skip.innerHTML = '<span>Skip</span>';
  skip.setAttribute('aria-label', 'Skip this part of the story');
  skip.addEventListener('click', () => { const next = s.el.nextElementSibling; if (next) scrollToY(targetFor(next)); });
  nav.appendChild(skip);
  hud.appendChild(nav);
  s.rail = nav;
  s.btns = [...nav.querySelectorAll('button:not(.skip-story)')];
}

/* ---------- smooth scrolling ---------- */
function scrollToY(y, immediate = false) {
  y = Math.max(0, Math.min(y, docH - vh));
  if (lenis) lenis.scrollTo(y, { immediate, duration: 1.5, easing: t => 1 - Math.pow(1 - t, 4) });
  else window.scrollTo({ top: y, behavior: reduceMotion || immediate ? 'auto' : 'smooth' });
}
function targetFor(el) {
  if (!el || el.id === 'top') return 0;
  if (el.classList.contains('step')) {
    const s = stories.find(st => st.steps.includes(el));
    if (s) return stepCenter(s, s.steps.indexOf(el));
  }
  return el.getBoundingClientRect().top + scrollY - headerH + 1;
}
async function initLenis() {
  if (reduceMotion || !finePointer) return;      // phones and tablets keep their own (already smooth) scrolling
  try {
    await loadScript('lib/lenis.min.js');
    lenis = new window.Lenis({ lerp: 0.1, wheelMultiplier: 1, smoothWheel: true, syncTouch: false });
    measure();
  } catch (e) { /* native scrolling is fine */ }
}

document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const id = decodeURIComponent(a.getAttribute('href').slice(1));
  const el = id ? document.getElementById(id) : null;
  if (id && !el) return;
  e.preventDefault();
  closeMenu();
  if (a.dataset.svc) preselect(a.dataset.svc);
  if (a.dataset.cat) setFilter(a.dataset.cat);
  scrollToY(el ? targetFor(el) : 0);
  if (id) history.replaceState(null, '', '#' + id);
  if (el && e.detail === 0) { // keyboard: move focus too
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    setTimeout(() => el.focus({ preventScroll: true }), 60);
  }
});

/* ---------- mobile menu ---------- */
const menuBtn = $('.menu'), mnav = $('#mnav');
function setMenu(open) {
  if (!menuBtn || !mnav) return;
  menuBtn.setAttribute('aria-expanded', String(open));
  mnav.hidden = !open;
  root.classList.toggle('menu-open', open);
  if (lenis) open ? lenis.stop() : lenis.start();
}
function closeMenu() { if (root.classList.contains('menu-open')) setMenu(false); }
if (menuBtn) menuBtn.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

/* ---------- services: live counts and the area filter ---------- */
const svcGroups = $$('#services .svc-group');
const filterBtns = $$('.svc-filter button');
const svcTotal = $$('#services .svc').length;
$$('[data-svc-count]').forEach(el => { el.dataset.count = svcTotal; el.textContent = svcTotal; });
svcGroups.forEach(g => { const n = $('.grp span', g); if (n) n.textContent = g.querySelectorAll('.svc').length; });
filterBtns.forEach(b => {
  const g = svcGroups.find(x => x.dataset.cat === b.dataset.f), n = $('b', b);
  if (n) n.textContent = b.dataset.f === 'all' ? svcTotal : g ? g.querySelectorAll('.svc').length : 0;
  if (b.dataset.f !== 'all' && (!g || !g.querySelector('.svc'))) b.hidden = true;
  b.addEventListener('click', () => setFilter(b.dataset.f));
});
function setFilter(cat) {
  if (!filterBtns.some(b => b.dataset.f === cat)) cat = 'all';
  filterBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === cat)));
  svcGroups.forEach(g => { g.hidden = cat !== 'all' && g.dataset.cat !== cat; });
  requestAnimationFrame(measure);
}

/* ---------- reveal on scroll, counters ---------- */
function countUp(el) {
  const target = parseFloat(el.dataset.count), suffix = el.dataset.suffix || '';
  if (reduceMotion) { el.textContent = target + suffix; return; }
  const t0 = performance.now(), dur = 1500;
  const tick = now => {
    const q = Math.min(1, (now - t0) / dur);
    el.textContent = Math.round(target * (1 - Math.pow(1 - q, 3))) + suffix;
    if (q < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
if (!reduceMotion) $$('[data-count]').forEach(el => { el.textContent = '0' + (el.dataset.suffix || ''); });
$$('[data-stagger]').forEach(group => {
  [...group.children].forEach((c, i) => {
    if (!c.hasAttribute('data-reveal')) c.setAttribute('data-reveal', '');
    c.style.setProperty('--d', (Math.min(i, 8) * 0.07).toFixed(2) + 's');
  });
});
function reveal(el) {
  el.classList.add('in');
  if (el.matches('[data-count]')) countUp(el);
  el.querySelectorAll('[data-count]').forEach(countUp);
  if (el.hasAttribute('data-reveal')) {
    const d = parseFloat(el.style.getPropertyValue('--d')) || 0;
    // afterwards drop the reveal styles so hover effects respond instantly
    setTimeout(() => { el.removeAttribute('data-reveal'); el.style.removeProperty('--d'); }, (d + 1.4) * 1000);
  }
}
const io = 'IntersectionObserver' in window
  ? new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) {
        // certificates appear as a row, so on phones the next one already peeks in
        const row = e.target.matches('.cert') ? [...e.target.parentElement.children] : [e.target];
        row.forEach(el => { io.unobserve(el); if (!el.classList.contains('in')) reveal(el); });
      }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 })
  : null;
// the opening: the text appears once its fonts are here (or after a moment), so the letters never change while it moves
const fontsHere = document.fonts && document.fonts.load
  ? Promise.race([Promise.all([document.fonts.load('700 1em Montserrat'), document.fonts.load('400 1em "DM Sans"')]).catch(() => {}), new Promise(done => setTimeout(done, 1200))])
  : Promise.resolve();
fontsHere.then(() => {
  measure();
  $$('[data-reveal], [data-split]').forEach(el => (io ? io.observe(el) : reveal(el)));
});

/* ---------- pointer: card spotlight + 3D parallax ---------- */
const mouse = { x: 0, y: 0 }, mouseT = { x: 0, y: 0 };
if (finePointer) {
  addEventListener('pointermove', e => {
    mouseT.x = e.clientX / vw * 2 - 1;
    mouseT.y = e.clientY / vh * 2 - 1;
    const c = e.target.closest && e.target.closest('.spot');
    if (c) {
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px');
      c.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px');
    }
  }, { passive: true });
}

/* ---------- certificate viewer ---------- */
// the cards are plain links to the pictures; with JavaScript they open in this viewer instead
function initCerts() {
  const certs = $$('.cert').map(el => {
    const a = $('.view', el), h = $('h3', el), dd = $$('dd', el).map(x => x.textContent.trim());
    return {
      a, name: h.firstChild.textContent.trim(), sub: $('span', h).textContent.trim(), no: dd[0], by: dd[1], until: dd[2],
      issued: a.dataset.issued, check: a.dataset.check, src: a.getAttribute('href')
    };
  });
  if (!certs.length || !('HTMLDialogElement' in window)) return;
  const holder = ($('.cscope b') || { textContent: '' }).textContent;   // the company name printed on the certificates
  const icon =d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const box = document.createElement('dialog');
  box.className = 'cv';
  box.setAttribute('aria-labelledby', 'cv-name');
  box.innerHTML = `
    <button type="button" class="cv-x" aria-label="Close">${icon('M6 6l12 12M18 6L6 18')}</button>
    <div class="cv-page" data-lenis-prevent><button type="button" aria-label="Zoom in or out"><img alt=""></button></div>
    <div class="cv-side" data-lenis-prevent>
      <h3 id="cv-name"></h3><p id="cv-sub"></p>
      <dl>
        <div><dt>Certificate no.</dt><dd><span id="cv-no"></span><button type="button" class="cv-copy">Copy</button></dd></div>
        <div><dt>Issued by</dt><dd id="cv-by"></dd></div>
        <div><dt>Issued to</dt><dd>${esc(holder)}</dd></div>
        <div><dt>Issued on</dt><dd id="cv-on"></dd></div>
        <div><dt>Valid until</dt><dd id="cv-until"></dd></div>
      </dl>
      <a class="btn btn-o" id="cv-check" target="_blank" rel="noopener">Check with the issuer${icon('M7 17L17 7M9 7h8v8')}</a>
      <p class="cv-hint">Opens the issuer’s website. Enter the certificate number there.</p>
      <div class="cv-nav"><button type="button" aria-label="Previous certificate">${icon('M15 6l-6 6 6 6')}</button><span aria-live="polite"></span><button type="button" aria-label="Next certificate">${icon('M9 6l6 6-6 6')}</button></div>
    </div>`;
  document.body.appendChild(box);
  const page = $('.cv-page', box), zoom = $('button', page), img = $('img', page), copy = $('.cv-copy', box);
  const [prev, next] = $$('.cv-nav button', box), count = $('.cv-nav span', box);
  let at = 0;
  const show = i => {
    at = (i + certs.length) % certs.length;
    const c = certs[at];
    page.classList.remove('zoom');
    page.scrollTo(0, 0);
    img.src = c.src;
    img.alt = `Certificate ${c.no}: ${c.name}, ${c.sub}, issued by ${c.by} to ${holder}`;
    $('#cv-name').textContent = c.name;
    $('#cv-sub').textContent = c.sub;
    $('#cv-no').textContent = c.no;
    $('#cv-by').textContent = c.by;
    $('#cv-on').textContent = c.issued;
    $('#cv-until').textContent = c.until;
    $('#cv-check').href = c.check;
    copy.textContent = 'Copy';
    count.textContent = `${at + 1} of ${certs.length}`;
    new Image().src = certs[(at + 1) % certs.length].src;             // have the next one ready
  };
  certs.forEach((c, i) => c.a.addEventListener('click', e => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    show(i);
    box.showModal();
    box.scrollTo(0, 0);
    if (lenis) lenis.stop(); else root.classList.add('cv-open');
  }));
  box.addEventListener('close', () => { if (lenis) lenis.start(); root.classList.remove('cv-open'); });
  box.addEventListener('click', e => { if (e.target === box) box.close(); });         // outside the viewer
  $('.cv-x', box).addEventListener('click', () => box.close());
  prev.addEventListener('click', () => show(at - 1));
  next.addEventListener('click', () => show(at + 1));
  box.addEventListener('keydown', e => {
    if (page.classList.contains('zoom')) return;                      // the arrows then move the page
    if (e.key === 'ArrowLeft') show(at - 1);
    if (e.key === 'ArrowRight') show(at + 1);
  });
  zoom.addEventListener('click', e => {                               // zoom to the point that was clicked
    const r = zoom.getBoundingClientRect();
    const fx = e.detail ? (e.clientX - r.left) / r.width : 0.5, fy = e.detail ? (e.clientY - r.top) / r.height : 0.3;
    if (page.classList.toggle('zoom')) page.scrollTo(fx * zoom.offsetWidth - page.clientWidth / 2, fy * zoom.offsetHeight - page.clientHeight / 2);
  });
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(certs[at].no); copy.textContent = 'Copied'; }
    catch (e) { getSelection().selectAllChildren($('#cv-no')); }      // refused: select it instead
  });
}
initCerts();

/* ---------- quote form ---------- */
// service groups in the form show how many services are ticked in each
function updateSvcCounts() {
  $$('#qform .pgrp').forEach(g => { const n = g.querySelectorAll('input:checked').length, b = $('.pc', g); if (b) b.textContent = n ? n + ' selected' : ''; });
}
function preselect(value) {
  $$('input[name="services"]').forEach(cb => { if (cb.value === value) { cb.checked = true; const d = cb.closest('details'); if (d) d.open = true; } });
  updateSvcCounts();
}
function initForms() {
  const form = $('#qform');
  if (!form) return;
  const imo = $('#f-imo'), imoMsg = $('#f-imo-msg'), err = $('#f-err'), send = $('#f-submit');
  let lastText = '';
  const checkImo = raw => {
    const v = String(raw || '').replace(/\D/g, '');
    if (!v) return { m: '', ok: false, empty: true };
    if (v.length !== 7) return { m: 'An IMO number has 7 digits.', ok: false };
    let s = 0;
    for (let i = 0; i < 6; i++) s += +v[i] * (7 - i);
    return s % 10 === +v[6] ? { m: 'IMO number checks out.', ok: true } : { m: 'The check digit does not match. Please re-check the number, or leave it empty.', ok: false };
  };
  const emailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  const phoneOk = v => v.replace(/\D/g, '').length >= 7;
  imo.addEventListener('input', () => { const c = checkImo(imo.value); imoMsg.textContent = c.m; imoMsg.classList.toggle('ok', c.ok); });
  form.addEventListener('input', () => { err.hidden = true; });
  form.addEventListener('change', e => { if (e.target.name === 'services') updateSvcCounts(); });

  // read the form; `full` also checks the contact details (not needed when the visitor sends it on WhatsApp)
  function collect(full) {
    const fd = new FormData(form), v = k => String(fd.get(k) || '').trim();
    const d = {
      vessel: v('vessel'), port: v('port'), imo: v('imo').replace(/\D/g, ''), eta: v('eta'), vtype: v('vtype'),
      urgency: { routine: 'Routine', priority: 'Priority', emergency: 'Emergency' }[fd.get('urgency')] || 'Routine',
      services: fd.getAll('services'), notes: v('notes'), name: v('name'), company: v('company'), email: v('email'), phone: v('phone'),
      bot: !!fd.get('botcheck')
    };
    const miss = [], c = checkImo(v('imo'));
    if (!d.vessel) miss.push('the vessel name');
    if (!d.port) miss.push('the port or anchorage');
    if (!c.empty && !c.ok) miss.push('a valid IMO number (or leave it empty)');
    if (full) {
      if (!d.name) miss.push('your name');
      if (d.email && !emailOk(d.email)) miss.push('a valid email address');
      else if (!d.email && !phoneOk(d.phone)) miss.push('a phone number or an email address');
    }
    return { d, miss };
  }
  function showErr(miss) {
    const list = miss.length > 1 ? miss.slice(0, -1).join(', ') + ' and ' + miss[miss.length - 1] : miss[0];
    err.querySelector('span').textContent = 'Please add ' + list + '.';
    err.hidden = false;
  }
  const newRef = () => {
    const t = new Date(), pad = n => String(n).padStart(2, '0');
    return 'SLG-' + String(t.getFullYear()).slice(2) + pad(t.getMonth() + 1) + pad(t.getDate()) + '-' + Math.floor(1000 + Math.random() * 9000);
  };
  const compose = (d, ref) => [
    'Request for quotation ' + ref,
    'Vessel: ' + d.vessel, 'IMO: ' + (d.imo || '-'), 'Type: ' + (d.vtype || '-'), 'Port: ' + d.port,
    'ETA: ' + (d.eta || '-'), 'Urgency: ' + d.urgency,
    'Services: ' + (d.services.length ? d.services.join(', ') : 'To be confirmed'),
    'Details: ' + (d.notes || '-'), '',
    'From: ' + (d.name || '-') + (d.company ? ' (' + d.company + ')' : ''),
    'Email: ' + (d.email || '-'), 'Phone / WhatsApp: ' + (d.phone || '-')
  ].join('\n');
  const waLink = text => 'https://wa.me/' + CONTACT.whatsapp + '?text=' + encodeURIComponent(text);

  const STATES = {
    sent: ['Request sent', 'Thank you. Your request is with the SL Groups Marine Pvt. Ltd. ops desk, and we’ll reply by email or WhatsApp.'],
    manual: ['Request ready', 'One last step: send it to the ops desk on WhatsApp or by email. Nothing has been sent yet.'],
    failed: ['Not sent yet', 'We couldn’t send it automatically. Please send it on WhatsApp or by email instead; it takes one tap.']
  };
  function showDone(state, d, ref, text) {
    lastText = text;
    $('#o-kicker').textContent = STATES[state][0];
    $('#o-status').textContent = STATES[state][1];
    $('#o-ref').textContent = ref;
    $('#o-vessel').textContent = d.vessel + (d.imo ? ' · IMO ' + d.imo : '');
    $('#o-port').textContent = d.port + (d.eta ? ' · ETA ' + d.eta : '');
    $('#o-urg').textContent = d.urgency;
    $('#o-svc').textContent = d.services.length ? d.services.join(', ') : 'To be confirmed with the ops desk';
    $('#o-reach').textContent = [d.email, d.phone].filter(Boolean).join(' · ');
    $('#o-manual').hidden = state === 'sent';
    $('#o-wa').href = waLink(text);
    $('#o-mail').href = 'mailto:' + CONTACT.email + '?cc=' + CONTACT.cc + '&subject=' + encodeURIComponent('RFQ ' + ref + ' · ' + d.vessel) + '&body=' + encodeURIComponent(text);
    $('#f-wrap').hidden = true;
    $('#f-done').hidden = false;
    requestAnimationFrame(() => { measure(); scrollToY(targetFor($('#quote'))); });
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (send.disabled) return;
    const { d, miss } = collect(true);
    if (miss.length) { showErr(miss); return; }
    const ref = newRef(), text = compose(d, ref);
    if (d.bot) { showDone('sent', d, ref, text); return; }          // a spam robot filled the hidden box
    if (!WEB3FORMS_KEY) { showDone('manual', d, ref, text); return; }
    send.disabled = true;
    send.querySelector('span').textContent = 'Sending…';
    let state = 'failed';
    try {
      const body = {
        access_key: WEB3FORMS_KEY,
        subject: 'Quote request ' + ref + ' · ' + d.vessel + ' · ' + d.port,
        from_name: 'SL Groups Marine Pvt. Ltd. website',
        name: d.name,
        Reference: ref, Vessel: d.vessel, 'IMO number': d.imo || '-', 'Vessel type': d.vtype || '-', Port: d.port,
        ETA: d.eta || '-', Urgency: d.urgency, Services: d.services.join(', ') || 'To be confirmed', Details: d.notes || '-',
        Company: d.company || '-', 'Phone / WhatsApp': d.phone || '-'
      };
      if (d.email) { body.email = d.email; body.replyto = d.email; }
      const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.success) state = 'sent';
    } catch (e2) { /* offline or blocked: fall back to WhatsApp / email */ }
    send.disabled = false;
    send.querySelector('span').textContent = 'Send request';
    showDone(state, d, ref, text);
  });

  $('#f-wa').addEventListener('click', () => {
    const { d, miss } = collect(false);
    if (miss.length) { showErr(miss); return; }
    window.open(waLink(compose(d, newRef())), '_blank', 'noopener');
  });
  $('#o-copy').addEventListener('click', async () => {
    const b = $('#o-copy');
    try { await navigator.clipboard.writeText(lastText); b.textContent = 'Copied'; }
    catch (e) { b.textContent = 'Copy failed: select the text in your email instead'; }
    setTimeout(() => { b.textContent = 'Copy request text'; }, 2200);
  });
  $('#o-reset').addEventListener('click', () => {
    form.reset(); imoMsg.textContent = ''; imoMsg.classList.remove('ok'); err.hidden = true;
    $$('.pgrp', form).forEach(g => { g.open = false; });
    updateSvcCounts();
    $('#f-done').hidden = true; $('#f-wrap').hidden = false;
    requestAnimationFrame(measure);
  });
}
initForms();

/* ---------- 3D ---------- */
async function init3D() {
  if (!canvas) return;
  try {
    await Promise.all(['lib/three.min.js', ...['places.js', 'shared.js', 'earth.js', 'ship.js', 'scene.js'].map(f => f + VERSION)].map(loadScript));
    scene = await SLG.createScene({ canvas, labelsHost, onReady: () => root.classList.add('scene-ready') });
    scene.resize(canvas.clientWidth, canvas.clientHeight, mobile);
  } catch (err) {
    console.warn('3D view unavailable, showing the page without it.', err);
    root.classList.add('no-webgl');
    scene = null;
  }
}

/* ---------- the one animation loop ---------- */
// is the ship about to be on screen? Within two and a half screens, or less than 3.5 seconds away at the average scrolling speed
let paceY = 0, pace = 0;
function shipSoon(y, dt) {
  pace += ((y - paceY) / Math.max(dt, 0.001) - pace) * Math.min(1, dt * 1.2);
  paceY = y;
  if (!shipStory) return false;
  const gap = y < shipStory.top ? shipStory.top - vh - y : Math.max(0, y - shipStory.bottom), speed = y < shipStory.top ? pace : -pace;
  return gap < vh * 2.5 || speed > 40 && gap / speed < 3.5;
}
const shade = $('.shade'), earthStart = $('.earth-start');
const ui = { solid: null, p: -1, inStory: null, wa: null, canvasOn: null };
let last = performance.now();
function loop(now) {
  const rawDt = (now - last) / 1000;
  const dt = Math.min(0.1, Math.max(0.0001, rawDt));
  last = now;
  if (lenis) lenis.raf(now);
  const y = window.scrollY;

  const solid = y > 30;
  if (solid !== ui.solid) { header && header.classList.toggle('solid', solid); ui.solid = solid; }
  const p = docH > vh ? Math.min(1, Math.max(0, y / (docH - vh))) : 0;
  if (bar && Math.abs(p - ui.p) > 0.0008) { bar.style.transform = `scaleX(${p.toFixed(4)})`; ui.p = p; }

  let active = null;
  for (const s of stories) {
    s.vis = visibleRows(s, y);
    s.P = storyP(s, y);
    if (s.vis > 1 && (!active || s.vis > active.vis)) active = s;
  }
  const inStory = !!active && active.vis > vh * 0.45;
  if (inStory !== ui.inStory) { root.classList.toggle('in-story', inStory); ui.inStory = inStory; }
  for (const s of stories) {
    if (!s.rail) continue;
    const on = s === active && inStory;
    if (on !== s.railOn) { s.rail.classList.toggle('on', on); s.railOn = on; }
    if (on) {
      const idx = Math.max(0, Math.min(s.steps.length - 1, Math.floor(s.P)));
      if (idx !== s.idx) { s.btns.forEach((b, k) => b.classList.toggle('on', k === idx)); s.idx = idx; }
    }
  }
  // phones: the ship is at the top of the screen, so a text card fades out before it would slide over the ship
  // (a card that is taller than the free space can first be read to its end)
  if (active === shipStory) for (const c of shipCards) {
    const t = mobile && scene ? Math.min(1, Math.max(0, (c.top - y - c.from) / (vh * 0.17) + 1)) : 1;
    const a = Math.round(t * t * (3 - 2 * t) * 50) / 50;
    if (a !== c.a) { c.a = a; c.el.style.opacity = a < 1 ? a : ''; c.el.style.pointerEvents = a > 0.3 ? '' : 'none'; }
  }
  // the dark layer behind the text comes in and leaves with the story; on phones it stays light under the title of
  // the ship story, so the ship below the title is bright
  let dark = active ? Math.min(1, Math.max(0, (active.vis / vh - 0.25) / 0.35)) : 0;
  if (mobile && active && active === shipStory) dark *= Math.min(1, 0.2 + Math.max(0, shipStory.P - 0.15) * 3.2);
  dark = Math.round(dark * 40) / 40;
  if (shade && dark !== ui.dark) { shade.style.opacity = dark; ui.dark = dark; }
  const startOn = y < vh * 0.8;                     // the still picture of the Earth belongs to the first screen only
  if (earthStart && startOn !== ui.startOn) { earthStart.style.display = startOn ? '' : 'none'; ui.startOn = startOn; }
  const canvasOn = !!active;
  if (canvasOn !== ui.canvasOn) { root.classList.toggle('scene-off', !canvasOn); ui.canvasOn = canvasOn; }
  const formInView = y + vh > formTop + 120 && y < formBot - 120;   // the form has its own WhatsApp button
  const showWa = y > vh * 0.8 && !formInView;
  if (wa && showWa !== ui.wa) { wa.classList.toggle('shown', showWa); ui.wa = showWa; }

  const k = 1 - Math.exp(-dt * 3);
  mouse.x += (mouseT.x - mouse.x) * k;
  mouse.y += (mouseT.y - mouse.y) * k;
  if (scene) {
    scene.frame(dt, {
      y, nearShip: !!shipStory && (!earthStory || y > earthStory.bottom - vh), shipSoon: shipSoon(y, rawDt),
      active: active ? active.name : null,
      earthP: earthStory ? earthStory.P : 0,
      shipP: shipStory ? shipStory.P : 0,
      mouse, reduce: reduceMotion, rawDt
    });
  }
  requestAnimationFrame(loop);
}

/* ---------- start ---------- */
let rq = 0;
const remeasure = () => { cancelAnimationFrame(rq); rq = requestAnimationFrame(measure); };
addEventListener('resize', remeasure);
if ('ResizeObserver' in window) new ResizeObserver(remeasure).observe(document.body);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);
addEventListener('load', () => {
  measure();
  const id = decodeURIComponent(location.hash.slice(1));
  const el = id && document.getElementById(id);
  if (el) scrollToY(targetFor(el), true);
});
measure();
requestAnimationFrame(loop);
initLenis();
fontsHere.then(() => requestAnimationFrame(() => setTimeout(init3D, 80)));      // the text starts first, then the 3D is prepared
})();
