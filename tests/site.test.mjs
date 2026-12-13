import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { CONFIG, STEPS, nextStep, buildMessage, whatsappLink, emailLink, formatDateTime, formatTime } from '../assets/js/order.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const html = read('index.html');
const css = read('style.css');
const js = read('script.js');
const SITE = 'https://compass-cafe-tau.vercel.app/';

test('one h1, title and description lengths', () => {
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
  const title = html.match(/<title>([^<]+)<\/title>/)[1].replace(/&amp;/g, '&');
  assert.ok(title.length >= 30 && title.length <= 60, `title length ${title.length}`);
  const desc = html.match(/<meta name="description" content="([^"]+)"/)[1].replace(/&amp;/g, '&');
  assert.ok(desc.length >= 120 && desc.length <= 160, `description length ${desc.length}`);
});

test('canonical and og:url match the live address', () => {
  assert.match(html, new RegExp(`<link rel="canonical" href="${SITE}">`));
  assert.match(html, new RegExp(`<meta property="og:url" content="${SITE}">`));
  assert.match(read('sitemap.xml'), new RegExp(`<loc>${SITE}</loc>`));
});

test('every image has alt, width and height', () => {
  const imgs = html.match(/<img\b[^>]*>/g) || [];
  assert.ok(imgs.length >= 15);
  for (const tag of imgs) {
    assert.match(tag, /\balt="/, tag);
    assert.match(tag, /\bwidth="\d+"/, tag);
    assert.match(tag, /\bheight="\d+"/, tag);
  }
});

test('local files referenced by the page exist', () => {
  const refs = [...html.matchAll(/(?:href|src)="\/([^"#?]+)"/g), ...css.matchAll(/url\("\/([^"]+)"\)/g)].map((m) => m[1]);
  assert.ok(refs.length > 5);
  for (const r of refs) assert.ok(existsSync(join(root, r)), `missing ${r}`);
  assert.ok(existsSync(join(root, 'assets/js/scene.min.js')), 'scene bundle missing, run npm run build:scene');
  assert.ok(existsSync(join(root, 'assets/og.jpg')));
});

test('no placeholder text', () => {
  for (const [name, src] of [['index.html', html], ['script.js', js], ['style.css', css]]) {
    assert.doesNotMatch(src, /lorem ipsum|\bTODO\b|\bFIXME\b|example\.com/i, name);
  }
});

test('contacts are Compass Digital and match CONFIG', () => {
  assert.equal(CONFIG.whatsapp, '94763651998');
  assert.equal(CONFIG.email, 'info@compassdigital.space');
  assert.equal(CONFIG.phone, '+94763651998');
  const wa = [...html.matchAll(/https:\/\/wa\.me\/(\d+)/g)].map((m) => m[1]);
  assert.ok(wa.length >= 2);
  wa.forEach((n) => assert.equal(n, CONFIG.whatsapp));
  const mails = [...html.matchAll(/mailto:([^"?]+)/g)].map((m) => m[1]);
  mails.forEach((m) => assert.equal(m, CONFIG.email));
  assert.doesNotMatch(html, /facebook\.com|instagram\.com|twitter\.com|tiktok\.com/i);
});

test('page says it is a concept and samples are marked', () => {
  assert.match(html, /fictional coffee house/i);
  assert.match(html, /data-sample/);
  assert.match(html, /Sample menu and prices/);
  assert.doesNotMatch(html, /★|\b\d(\.\d)? stars?\b|award-winning|since \d{4}/i);
});

test('JSON-LD parses and describes a concept', () => {
  const raw = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
  const data = JSON.parse(raw);
  const types = data['@graph'].map((n) => n['@type']);
  assert.deepEqual(types.sort(), ['Organization', 'WebSite']);
  assert.match(data['@graph'].find((n) => n['@type'] === 'WebSite').description, /Not a real business/);
});

test('3D start runs last, after every const', () => {
  const lines = js.trim().split('\n');
  assert.equal(lines[lines.length - 1].trim(), 'start();');
  const lastConst = js.lastIndexOf('\nconst ');
  assert.ok(lastConst < js.lastIndexOf('\nstart();'));
  assert.match(js, /import\('\.\/assets\/js\/scene\.min\.js'\)/);
});

test('rail links point at sections that exist', () => {
  const hashes = [...html.matchAll(/data-rail="([a-z]+)"/g)].map((m) => m[1]);
  assert.equal(hashes.length, 11);
  for (const h of hashes) assert.match(html, new RegExp(`id="${h}"`), h);
});

test('chat: milk question only for milk drinks', () => {
  assert.equal(STEPS[nextStep({ drink: 'Espresso', qty: '1' })].key, 'where');
  assert.equal(STEPS[nextStep({ drink: 'Flat white', qty: '2' })].key, 'milk');
  assert.equal(nextStep({ drink: 'Espresso', qty: '1', where: 'Pickup', when: 'In 30 minutes', name: 'Asha' }), -1);
});

test('chat: message and links', () => {
  const s = { drink: 'Flat white', qty: '2', milk: 'Oat milk', where: 'Table for 2', when: 'In 30 minutes', name: 'Asha & Ravi' };
  const msg = buildMessage(s);
  assert.match(msg, /Order: 2 × Flat white, oat milk/);
  assert.match(msg, /nothing is paid here/);
  assert.ok(whatsappLink(s).startsWith('https://wa.me/94763651998?text='));
  assert.equal(decodeURIComponent(whatsappLink(s).split('?text=')[1]), msg);
  assert.ok(emailLink(s).startsWith('mailto:info@compassdigital.space?subject='));
  assert.doesNotMatch(emailLink(s), /&body=[^&]*&[^b]/);
  assert.equal(formatTime('14:05'), '2:05 PM');
  assert.equal(formatDateTime('2026-12-20T09:30'), 'Sun 20 Dec, 9:30 AM');
});

test('3D world builds and updates without a GPU', async () => {
  const { buildWorld } = await import('../src/scene.js');
  const ctx = new Proxy({}, { get: (t, k) => (k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
  const world = buildWorld((w, h) => ({ width: w, height: h, getContext: () => ctx }));
  for (const t of [-1, 0, 1.5, 2.5, 3.5, 4.5, 5, 5.9]) {
    world.update({ t, time: t, heroVis: 0.5, hero: { x: 1, y: 0, s: 3 }, flowA: { x: -1, y: 0, s: 2 }, spin: 0 });
  }
  assert.ok(world.scene.children.length > 3);
});
