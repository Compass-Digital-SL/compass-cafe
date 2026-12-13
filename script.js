// Cherry & Crema: page behaviour. The 3D layer loads only where WebGL works.
import { CONFIG, STEPS, nextStep, summaryRows, whatsappLink, emailLink, formatTime, formatDateTime } from './assets/js/order.js';

const root = document.documentElement;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => {
  const x = clamp((v - a) / (b - a));
  return x * x * (3 - 2 * x);
};

const story = $('#story');
const porthole = $('[data-porthole]');
const countEl = $('[data-count]');
const heroStage = $('[data-anchor="hero"]');
const flowAnchor = $('[data-anchor="flow"]');
const canvas = $('#scene');
const railLinks = $$('.rail-list a');
const railFill = $('.rail-fill');
const services = $$('.service-photo');
const coasters = $$('.coaster');
const gallery = $('#gallery');

const layers = [];
let live = false;
let three = null;
let spin = 0;
let spinVel = 0;
let lastCount = '';

// ---------- Contacts: every link on the page comes from CONFIG ----------
function applyContacts() {
  $$('[data-contact="whatsapp"]').forEach((a) => { a.href = `https://wa.me/${CONFIG.whatsapp}`; });
  $$('[data-contact="phone"]').forEach((a) => { a.href = `tel:${CONFIG.phone}`; a.textContent = CONFIG.phoneDisplay; });
  $$('[data-contact="email"]').forEach((a) => { a.href = `mailto:${CONFIG.email}`; });
  $$('[data-contact="address"]').forEach((el) => { el.textContent = CONFIG.address; });
}

// ---------- Story: one porthole, photos poured in one after another ----------
function setupStory() {
  if (reduced || !story || !porthole) return;
  const figures = $$('.chapter-photo', story);
  figures.forEach((fig, i) => {
    const img = $('img', fig);
    const layer = document.createElement('div');
    layer.className = `ph-layer ${i % 2 ? 'is-steam' : 'is-liquid'}`;
    layer.style.setProperty('--focus', img.dataset.focus || '50% 50%');
    const copy = img.cloneNode();
    copy.alt = '';
    layer.appendChild(copy);
    porthole.insertBefore(layer, $('.porthole-rim', porthole));
    layers.push(layer);
  });
  story.classList.add('is-live');
  live = true;
}

// A wavy liquid line rising from the bottom of the circle.
function wavePolygon(level, time, seed) {
  const pts = [];
  const n = 18;
  const amp = 4 * Math.sin(Math.PI * clamp(level));
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * 100;
    const y = (1 - level) * 112 - 6 + Math.sin(i * 0.9 + time * 2.2 + seed) * amp + Math.sin(i * 0.37 - time * 1.3) * amp * 0.6;
    pts.push(`${x.toFixed(2)}% ${y.toFixed(2)}%`);
  }
  return `polygon(0% 100%, ${pts.join(', ')}, 100% 100%)`;
}

function storyProgress() {
  const r = story.getBoundingClientRect();
  return { t: -r.top / window.innerHeight, rect: r };
}

function updateStory(t, time) {
  porthole.style.setProperty('--enter', (0.72 + 0.28 * smooth(-0.9, -0.05, t)).toFixed(4));
  layers.forEach((layer, i) => {
    const reveal = i === 0 ? 1 : smooth(i - 0.8, i - 0.2, t);
    const zoom = 1.02 + 0.22 * smooth(i - 0.8, i + 0.6, t);
    layer.style.setProperty('--zoom', zoom.toFixed(4));
    layer.style.visibility = reveal > 0.001 ? 'visible' : 'hidden';
    if (i === 0) return;
    if (i % 2) layer.style.setProperty('--r', (reveal * 95).toFixed(2));
    else layer.style.clipPath = reveal >= 0.999 ? 'none' : wavePolygon(reveal, time, i);
  });
  const ch = String(clamp(Math.round(t), 0, 5) + 1).padStart(2, '0');
  if (ch !== lastCount) { countEl.textContent = ch; lastCount = ch; }
}

// ---------- Rail ----------
const railTargets = railLinks.map((a) => ({ a, el: document.getElementById(a.hash.slice(1)) }));
function updateRail() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  railFill.style.setProperty('--progress', clamp(window.scrollY / Math.max(1, max)).toFixed(4));
  const mid = window.innerHeight * 0.45;
  let active = null;
  for (const { a, el } of railTargets) {
    if (!el) continue;
    if (el.getBoundingClientRect().top <= mid) active = a;
  }
  railLinks.forEach((a) => (a === active ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
}

// ---------- Bar photos drift, coasters rise out of the coffee ----------
function updateSections() {
  const vh = window.innerHeight;
  services.forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh) return;
    el.style.setProperty('--par', (clamp((vh - r.top) / (vh + r.height)) * 12).toFixed(2));
  });
  if (!gallery) return;
  const g = gallery.getBoundingClientRect();
  if (g.bottom < 0 || g.top > vh) return;
  coasters.forEach((c, i) => {
    const r = c.getBoundingClientRect();
    const rise = reduced ? 1 : smooth(vh * 1.02, vh * 0.55, r.top + i * 24);
    c.style.setProperty('--rise', rise.toFixed(3));
  });
}

function setupCoasters() {
  if (reduced) return;
  coasters.forEach((c) => {
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      c.style.setProperty('--ty', `${(x * 22).toFixed(1)}deg`);
      c.style.setProperty('--tx', `${(-y * 22).toFixed(1)}deg`);
    });
    c.addEventListener('pointerleave', () => {
      c.style.setProperty('--tx', '0deg');
      c.style.setProperty('--ty', '0deg');
    });
  });
}

function setupViewer() {
  const dlg = $('[data-viewer]');
  if (!dlg || typeof dlg.showModal !== 'function') return;
  const img = $('[data-viewer-img]', dlg);
  const cap = $('[data-viewer-caption]', dlg);
  coasters.forEach((c) => c.addEventListener('click', () => {
    img.src = c.dataset.full;
    img.alt = $('img', c).alt;
    cap.textContent = c.dataset.caption;
    dlg.showModal();
  }));
  $('[data-viewer-close]', dlg).addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
}

// ---------- Hero cup: drag to turn ----------
function setupDrag() {
  if (!heroStage) return;
  let down = false;
  let lastX = 0;
  heroStage.addEventListener('pointerdown', (e) => { down = true; lastX = e.clientX; heroStage.setPointerCapture(e.pointerId); });
  heroStage.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    spin += dx * 0.012;
    spinVel = dx * 0.012;
  });
  const up = () => { down = false; };
  heroStage.addEventListener('pointerup', up);
  heroStage.addEventListener('pointercancel', up);
}

// ---------- Order chat ----------
const chat = {
  log: $('[data-log]'),
  reply: $('[data-reply]'),
  state: {},
  step: -1,
  timer: 0,
  engaged: false,
};

function bubble(cls, content) {
  const li = document.createElement('li');
  li.className = `msg ${cls}`;
  if (typeof content === 'string') li.textContent = content;
  else li.appendChild(content);
  chat.log.appendChild(li);
  chat.log.scrollTop = chat.log.scrollHeight;
  return li;
}

function baristaSays(text, then) {
  clearTimeout(chat.timer);
  if (reduced) { bubble('msg-barista', text); then && then(); return; }
  const typing = bubble('msg-barista msg-typing', '• • •');
  typing.setAttribute('aria-hidden', 'true');
  chat.timer = setTimeout(() => {
    typing.remove();
    bubble('msg-barista', text);
    then && then();
  }, 520);
}

function clearReply() { chat.reply.replaceChildren(); }

function askStep(i) {
  chat.step = i;
  clearReply();
  if (i < 0) { showSummary(); return; }
  const st = STEPS[i];
  baristaSays(st.ask(chat.state), () => renderOptions(st));
}

function renderOptions(st) {
  clearReply();
  const opts = st.options(chat.state);
  opts.forEach((o) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = o.label;
    b.addEventListener('click', () => {
      chat.engaged = true;
      if (o.input) renderInput(st, o.input, o.label);
      else answer(st, o.label);
    });
    chat.reply.appendChild(b);
  });
  if (st.input) renderInput(st, st.input, null, true);
  else if (chat.engaged) chat.reply.querySelector('button')?.focus({ preventScroll: true });
}

function renderInput(st, spec, fromLabel, keepChips = false) {
  if (!keepChips) clearReply();
  const form = document.createElement('form');
  form.className = 'chat-input';
  const input = document.createElement('input');
  input.type = spec.type;
  input.setAttribute('aria-label', spec.placeholder || fromLabel || st.label);
  if (spec.placeholder) input.placeholder = spec.placeholder;
  if (spec.max && spec.type === 'text') input.maxLength = spec.max;
  if (spec.type === 'number') { input.min = spec.min; input.max = spec.max; input.inputMode = 'numeric'; }
  if (spec.type === 'datetime-local') {
    const d = new Date(Date.now() + 864e5);
    input.min = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T00:00`;
  }
  input.required = true;
  const send = document.createElement('button');
  send.type = 'submit';
  send.className = 'chip chip-solid';
  send.textContent = 'Send';
  const err = document.createElement('p');
  err.className = 'chat-error';
  err.setAttribute('role', 'alert');
  form.append(input, send);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let v = input.value.trim();
    if (!v || !input.checkValidity()) {
      err.textContent = spec.type === 'number' ? `Please enter a number from ${spec.min} to ${spec.max}.` : 'Please fill this in first.';
      if (!err.isConnected) chat.reply.appendChild(err);
      input.focus();
      return;
    }
    if (spec.type === 'time') v = `${spec.prefix || ''}${formatTime(v)}`;
    if (spec.type === 'datetime-local') v = formatDateTime(v);
    answer(st, v);
  });
  chat.reply.appendChild(form);
  if (chat.engaged) input.focus({ preventScroll: true });
}

function answer(st, value) {
  chat.engaged = true;
  chat.state[st.key] = value;
  const wrap = document.createElement('span');
  const text = document.createElement('span');
  text.textContent = value;
  const change = document.createElement('button');
  change.type = 'button';
  change.textContent = 'Change';
  change.setAttribute('aria-label', `Change ${st.label.toLowerCase()}`);
  change.addEventListener('click', () => rewindTo(st));
  wrap.append(text);
  const li = bubble('msg-you', wrap);
  li.appendChild(change);
  li.dataset.key = st.key;
  askStep(nextStep(chat.state));
}

// Go back to a question: drop that answer and everything after it.
function rewindTo(st) {
  const idx = STEPS.indexOf(st);
  STEPS.slice(idx).forEach((s) => delete chat.state[s.key]);
  const mine = $(`.msg-you[data-key="${st.key}"]`, chat.log);
  if (mine) {
    // remove the question before the answer and everything from it on
    let node = mine.previousElementSibling;
    while (node && !node.classList.contains('msg-barista')) node = node.previousElementSibling;
    const from = node || mine;
    while (from.nextElementSibling) from.nextElementSibling.remove();
    from.remove();
  }
  askStep(idx);
}

function showSummary() {
  baristaSays('Here is your order. Send it and the bar will confirm.', () => {
    const box = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = 'Your order';
    const dl = document.createElement('dl');
    summaryRows(chat.state).forEach(([k, v]) => {
      const dt = document.createElement('dt');
      dt.textContent = k;
      const dd = document.createElement('dd');
      dd.textContent = v;
      dl.append(dt, dd);
    });
    box.append(title, dl);
    bubble('msg-summary', box);
    clearReply();
    const wa = document.createElement('a');
    wa.className = 'chip chip-solid';
    wa.href = whatsappLink(chat.state);
    wa.target = '_blank';
    wa.rel = 'noopener';
    wa.textContent = 'Send on WhatsApp';
    const em = document.createElement('a');
    em.className = 'chip';
    em.href = emailLink(chat.state);
    em.textContent = 'Send by email';
    const again = document.createElement('button');
    again.type = 'button';
    again.className = 'chip';
    again.textContent = 'Start over';
    again.addEventListener('click', () => restartChat());
    [wa, em].forEach((a) => { a.style.textDecoration = 'none'; a.style.display = 'inline-flex'; a.style.alignItems = 'center'; });
    chat.reply.append(wa, em, again);
    wa.focus({ preventScroll: true });
  });
}

function restartChat(prefill) {
  clearTimeout(chat.timer);
  chat.state = {};
  chat.log.replaceChildren();
  if (prefill) {
    bubble('msg-barista', STEPS[0].ask(chat.state));
    answer(STEPS[0], prefill);
  } else {
    askStep(0);
  }
}

function setupChat() {
  if (!chat.log || !chat.reply) return;
  restartChat();
  $$('[data-add]').forEach((b) => b.addEventListener('click', () => {
    restartChat(b.dataset.add);
    $('#order').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }));
}

// ---------- 3D ----------
function webglOk() {
  if (reduced) return false;
  const conn = navigator.connection;
  if (conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || ''))) return false;
  if ((navigator.hardwareConcurrency || 4) < 3) return false;
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

async function setupThree() {
  if (!webglOk() || !canvas) return;
  try {
    const mod = await import('./assets/js/scene.min.js');
    three = mod.startScene(canvas, { mobile: window.innerWidth < 760 });
    three.resize(window.innerWidth, window.innerHeight);
    root.classList.add('webgl');
  } catch (err) {
    three = null;
    console.warn('3D scene off:', err);
  }
}

function rectOf(el) {
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height };
}

// ---------- Frame loop ----------
function frame(now) {
  const time = now / 1000;
  const { t, rect } = storyProgress();
  if (live) updateStory(t, time);
  updateRail();
  updateSections();

  if (three) {
    spin += spinVel;
    spinVel *= 0.93;
    const hr = heroStage.getBoundingClientRect();
    const heroVis = clamp(1 - (-hr.top) / (hr.height * 0.95));
    const storyOn = rect.top < window.innerHeight && rect.bottom > 0 && t < 5.95;
    const active = heroVis > 0.01 || (live && storyOn);
    canvas.style.visibility = active ? 'visible' : 'hidden';
    if (active) {
      three.render({
        t: live ? t : -1,
        time,
        heroVis,
        heroRect: heroVis > 0.01 ? rectOf(heroStage) : null,
        flowRect: live && storyOn ? rectOf(flowAnchor) : null,
        spin,
      });
    }
  }
  requestAnimationFrame(frame);
}

function onResize() {
  if (three) three.resize(window.innerWidth, window.innerHeight);
}

async function start() {
  applyContacts();
  setupStory();
  setupCoasters();
  setupViewer();
  setupDrag();
  setupChat();
  window.addEventListener('resize', onResize, { passive: true });
  requestAnimationFrame(frame);
  await setupThree();
}

start();
