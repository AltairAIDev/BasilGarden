// A share card: a picture of a flower and how it's doing, drawn on a canvas so it can be posted to social media.
// The flower is the same painting the game shows (art.js); the rest is a painted sky, a picket fence, the lawn and a
// paper label underneath with the flower's name, its stage and a few numbers. Two sizes: a 4:5 post and a 9:16 story.
import { KINDS, STAGE, HOUR, growthAt, stageOf, extrasOf, hydrated, rateOf, progress, today, yesterday, TRAITS, prismatic } from './game.js';
import { art } from './art.js';

export const SIZES = {
  post: { w: 1080, h: 1350, name: 'Post', ratio: '4:5' },
  story: { w: 1080, h: 1920, name: 'Story', ratio: '9:16' }
};

const INK = '#2f2a20', SOFT = '#6c6553', CREAM = '#fbf4e3', LINE = 'rgba(84,64,34,.2)';
const HAND = '"Gaegu", "Patrick Hand", cursive';
const BODY = '"Patrick Hand", "Comic Sans MS", cursive';
const RAINBOW = ['#efb0a8', '#f2d07a', '#b8d6a2', '#a9cfdc', '#c3b2e0'];

/** Everything the card says about a flower. */
export function cardFacts(p, now = Date.now(), loves = 0) {
  const k = KINDS[p.kind] || KINDS.daisy;
  const g = growthAt(p, now, loves), s = stageOf(g), ex = extrasOf(g);
  const pr = progress(g, rateOf(p, loves) || 1);
  return {
    k, s, ex,
    stage: STAGE[s],
    pct: s < 5 ? Math.floor(Math.max(0, Math.min(1, pr.pct)) * 100) : null,
    dry: s > 0 && !hydrated(p, now),
    age: Math.max(0, Math.floor((now - p.born) / (24 * HOUR))),
    streak: p.day === today() || p.day === yesterday() ? p.streak : 0,
    traits: p.up.mut.filter(id => Object.hasOwn(TRAITS, id)).map(id => TRAITS[id].name),
    prism: s > 0 && prismatic(p)
  };
}

/** The words that go with the picture when it's shared. */
export function shareText(p, mine, now = Date.now(), loves = 0) {
  const f = cardFacts(p, now, loves);
  const who = mine ? `My ${f.k.label.toLowerCase()} ${p.name}` : `${p.name}, ${p.keeper}'s ${f.k.label.toLowerCase()},`;
  const where = f.s >= 5 ? 'is in full bloom' : `is a ${f.stage.toLowerCase()} now`;
  const streak = mine && f.streak > 1 ? ` ${f.streak} days of watering in a row.` : '';
  return `${who} ${where} in Basil Garden.${streak}`;
}

export const fileName = p => `basil-garden-${String(p.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'flower'}.png`;

// ---- little drawing helpers ----
const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
const rgba = (h, a) => `rgba(${hex(h).join(',')},${a})`;
// the same card for the same flower: grass tufts and grain come from a seeded random
function seeded(str) {
  let x = 2166136261;
  for (const ch of String(str)) x = Math.imul(x ^ ch.charCodeAt(0), 16777619);
  return () => { x = Math.imul(x ^ (x >>> 15), 2246822507) ^ Math.imul(x ^ (x >>> 13), 3266489909); return ((x ^= x >>> 16) >>> 0) / 4294967296; };
}
function rr(x, X, y, w, h, r) {
  x.beginPath();
  x.moveTo(X + r, y); x.arcTo(X + w, y, X + w, y + h, r); x.arcTo(X + w, y + h, X, y + h, r);
  x.arcTo(X, y + h, X, y, r); x.arcTo(X, y, X + w, y, r); x.closePath();
}
const font = (x, size, hand, bold) => { x.font = `${bold ? 700 : 400} ${size}px ${hand ? HAND : BODY}`; };
// the biggest size up to `max` at which the text fits `w`
function fit(x, text, w, max, min, hand, bold) {
  let size = max;
  for (; size > min; size -= 2) { font(x, size, hand, bold); if (x.measureText(text).width <= w) return size; }
  font(x, min, hand, bold);
  return min;
}
// cut the text short with an ellipsis so it fits `w` at the current font
function clip(x, text, w) {
  if (x.measureText(text).width <= w) return text;
  let t = text;
  while (t.length > 1 && x.measureText(`${t}…`).width > w) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

function loadSvg(svg, w, h) {
  const src = svg.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" `);
  return new Promise((ok, no) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => no(new Error('The flower picture could not be drawn.'));
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(src)}`;
  });
}

// a pill with text in it; returns its width
function pill(x, X, y, text, bg, color = INK, h = 66) {
  font(x, 40, true, true);
  const w = x.measureText(text).width + 52;
  rr(x, X, y, w, h, h / 2);
  x.fillStyle = bg; x.fill();
  x.strokeStyle = 'rgba(90,60,10,.22)'; x.lineWidth = 2; x.stroke();
  // a sheen of light from above
  const sh = x.createLinearGradient(0, y, 0, y + h);
  sh.addColorStop(0, 'rgba(255,255,255,.35)'); sh.addColorStop(.55, 'rgba(255,255,255,0)');
  x.fillStyle = sh; x.fill();
  x.fillStyle = color; x.textBaseline = 'middle';
  x.fillText(text, X + 26, y + h / 2 + 2);
  x.textBaseline = 'alphabetic';
  return w;
}
const rainbow = (x, X, w) => {
  const gr = x.createLinearGradient(X, 0, X + w, 0);
  RAINBOW.forEach((c, i) => gr.addColorStop(i / (RAINBOW.length - 1), c));
  return gr;
};

function sky(x, W, horizon, petal, rnd) {
  const gr = x.createLinearGradient(0, 0, 0, horizon);
  gr.addColorStop(0, '#bcd9d6'); gr.addColorStop(.55, '#e9eed8'); gr.addColorStop(1, '#f9ecc9');
  x.fillStyle = gr; x.fillRect(0, 0, W, horizon + 40);
  // the sun, low and warm
  const sun = x.createRadialGradient(W * .82, horizon * .2, 0, W * .82, horizon * .2, 260);
  sun.addColorStop(0, 'rgba(255,248,220,.95)'); sun.addColorStop(.3, 'rgba(255,240,195,.55)'); sun.addColorStop(1, 'rgba(255,240,195,0)');
  x.fillStyle = sun; x.fillRect(0, 0, W, horizon);
  // soft clouds
  x.fillStyle = 'rgba(255,255,255,.6)';
  for (const [cx, cy, s] of [[.18, .16, 1], [.52, .09, .7], [.9, .4, .8]]) {
    const X = cx * W, Y = cy * horizon;
    for (const [dx, dy, r] of [[-70, 10, 46], [-20, -12, 62], [42, 4, 50], [86, 18, 34]]) { x.beginPath(); x.arc(X + dx * s, Y + dy * s, r * s, 0, 7); x.fill(); }
  }
  // a few floating petals in the flower's colour
  for (let i = 0; i < 9; i++) {
    const X = rnd() * W, Y = rnd() * horizon * .8, a = rnd() * Math.PI;
    x.save(); x.translate(X, Y); x.rotate(a);
    x.fillStyle = rgba(petal, .35 + rnd() * .3);
    x.beginPath(); x.ellipse(0, 0, 9, 16, 0, 0, 7); x.fill();
    x.restore();
  }
}

function fence(x, W, horizon) {
  const top = horizon - 170, pw = 38, gap = 20;
  x.save();
  x.globalAlpha = .9;
  x.fillStyle = '#f6efdf'; x.strokeStyle = 'rgba(84,64,34,.22)'; x.lineWidth = 2;
  for (const y of [top + 50, top + 118]) { x.fillRect(0, y, W, 18); x.strokeRect(-2, y, W + 4, 18); }
  for (let X = -10; X < W; X += pw + gap) {
    x.beginPath();
    x.moveTo(X, horizon); x.lineTo(X, top + 22); x.lineTo(X + pw / 2, top); x.lineTo(X + pw, top + 22); x.lineTo(X + pw, horizon); x.closePath();
    x.fillStyle = '#f8f2e4'; x.fill(); x.stroke();
    x.fillStyle = 'rgba(120,100,70,.12)'; x.fillRect(X + pw * .62, top + 18, pw * .38, horizon - top - 18);
  }
  x.restore();
}

function lawn(x, W, H, horizon, rnd) {
  x.beginPath();
  x.moveTo(0, horizon + 6);
  for (let X = 0; X <= W; X += 120) x.quadraticCurveTo(X + 60, horizon - 14 + rnd() * 10, X + 120, horizon + 4 + rnd() * 6);
  x.lineTo(W, H); x.lineTo(0, H); x.closePath();
  const gr = x.createLinearGradient(0, horizon - 20, 0, H);
  gr.addColorStop(0, '#8dbb68'); gr.addColorStop(.25, '#6f9f52'); gr.addColorStop(1, '#4f7d3c');
  x.fillStyle = gr; x.fill();
  // grass tufts
  x.strokeStyle = 'rgba(52,90,40,.55)'; x.lineWidth = 3; x.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    const X = rnd() * W, Y = horizon + 14 + rnd() * (H - horizon);
    x.beginPath();
    for (const d of [-7, 0, 7]) { x.moveTo(X, Y); x.quadraticCurveTo(X + d * .4, Y - 9, X + d, Y - 16 - rnd() * 6); }
    x.stroke();
  }
}

// the pot's shadow and a glow of the flower's colour behind it
function glow(x, cx, cy, r, petal) {
  const gr = x.createRadialGradient(cx, cy, 0, cx, cy, r);
  gr.addColorStop(0, rgba(petal, .42)); gr.addColorStop(.5, rgba(petal, .16)); gr.addColorStop(1, rgba(petal, 0));
  x.fillStyle = gr; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
}

function grain(x, W, H, rnd) {
  for (let i = 0; i < 9000; i++) {
    x.fillStyle = rnd() < .5 ? 'rgba(60,40,10,.05)' : 'rgba(255,255,255,.07)';
    x.fillRect(rnd() * W, rnd() * H, 2, 2);
  }
}

// a tiny five-petal flower, for the brand mark
function mark(x, cx, cy, r, petal) {
  x.fillStyle = petal; x.strokeStyle = 'rgba(52,38,22,.35)'; x.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5 - Math.PI / 2;
    x.beginPath(); x.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, r * .72, 0, 7); x.fill(); x.stroke();
  }
  x.fillStyle = '#f2c45c'; x.beginPath(); x.arc(cx, cy, r * .6, 0, 7); x.fill(); x.stroke();
}

/** Draw the card. Resolves to a canvas. */
export async function drawCard(p, { now = Date.now(), loves = 0, size = 'post' } = {}) {
  const { w: W, h: H } = SIZES[size] || SIZES.post;
  // canvas text only uses a web font once it has loaded
  if (document.fonts?.load) await Promise.all([`700 100px Gaegu`, `400 40px "Patrick Hand"`].map(f => document.fonts.load(f).catch(() => {})));
  const f = cardFacts(p, now, loves);
  const petal = f.k.petal;
  const rnd = seeded(`${p.id}|${p.name}`);

  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const x = cv.getContext('2d');

  // the label's height depends on whether there are traits to list
  const PAD = 56, M = 52;
  const PH = 676 + (f.traits.length ? 60 : 0);
  const py = H - M - PH, horizon = py - 26;

  sky(x, W, horizon, petal, rnd);
  fence(x, W, horizon);
  lawn(x, W, H, horizon, rnd);

  // the flower in its pot, standing on the lawn (its foot is .95 of the way down the 260-tall picture)
  const fh = Math.min(860, (horizon - (size === 'story' ? 330 : 30)) / .95), fw = fh * 200 / 260;
  const fx = (W - fw) / 2, fy = horizon + 16 - fh * .95;
  glow(x, W / 2, fy + fh * .36, fw * .78, petal);
  const img = await loadSvg(art(p, now, loves), Math.round(fw), Math.round(fh));
  x.drawImage(img, fx, fy, fw, fh);

  // a story has room for the name of the garden above the flower
  if (size === 'story') {
    x.textAlign = 'center';
    font(x, 46, false, false); x.fillStyle = rgba(INK, .7);
    x.fillText('a flower from', W / 2, 150);
    font(x, 104, true, true); x.fillStyle = INK;
    x.fillText('Basil Garden', W / 2, 250);
    x.textAlign = 'left';
  }

  // the paper label
  x.save();
  x.shadowColor = 'rgba(30,22,8,.35)'; x.shadowBlur = 50; x.shadowOffsetY = 18;
  rr(x, M, py, W - M * 2, PH, 44);
  x.fillStyle = CREAM; x.fill();
  x.restore();
  rr(x, M, py, W - M * 2, PH, 44);
  x.strokeStyle = LINE; x.lineWidth = 3; x.stroke();
  // a strip of the flower's colour along the top
  x.save(); rr(x, M, py, W - M * 2, PH, 44); x.clip();
  x.fillStyle = f.prism ? rainbow(x, M, W - M * 2) : mix(petal, CREAM, .25); x.fillRect(M, py, W - M * 2, 14);
  x.restore();

  const L = M + PAD, IW = W - (M + PAD) * 2;
  let y = py + 74;

  // what kind of flower, and what it means
  fit(x, `${f.k.label} · means "${f.k.mean}"`, IW, 36, 26);
  x.fillStyle = SOFT;
  x.fillText(`${f.k.label} · means "${f.k.mean}"`, L, y);
  y += 112;

  // its name
  fit(x, p.name, IW, 124, 60, true, true);
  x.fillStyle = INK;
  x.fillText(p.name, L, y);
  y += 58;

  font(x, 36); x.fillStyle = SOFT;
  x.fillText(clip(x, `grown by ${p.keeper}`, IW), L, y);
  y += 40;

  // stage, and a couple of badges
  let X = L;
  const stageText = f.s >= 5 ? (f.ex ? `Full bloom +${f.ex}` : 'Full bloom') : `${f.stage} · ${f.pct}%`;
  font(x, 40, true, true);
  const sw = x.measureText(stageText).width + 52;
  X += pill(x, X, y, stageText, f.s >= 5 ? rainbow(x, X, sw) : '#b4d29c', '#2a2418') + 14;
  if (f.prism) X += pill(x, X, y, 'Prismatic', rainbow(x, X, 260), '#2a2418') + 14;
  if (f.dry) pill(x, X, y, 'Thirsty', '#e6dccb', SOFT);
  y += 66 + 40;

  // a few numbers
  x.strokeStyle = LINE; x.lineWidth = 2;
  x.setLineDash([10, 10]); x.beginPath(); x.moveTo(L, y); x.lineTo(L + IW, y); x.stroke(); x.setLineDash([]);
  y += 54;
  const stats = [
    ['Age', f.age, f.age === 1 ? 'day' : 'days'],
    ['Streak', f.streak, f.streak === 1 ? 'day' : 'days'],
    ['Petals', Math.floor(p.petals).toLocaleString(), ''],
    ['Traits', f.traits.length, '']
  ];
  const cw = IW / stats.length;
  stats.forEach(([label, val, unit], i) => {
    const cx = L + i * cw;
    font(x, 30); x.fillStyle = SOFT; x.fillText(label, cx, y);
    fit(x, String(val), cw - (unit ? 70 : 16), 70, 40, true, true);
    x.fillStyle = INK; x.fillText(String(val), cx, y + 72);
    if (unit) { const vw = x.measureText(String(val)).width; font(x, 30); x.fillStyle = SOFT; x.fillText(unit, cx + vw + 8, y + 72); }
  });
  y += 128;

  if (f.traits.length) {
    font(x, 34); x.fillStyle = SOFT;
    x.fillText(clip(x, `Traits: ${f.traits.join(' · ')}`, IW), L, y);
  }

  // the footer: the garden's mark on the left, the date on the right
  const fy2 = py + PH - 48;
  x.strokeStyle = LINE; x.lineWidth = 2;
  x.beginPath(); x.moveTo(L, fy2 - 56); x.lineTo(L + IW, fy2 - 56); x.stroke();
  mark(x, L + 18, fy2 - 13, 11, petal);
  font(x, 42, true, true); x.fillStyle = INK;
  x.fillText('Basil Garden', L + 48, fy2);
  font(x, 30); x.fillStyle = SOFT; x.textAlign = 'right';
  x.fillText(new Date(now).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }), L + IW, fy2);
  x.textAlign = 'left';

  grain(x, W, H, rnd);
  return cv;
}

export const toBlob = cv => new Promise((ok, no) => cv.toBlob(b => (b ? ok(b) : no(new Error('The card could not be saved.'))), 'image/png'));
