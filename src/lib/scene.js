/* The garden backdrop, painted with brushstrokes on canvas: a living sky, a far tree line, a hedge behind a white
   picket fence, and flower bushes leaning in from both edges.
   The sky follows the visitor's own clock through the whole day (see "the sky through the day"): a pink dawn, a clear
   blue noon, a golden hour, a fiery sunset, a violet dusk, then a deep night with the Milky Way and the moon in its
   real phase. The sun and moon cross the sky, the clouds catch their light, and the garden below is tinted to match.
   The garden itself has two palettes: day is sunlit greens with marigolds, night is a violet dusk with teal shadows.
   Four canvases: `sky` (repainted every minute), `cloud` (the clouds, which drift), `far` (the still garden) and
   `near` (the edge bushes, which sway in the breeze; see "painted backdrop" in app.css). The garden is painted once
   per palette from a fixed seed, kept untinted, and only re-tinted as the hours pass. The light that moves (motes,
   rays, petals, butterflies, stars, fireflies) is a light SVG layer, `motionSVG`. All artwork is drawn in code for
   Basil Garden.
   The garden is a panorama all the way round the pot, and the sky goes on overhead: the camera in Scene.svelte turns
   to look at any part of it. The front, the view the page opens on, is x 0..W as it always was; the panorama is PW
   wide from X0, so its seam is straight behind, and every brushstroke that crosses the seam is painted again on the
   other side so the two ends join. Above, the sky carries on past y 0 up to SKY_TOP. */
export const W = 1600, H = 900;
export const PW = 3200, X0 = (W - PW) / 2;
export const SKY_TOP = -420;
/** The band of the panorama each canvas holds, [x, y, width, height] in logical px: the far garden and the near
    bushes only fill the bottom, and the near bushes only frame the front. */
export const BANDS = { sky: [X0, SKY_TOP, PW, 700 - SKY_TOP], far: [X0, 500, PW, H - 500], near: [-300, 460, 2200, H - 460] };
const TAU = Math.PI * 2;

let seed = 1, ctx;
// painting the panorama: a mark that crosses its seam is drawn a second time, a whole turn over
let wrap = false;
const ONCE = [0], WRAP_L = [0, PW], WRAP_R = [0, -PW];
const seams = (x, reach) => !wrap ? ONCE : x - reach < X0 ? WRAP_L : x + reach > X0 + PW ? WRAP_R : ONCE;
/** sin(x / L + ph), with its wavelength nudged so a whole number of waves goes round the panorama */
const wave = (x, L, ph = 0) => Math.sin(x * Math.max(1, Math.round(PW / (TAU * L))) * TAU / PW + ph);
const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const R = (a, b) => a + rnd() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hsl = ([h, s, l], a = 1) => `hsla(${h.toFixed(1)},${s.toFixed(1)}%,${l.toFixed(1)}%,${a})`;
const jit = ([h, s, l], dh = 6, ds = 6, dl = 6) => [h + R(-dh, dh), clamp(s + R(-ds, ds), 0, 100), clamp(l + R(-dl, dl), 0, 100)];
const paint = (c, a) => { ctx.fillStyle = typeof c === 'string' ? c : hsl(c, a); };

/** One tapered brushstroke from (x, y), `len` long, `w` wide at its belly, slightly bent. */
function stroke(x, y, len, w, ang, col, a = 1, bend = R(-.3, .3)) {
  const dx = Math.cos(ang) * len, dy = Math.sin(ang) * len, nx = -Math.sin(ang), ny = Math.cos(ang);
  const mx = x + dx / 2 + nx * bend * len, my = y + dy / 2 + ny * bend * len;
  paint(col, a);
  for (const o of seams(x, len * 1.4 + w)) {
    ctx.beginPath();
    ctx.moveTo(x + o, y);
    ctx.quadraticCurveTo(mx + o + nx * w, my + ny * w, x + o + dx, y + dy);
    ctx.quadraticCurveTo(mx + o - nx * w, my - ny * w, x + o, y);
    ctx.fill();
  }
}
/** A soft irregular blob of paint. */
function dab(x, y, r, col, a = 1, sq = 1) {
  const n = 7, rot = R(0, 6.283), p = [];
  for (let i = 0; i < n; i++) { const t = rot + i / n * 6.283, rr = r * R(.72, 1.14); p.push([x + Math.cos(t) * rr, y + Math.sin(t) * rr * sq]); }
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  paint(col, a);
  for (const o of seams(x, r * 1.2)) {
    ctx.beginPath();
    let m = mid(p[n - 1], p[0]); ctx.moveTo(m[0] + o, m[1]);
    for (let i = 0; i < n; i++) { m = mid(p[i], p[(i + 1) % n]); ctx.quadraticCurveTo(p[i][0] + o, p[i][1], m[0] + o, m[1]); }
    ctx.fill();
  }
}

// ---- palettes ----
const DAY = {
  light: [.6, -.8],
  far: [158, 18, 60], far2: [150, 22, 50],
  g: { d: [138, 44, 14], m: [114, 38, 27], l: [90, 44, 42], h: [74, 60, 62], t: [168, 34, 32] },
  hedge: { d: [140, 46, 12], m: [124, 40, 22], l: [100, 40, 36], h: [80, 52, 54], t: [170, 34, 28] },
  fern: [92, 24, 70],
  fence: [44, 42, 93], fenceSh: [214, 16, 68], fenceLit: [46, 80, 97],
  lawn: [100, 34, 42], blades: [[104, 40, 24], [100, 36, 33], [92, 38, 44], [80, 50, 56]],
  mari: [[16, 78, 38], [26, 90, 51], [38, 96, 61], [48, 100, 77]],
  rose: [[356, 62, 38], [6, 74, 54], [16, 84, 68], [28, 90, 82]],
  white: [[220, 18, 72], [44, 45, 93]], pink: [[340, 40, 60], [345, 62, 80]], yellow: [[44, 80, 50], [50, 96, 66]],
  sunf: [[34, 82, 40], [43, 94, 52], [48, 98, 64], [52, 100, 80]], disc: [24, 48, 20],
  dot: [44, 90, 58]
};
const NIGHT = {
  light: [.15, -1],
  far: [232, 26, 24], far2: [222, 30, 18],
  g: { d: [198, 54, 5], m: [188, 40, 11], l: [174, 30, 20], h: [158, 34, 34], t: [200, 40, 17] },
  hedge: { d: [200, 54, 5], m: [192, 40, 10], l: [178, 30, 17], h: [312, 22, 40], t: [205, 40, 15] },
  fern: [170, 22, 38],
  fence: [256, 18, 66], fenceSh: [252, 26, 36], fenceLit: [320, 40, 82],
  lawn: [170, 40, 15], blades: [[178, 48, 7], [172, 42, 11], [166, 36, 17], [158, 34, 25]],
  mari: [[18, 52, 26], [26, 64, 40], [36, 76, 54], [44, 88, 70]],
  rose: [[346, 40, 26], [352, 46, 40], [0, 54, 55], [10, 60, 70]],
  white: [[236, 22, 46], [228, 30, 80]], pink: [[316, 26, 40], [322, 40, 66]], yellow: [[42, 50, 40], [48, 80, 64]],
  sunf: [[34, 44, 24], [40, 56, 36], [44, 68, 50], [48, 82, 66]], disc: [20, 30, 12],
  dot: [48, 90, 70]
};

// ---- painters ----

/** A mass of foliage: overlapping blobs [x, y, r] filled with leaf strokes, lit from `P.light`. */
function foliage(blobs, g, P, n, len = [10, 26], w = [2.4, 5.5]) {
  const [lx, ly] = P.light;
  const area = blobs.map(b => b[2] * b[2]), sum = area.reduce((a, b) => a + b, 0);
  const pickBlob = () => { let t = rnd() * sum; for (let i = 0; i < blobs.length; i++) if ((t -= area[i]) <= 0) return blobs[i]; return blobs[0]; };
  // solid underpainting so no sky shows through the middle
  for (const [x, y, r] of blobs) {
    for (let i = 0; i < r * r / 70; i++) { const a = R(0, 6.283), d = Math.sqrt(rnd()) * r * .85; dab(x + Math.cos(a) * d, y + Math.sin(a) * d, R(r * .14, r * .3), jit(g.d, 4, 6, 3)); }
  }
  const layers = [[g.d, .34, -2], [g.t, .12, -.5], [g.m, .3, -.45], [g.l, .17, .15], [g.h, .07, .55]];
  for (const [col, frac, thr] of layers) {
    for (let i = 0; i < n * frac; i++) {
      const [x, y, r] = pickBlob(), a = R(0, 6.283), d = Math.sqrt(rnd()) * r * 1.04;
      const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
      const lit = ((px - x) * lx + (py - y) * ly) / r + R(-.3, .3);
      if (lit < thr) continue;
      const out = Math.atan2(py - y, px - x), ang = out * .55 + (-Math.PI / 2) * .45 + R(-.7, .7);
      stroke(px, py, R(len[0], len[1]), R(w[0], w[1]), ang, jit(col, 5, 7, 5));
    }
  }
}
/** A pale fern frond, like the ones that catch the light at the edge of a bed. */
function fern(x, y, len, ang, col, a = .9) {
  const steps = 11;
  stroke(x, y, len, 1.6, ang, jit(col, 3, 4, 4), a, R(-.12, .12));
  for (let i = 1; i < steps; i++) {
    const t = i / steps, px = x + Math.cos(ang) * len * t, py = y + Math.sin(ang) * len * t, l = len * .28 * (1 - t * .8);
    stroke(px, py, l, l * .22, ang - 1.05 + R(-.15, .15), jit(col, 4, 6, 6), a);
    stroke(px, py, l, l * .22, ang + 1.05 + R(-.15, .15), jit(col, 4, 6, 6), a);
  }
}
/** A ruffled round bloom (marigold, rose) from a four-step colour ramp: shadow, body, light, highlight. */
function bloom(x, y, r, ramp, lx = .6, ly = -.8) {
  dab(x + r * .12, y + r * .18, r * 1.05, jit(ramp[0], 4, 5, 4), .95);
  for (let i = 0; i < 9; i++) dab(x + R(-.48, .48) * r, y + R(-.42, .42) * r, R(.32, .52) * r, jit(ramp[1], 5, 6, 6));
  for (let i = 0; i < 8; i++) { const a = R(0, 6.283); stroke(x + Math.cos(a) * r * .5, y + Math.sin(a) * r * .5, r * R(.35, .6), r * .16, a, jit(ramp[1], 5, 6, 7)); }
  for (let i = 0; i < 6; i++) dab(x + lx * r * R(.1, .5) + R(-.25, .25) * r, y + ly * r * R(.1, .45) + R(-.2, .2) * r, R(.16, .3) * r, jit(ramp[2], 5, 6, 6));
  for (let i = 0; i < 3; i++) dab(x + lx * r * R(.25, .55), y + ly * r * R(.2, .5), R(.07, .14) * r, jit(ramp[3], 4, 4, 4));
  for (let i = 0; i < 3; i++) dab(x + R(-.15, .2) * r, y + R(-.1, .2) * r, R(.06, .12) * r, jit(ramp[0], 4, 6, 4), .8);
}
/** A small five-petalled blossom (white, pink, yellow). */
function blossom(x, y, r, [sh, body], center) {
  const rot = R(0, 6.283);
  for (let i = 0; i < 5; i++) { const a = rot + i * 1.2566; stroke(x + Math.cos(a) * r * .15 + .8, y + Math.sin(a) * r * .15 + 1, r, r * .42, a, jit(sh, 4, 5, 4), .7); }
  for (let i = 0; i < 5; i++) { const a = rot + i * 1.2566; stroke(x + Math.cos(a) * r * .1, y + Math.sin(a) * r * .1, r * .95, r * .4, a, jit(body, 4, 5, 4)); }
  dab(x, y, r * .26, jit(center, 4, 5, 4));
}
/** Grass blades along a band, base at `y0`..`y1`. */
function blades(x0, x1, y0, y1, n, cols, h = [10, 26], w = [1.4, 3]) {
  for (let i = 0; i < n; i++) {
    const t = rnd(), col = cols[Math.min(cols.length - 1, Math.floor(Math.pow(rnd(), 1 - t * .6) * cols.length))];
    stroke(R(x0, x1), R(y0, y1), R(h[0], h[1]), R(w[0], w[1]), -Math.PI / 2 + R(-.45, .45), jit(col, 4, 6, 5));
  }
}
/** A low bush of leaves dotted with flowers, sitting on the ground at (x, y). */
function clump(x, y, r, P, flowers, k = 1) {
  const blobs = Array.from({ length: 4 }, () => [x + R(-r, r) * .8, y - R(.25, .7) * r, r * R(.45, .7)]);
  foliage(blobs, P.g, P, r * r * .09, [8, 18], [2, 4.2]);
  for (let i = 0; i < flowers.n; i++) {
    const [bx, by, br] = blobs[Math.floor(rnd() * blobs.length)], a = R(-Math.PI, 0), d = R(.2, .9) * br;
    const fx = bx + Math.cos(a) * d, fy = by + Math.sin(a) * d;
    if (flowers.kind === 'mari') bloom(fx, fy, R(7, 12) * k, P.mari, ...P.light);
    else if (flowers.kind === 'rose') bloom(fx, fy, R(6, 10) * k, P.rose, ...P.light);
    else blossom(fx, fy, R(4, 7) * k, P[flowers.kind], P.yellow[1]);
  }
}

// ---- the sky through the day ----
// Key moments of the day, by the hour. Between two of them every colour blends smoothly, in RGB, so a blue noon turns
// to an orange sunset through warm greys rather than through green.
//   top / mid / low   the sky from straight overhead down to the horizon
//   glow              the colour and strength [r, g, b, a] of the light around the sun (or where it just set)
//   lit / body / shade the clouds' sunny side, middle and underside
//   stars             how many stars show, 0..1
//   tint              the garden below is multiplied by this colour, `a` of the way: dawn pink, golden hour, deep night
//   rays              how strongly the sunbeams show
const K = (h, top, mid, low, glow, lit, body, shade, stars, tint, rays) => ({ h, top, mid, low, glow, lit, body, shade, stars, tint, rays });
const KEYS = [
  K(0,    [8, 12, 34],    [18, 26, 62],    [44, 48, 96],    [150, 160, 230, .15], [140, 146, 190], [70, 76, 120],   [54, 58, 98],   1,   [60, 80, 170, .2],   0),   // midnight
  K(4.5,  [14, 18, 48],   [40, 40, 92],    [104, 78, 134],  [210, 150, 200, .25], [172, 146, 192], [94, 88, 136],   [68, 64, 106],  .75, [80, 80, 170, .12],  0),   // before dawn
  K(5.75, [44, 66, 124],  [164, 134, 184], [255, 176, 144], [255, 190, 150, .75], [255, 196, 176], [176, 144, 184], [104, 94, 144], .12, [255, 170, 170, .2], .35), // dawn
  K(7,    [92, 150, 212], [164, 206, 234], [255, 228, 192], [255, 236, 200, .85], [255, 248, 236], [236, 232, 238], [178, 188, 212], 0,  [255, 222, 186, .08], 1),   // morning
  K(12,   [62, 136, 222], [128, 190, 238], [212, 236, 246], [255, 252, 236, .7],  [255, 255, 255], [244, 246, 250], [188, 200, 224], 0,  [255, 255, 255, 0],  .6),  // noon
  K(16,   [70, 138, 212], [146, 196, 234], [248, 232, 202], [255, 240, 200, .8],  [255, 250, 236], [238, 236, 238], [182, 188, 210], 0,  [255, 226, 180, .07], .9),  // afternoon
  K(18,   [78, 118, 190], [234, 188, 150], [255, 172, 92],  [255, 190, 110, 1],   [255, 214, 150], [236, 190, 170], [150, 128, 160], 0,  [255, 176, 100, .22], 1),   // golden hour
  K(19,   [50, 54, 120],  [212, 110, 130], [255, 128, 70],  [255, 140, 80, 1],    [255, 172, 112], [204, 122, 142], [100, 80, 132], .05, [255, 130, 100, .3], .45), // sunset
  K(20,   [26, 28, 74],   [94, 62, 126],   [210, 112, 132], [240, 140, 150, .5],  [200, 128, 158], [110, 82, 132],  [74, 58, 106],  .55, [255, 255, 255, 0],  0),   // dusk
  K(21.5, [10, 14, 40],   [28, 32, 78],    [72, 62, 118],   [170, 150, 220, .2],  [146, 146, 192], [74, 78, 122],   [56, 58, 100],  1,   [60, 80, 170, .2],   0)    // night
];
export const SQUASH = .82;
const HZ = 640;                      // where the sky meets the far trees: the sun and moon set behind them
export const DAY_FROM = 5.5, NIGHT_FROM = 19.75;   // when the garden's day and night palettes take over
const lerp = (a, b, t) => typeof a === 'number' ? a + (b - a) * t : a.map((v, i) => lerp(v, b[i], t));
const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const jitC = (c, d) => [0, 1, 2].map(i => clamp(c[i] + R(-d, d), 0, 255));

/** How far through its cycle the moon is today: 0 new, .25 first quarter, .5 full, .75 last quarter. */
export const moonPhase = (when = Date.now()) => ((((when / 864e5 - 10962.76) / 29.530588853) % 1) + 1) % 1;

/** Everything the sky needs at a given hour (0..24, fractions allowed). */
export function skyAt(hour, when = Date.now()) {
  const h = ((hour % 24) + 24) % 24;
  let i = KEYS.length - 1;
  while (i > 0 && KEYS[i].h > h) i--;
  const a = KEYS[i], b = KEYS[(i + 1) % KEYS.length], span = (b.h - a.h + 24) % 24 || 24;
  let t = (h - a.h) / span;
  t = t * t * (3 - 2 * t);
  const S = {};
  for (const key in a) if (key !== 'h') S[key] = lerp(a[key], b[key], t);
  // the sun rises at 6:00 and sets at 19:24; the moon crosses the night from 19:00 to 6:30, both low and to the south
  const arc = (p, lift) => [340 + p * 920, HZ + 30 - Math.sin(p * Math.PI) * lift];
  const sp = (h - 6) / 13.4, mp = ((h - 19 + 24) % 24) / 11.5;
  S.sun = arc(sp, 330);
  S.sunUp = sp > -.06 && sp < 1.06;
  S.moon = arc(mp, 290);
  S.moonUp = mp < 1.06;
  const g = arc(clamp(sp, -.03, 1.03), 330);
  S.glowAt = [g[0], Math.min(g[1], HZ)];
  S.lightAt = sp > -.1 && sp < 1.1 ? S.glowAt : S.moonUp ? S.moon : S.glowAt;
  S.phase = moonPhase(when);
  S.night = h >= NIGHT_FROM || h < DAY_FROM;
  S.hour = h;
  return S;
}

// ---- the sky during a garden event (events.js) ----
// Everyone sees an event at the same moment, whatever their own clock says, so the sky gives way to it: Starfall,
// the northern lights and a moonlit night bring a night sky even at noon (deep enough for the stars to show), rain
// and snow bring a low grey overcast that hides the sun. Anything else leaves the sky as the hour has it.
const SKY_KEYS = ['top', 'mid', 'low', 'glow', 'lit', 'body', 'shade'];
const OVERCAST = { top: [104, 116, 132], mid: [140, 150, 164], low: [172, 180, 190], glow: [214, 220, 230, .2], lit: [192, 198, 208], body: [146, 154, 166], shade: [100, 108, 122] };
const SNOWY = { top: [164, 176, 194], mid: [198, 206, 220], low: [226, 232, 240], glow: [255, 255, 255, .3], lit: [238, 242, 248], body: [206, 212, 224], shade: [160, 170, 188] };
// a colour (with or without alpha) made darker by `k`, alpha kept
const dim = (c, k) => c.map((v, i) => i < 3 ? v * k : v);

/** The sky state `S` (from skyAt) changed for the garden event `type`. Adds `event`, and `dark` when the night's
    moving lights (twinkling stars, fireflies) should replace the day's. */
export function eventSky(S, type) {
  const E = { ...S, event: type || '', dark: S.night };
  if (!type) return E;
  const mix = (to, t) => { for (const key of SKY_KEYS) E[key] = lerp(E[key], to[key], t); };
  const day = 1 - S.stars;                     // 1 in broad daylight, 0 at night
  if (type === 'stars' || type === 'aurora' || type === 'moon') {
    const t = day * .88, night = KEYS[0];
    mix(night, t);
    // by day the garden keeps its sunlit palette, so it's dimmed further to sit under a night sky
    E.tint = lerp(S.tint, [52, 66, 150, .5], t);
    E.stars = Math.max(S.stars, type === 'moon' ? .75 : 1);
    E.rays = 0;
    E.sunUp = false;
    E.dark = true;
    if (type === 'moon') {
      // the moon is up for it, full, and high enough to light the garden
      if (!S.moonUp || S.moon[1] > HZ - 140 || S.moon[1] < 300) E.moon = [1120, 360];
      E.moonUp = true;
      E.phase = .5;
    }
    E.lightAt = E.moonUp ? E.moon : S.glowAt;
  } else if (type === 'rain' || type === 'snow') {
    const sky = type === 'rain' ? OVERCAST : SNOWY, k = .28 + day * .72, to = {};
    for (const key of SKY_KEYS) to[key] = dim(sky[key], k);
    mix(to, .8);
    E.tint = lerp(S.tint, type === 'rain' ? [120, 138, 158, .26] : [196, 212, 232, .2], .75);
    E.stars = S.stars * .15;
    E.rays = 0;
    E.sunUp = false;
    E.moonUp = false;
  }
  return E;
}

/** The backdrop is cropped to fill its box, anchored at the bottom, so on a wide, short page only a strip of sky
    shows: from `top` (in the painting's own units, 0 = the very top) down to the trees. Keep the sun and moon inside
    that strip, and remember it so the northern lights are painted where they can be seen. */
export function fitSky(S, top = 0) {
  const t = clamp(top, 0, HZ - 200), lo = t + 50;
  const E = { ...S, skyTop: t };
  if (E.sun[1] < lo) E.sun = [E.sun[0], lo];
  if (E.moon[1] < lo) E.moon = [E.moon[0], lo];
  if (E.glowAt[1] < lo) E.glowAt = [E.glowAt[0], lo];
  if (E.lightAt[1] < lo) E.lightAt = [E.lightAt[0], lo];
  return E;
}

/** Curtains of the northern lights across the visible sky: soft bands of light, brightest along a wavy hem and
    fading upwards, with faint folds running up through them. */
function aurora(top = 0) {
  seed = 707;
  ctx.globalCompositeOperation = 'screen';
  const green = [80, 255, 160], violet = [190, 120, 255], band = HZ - 30 - top, step = 6;
  for (const [f0, amp, tall, a, ph] of [[.42, .06, .32, .32, 2.1], [.64, .08, .42, .42, 0], [.82, .05, .26, .26, 4.2]]) {
    const y0 = top + band * f0;
    // (all the way round the sky, so every wave fits the panorama a whole number of times)
    const hem = x => y0 + (wave(x, 230, ph) + wave(x, 83, ph) * .35) * amp * band;
    const col = x => lerp(green, violet, clamp((wave(x, 340, ph) + 1) / 2 - .2, 0, 1) * .8);
    // how tall and how bright the curtain is along its length: it thins out and fades at both ends of each fold
    const lift = x => .55 + .45 * wave(x, 150, ph * 1.7);
    for (let x = X0; x < X0 + PW; x += step) {
      const y = hem(x), h = band * tall * lift(x), c = col(x), al = a * (.45 + .55 * lift(x));
      const g = ctx.createLinearGradient(0, y + 6, 0, y - h);
      g.addColorStop(0, rgb(c, 0)); g.addColorStop(.08, rgb(lerp(c, [255, 255, 255], .25), al));
      g.addColorStop(.35, rgb(c, al * .45)); g.addColorStop(1, rgb(c, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x, y + 6); ctx.lineTo(x + step + 1, hem(x + step) + 6);
      ctx.lineTo(x + step + 1, hem(x + step) - h); ctx.lineTo(x, y - h);
      ctx.fill();
    }
    // a few faint folds
    for (let i = 0; i < 140; i++) { const x = R(X0, X0 + PW); stroke(x, hem(x) + 2, band * tall * lift(x) * R(.4, .9), R(3, 7), -Math.PI / 2 + R(-.04, .04), rgb(col(x), R(.04, .09)), 1, R(-.02, .02)); }
  }
  ctx.globalCompositeOperation = 'source-over';
}

// the front's clouds, then more high overhead and round the back
const CLOUDS = [[300, 390, 1.1], [760, 320, .8], [1400, 430, 1], [980, 480, .7], [1720, 360, .9], [130, 500, .6], [560, 220, .7], [1200, 200, .6],
  [420, 40, .9], [1050, -60, 1.1], [1500, 60, .7], [200, -200, .8], [850, -250, .7], [1350, -180, .9],
  [2000, 300, 1], [2300, 450, .8], [-300, 340, 1], [-650, 480, .7], [-500, 120, .8], [2150, 80, .9], [1900, -200, .7], [-200, -150, 1], [-780, 260, .9]];
const WISPS = [[200, 180, 380], [700, 150, 300], [1100, 290, 420], [1450, 200, 260], [420, 340, 260], [1300, 370, 220], [850, 420, 300],
  [600, -120, 360], [1200, -30, 300], [-400, 200, 340], [2050, 250, 300], [-100, -280, 420], [1700, -120, 280], [2250, -260, 320], [-650, -60, 300]];

/** Size canvas `c` for its band of the panorama (BANDS) at `k` px per logical px, and paint into it in logical px,
    optionally squashed by `sy` and moved down by `oy`. */
function begin(c, band, k, sy = 1, oy = 0) {
  const [x0, y0, w, h] = BANDS[band];
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  ctx = c.getContext('2d');
  ctx.setTransform(k, 0, 0, k * sy, -x0 * k, k * (oy - y0));
}

/** Paint the sky for state `S` (from skyAt) onto `c`, and its clouds onto `cc`. Cheap enough to run every minute. */
export function paintSky(c, cc, S, k = 1) {
  wrap = true;
  begin(c, 'sky', k);
  const [bx, by, bw, bh] = BANDS.sky;
  // from y 0 down to the trees the sky runs top, mid, low as it always did; overhead it deepens past the top colour
  const zen = dim(S.top, .72), t0 = -SKY_TOP / (HZ - SKY_TOP);
  const g = ctx.createLinearGradient(0, SKY_TOP, 0, HZ);
  g.addColorStop(0, rgb(zen)); g.addColorStop(t0, rgb(S.top)); g.addColorStop(t0 + .55 * (1 - t0), rgb(S.mid)); g.addColorStop(1, rgb(S.low));
  ctx.fillStyle = g; ctx.fillRect(bx, by, bw, bh);
  // long loose strokes over the gradient, so the sky reads as paint
  const at = y => {
    if (y < 0) return lerp(zen, S.top, clamp(1 - y / SKY_TOP, 0, 1));
    const t = clamp(y / HZ, 0, 1); return t < .55 ? lerp(S.top, S.mid, t / .55) : lerp(S.mid, S.low, (t - .55) / .45);
  };
  seed = 303;
  for (let i = 0; i < 1700; i++) { const y = R(SKY_TOP - 10, HZ + 40); stroke(R(X0, X0 + PW), y, R(60, 240), R(3, 9), R(-.08, .08), rgb(jitC(at(y), 9), R(.22, .5)), 1, R(-.06, .06)); }

  if (S.stars > .02) {
    const s = S.stars;
    seed = 404;
    // the Milky Way: a soft band of light arching right over the sky, rising from the left of the front view, brightest
    // along its middle, with a haze of tiny stars
    const arch = x => 200 - 420 * Math.cos((x - 2000) / PW * TAU);
    const along = off => { const x = R(X0, X0 + PW); return [x, arch(x) + off]; };
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 440; i++) { const [x, y] = along((R(-1, 1) + R(-1, 1)) * 70); dab(x, y, R(30, 80), rgb(jitC([150, 140, 200], 20), .05 * s), 1, R(.5, 1)); }
    for (let i = 0; i < 150; i++) { const [x, y] = along((R(-1, 1) + R(-1, 1)) * 30); dab(x, y, R(14, 34), rgb([255, 220, 230], .045 * s)); }
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 3700; i++) { const [x, y] = along((R(-1, 1) + R(-1, 1) + R(-1, 1)) * 60); ctx.fillStyle = rgb([255, 248, 240], R(.2, .8) * s); ctx.fillRect(x, y, R(.6, 1.6), R(.6, 1.6)); }
    // the stars, fewer and fainter down towards the hazy horizon
    for (let i = 0; i < 1070; i++) {
      const x = R(X0, X0 + PW), y = R(SKY_TOP, HZ - 20), r = R(.5, 1.5) * (rnd() < .08 ? 1.8 : 1), tone = rnd();
      ctx.fillStyle = rgb(tone < .22 ? [255, 214, 226] : tone < .45 ? [210, 226, 255] : [255, 246, 226], R(.35, 1) * s * clamp(1.2 - y / HZ, .3, 1));
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
    }
    for (let i = 0; i < 120; i++) crossStar(R(X0, X0 + PW), R(SKY_TOP + 10, HZ - 60), R(2, 5) * (rnd() < .15 ? 2 : 1), rgb(rnd() < .3 ? [255, 200, 220] : [255, 244, 214], R(.5, .95) * s));
  }
  if (S.event === 'aurora') aurora(S.skyTop || 0);

  // the light round the sun: a warm band all along the horizon, and a wide halo
  ctx.globalCompositeOperation = 'screen';
  const ga = S.glow[3], [gx, gy] = S.glowAt;
  const band = ctx.createLinearGradient(0, HZ - 260, 0, HZ + 20);
  band.addColorStop(0, rgb(S.glow, 0)); band.addColorStop(1, rgb(S.glow, ga * .45));
  ctx.fillStyle = band; ctx.fillRect(bx, HZ - 260, bw, by + bh - HZ + 260);
  // (the sun and moon only cross the front of the sky, well clear of the seam behind)
  const halo = ctx.createRadialGradient(gx, gy, 0, gx, gy, 640);
  halo.addColorStop(0, rgb(S.glow, ga)); halo.addColorStop(.25, rgb(S.glow, ga * .5)); halo.addColorStop(1, rgb(S.glow, 0));
  ctx.fillStyle = halo; ctx.fillRect(gx - 640, gy - 640, 1280, 1280);

  if (S.sunUp) {
    // big and orange near the horizon, small and white high up
    const [x, y] = S.sun, alt = clamp((HZ - y) / 320, 0, 1), r = 38 - alt * 12, col = lerp([255, 150, 80], [255, 252, 238], alt);
    const corona = ctx.createRadialGradient(x, y, r * .6, x, y, r * 4);
    corona.addColorStop(0, rgb(col, .9)); corona.addColorStop(1, rgb(col, 0));
    ctx.fillStyle = corona; ctx.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
    ctx.globalCompositeOperation = 'source-over';
    const disc = ctx.createRadialGradient(x, y, 0, x, y, r);
    disc.addColorStop(0, rgb(lerp(col, [255, 255, 255], .7))); disc.addColorStop(.85, rgb(lerp(col, [255, 255, 255], .3))); disc.addColorStop(1, rgb(col, 0));
    ctx.fillStyle = disc; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';

  if (S.moonUp) {
    const [x, y] = S.moon, r = 24, vis = clamp(.3 + S.stars, 0, 1);
    ctx.globalCompositeOperation = 'screen';
    const mh = ctx.createRadialGradient(x, y, r, x, y, r * 7);
    mh.addColorStop(0, rgb([220, 228, 255], .32 * vis * (.4 + Math.sin(S.phase * Math.PI) * .6))); mh.addColorStop(1, rgb([220, 228, 255], 0));
    ctx.fillStyle = mh; ctx.fillRect(x - r * 7, y - r * 7, r * 14, r * 14);
    ctx.globalCompositeOperation = 'source-over';
    // the dark part of the disc, faintly lit by the earth, hides the stars behind it
    ctx.fillStyle = rgb(lerp(S.top, [150, 160, 200], .22), .92 * vis);
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
    // the lit part, shaped by the moon's real phase today (waxing: lit on the right)
    const f = S.phase, rx = r * Math.abs(Math.cos(f * 2 * Math.PI)), crescent = f < .25 || f > .75;
    ctx.save();
    ctx.translate(x, y);
    if (f >= .5) ctx.scale(-1, 1);
    ctx.beginPath();
    ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
    if (crescent) ctx.ellipse(0, 0, rx, r, 0, Math.PI / 2, -Math.PI / 2, true);
    else ctx.ellipse(0, 0, rx, r, 0, Math.PI / 2, Math.PI * 1.5, false);
    ctx.closePath();
    ctx.fillStyle = rgb([250, 246, 230], vis); ctx.fill();
    ctx.clip();
    seed = 606;
    for (let i = 0; i < 7; i++) dab(R(-.6, .6) * r, R(-.6, .6) * r, R(.12, .3) * r, rgb([200, 198, 196], .45 * vis));
    ctx.restore();
  }

  // the clouds, lit from wherever the light is: from the side by day, from below at sunset, silver under the moon
  begin(cc, 'sky', k);
  seed = 505;
  const [lx, ly] = S.lightAt;
  // high thin wisps first: they catch a sunset's colour before anything else does
  for (const [x, y, len] of WISPS) for (let i = 0; i < 7; i++) stroke(x + R(-60, 60), y + R(-10, 10), len * R(.4, 1), R(1.5, 4), R(-.1, -.02), rgb(jitC(lerp(S.lit, S.body, R(0, .5)), 8), R(.12, .32)), 1, R(-.04, .04));
  for (const [cx, cy, s] of CLOUDS) {
    // which way the light is, the short way round the sky
    let dx = lx - cx, dy = ly - cy;
    dx -= PW * Math.round(dx / PW);
    const d = Math.hypot(dx, dy) || 1;
    dx /= d; dy /= d;
    const puffs = Array.from({ length: 7 }, (_, i) => [cx + (i - 3) * 34 * s + R(-12, 12), cy - Math.sin(i / 6 * Math.PI) * 30 * s + R(-8, 8), R(26, 46) * s]);
    for (const [x, y, r] of puffs) for (let i = 0; i < 10; i++) dab(x + R(-.4, .4) * r - dx * r * .25, y + r * R(.15, .5) - dy * r * .2, r * R(.3, .55), rgb(jitC(S.shade, 8), .4));
    for (const [x, y, r] of puffs) for (let i = 0; i < 12; i++) dab(x + R(-.5, .5) * r, y + R(-.3, .3) * r, r * R(.3, .55), rgb(jitC(S.body, 8), .5));
    for (const [x, y, r] of puffs) for (let i = 0; i < 9; i++) dab(x + R(-.35, .35) * r + dx * r * .4, y + R(-.3, .2) * r + dy * r * .4, r * R(.2, .4), rgb(jitC(S.lit, 6), .7));
  }
}

/** Copy the untinted garden `base` into `c`, multiplied by `tint` [r, g, b, a], only where something is painted. */
export function tintInto(c, base, [r, g, b, a]) {
  if (!base.width) return;
  if (c.width !== base.width || c.height !== base.height) { c.width = base.width; c.height = base.height; }
  const x = c.getContext('2d');
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.globalCompositeOperation = 'copy';
  x.drawImage(base, 0, 0);
  if (a > .005) {
    x.globalCompositeOperation = 'multiply';
    x.fillStyle = rgb([255 - a * (255 - r), 255 - a * (255 - g), 255 - a * (255 - b)]);
    x.fillRect(0, 0, c.width, c.height);
    // multiplying paints over the clear sky too, so cut it back to the garden's own shape
    x.globalCompositeOperation = 'destination-in';
    x.drawImage(base, 0, 0);
  }
  x.globalCompositeOperation = 'source-over';
}

function crossStar(x, y, s, col, a = 1) {
  stroke(x - s, y, s * 2, s * .14, 0, col, a, 0);
  stroke(x, y - s, s * 2, s * .14, Math.PI / 2, col, a, 0);
  dab(x, y, s * .22, col, a);
}
function fence(P) {
  // all the way round: a whole number of pickets, so the gap at the seam is like every other
  const top = 628, bot = 812, gap = PW / Math.round(PW / 74), pw = 30;
  // rails first, pickets on top
  for (const ry of [692, 762]) {
    ctx.fillStyle = hsl(P.fenceSh, .55); ctx.fillRect(X0, ry + 12, PW, 6);
    for (let x = X0; x < X0 + PW; x += 40) stroke(x, ry + 6, 46, 8, R(-.01, .01), jit(P.fence, 3, 5, 4), 1, 0);
  }
  for (let x = X0 + 24; x < X0 + PW; x += gap) {
    const lean = R(-.012, .012), h = bot - top + R(-8, 8), tx = x + lean * h;
    // shadow cast on the hedge, then the board
    ctx.fillStyle = hsl(P.g.d, .35);
    ctx.beginPath(); ctx.moveTo(x + 8, bot); ctx.lineTo(tx + 8 + pw / 2, top + 26); ctx.lineTo(tx + 8 + pw, top + 26); ctx.lineTo(x + 8 + pw, bot); ctx.fill();
    ctx.fillStyle = hsl(jit(P.fence, 3, 4, 2));
    ctx.beginPath(); ctx.moveTo(x, bot); ctx.lineTo(tx, top + 22); ctx.lineTo(tx + pw / 2, top - 4); ctx.lineTo(tx + pw, top + 22); ctx.lineTo(x + pw, bot); ctx.closePath(); ctx.fill();
    // paint texture: long vertical strokes, a shaded right edge, a lit left edge
    for (let i = 0; i < 6; i++) stroke(x + R(3, pw - 3), bot - R(0, 20), h * R(.4, .9), R(1.5, 3), -Math.PI / 2 + lean, jit(P.fence, 4, 8, 4), .7, R(-.02, .02));
    stroke(x + pw - 4, bot, h - 18, 4.5, -Math.PI / 2 + lean, jit(P.fenceSh, 4, 6, 4), .55, 0);
    stroke(tx + pw / 2 + 1, top + 2, 30, 3, Math.PI / 4, jit(P.fenceSh, 4, 6, 4), .45, 0);
    stroke(x + 4, bot - 10, h * .7, 2.4, -Math.PI / 2 + lean, jit(P.fenceLit, 4, 6, 3), .55, 0);
  }
}
/** A tall sunflower standing on the ground at (x, y), `h` tall: a leafy stem and a big head of petals. */
function sunflower(x, y, h, P) {
  const lean = R(-.12, .12), tx = x + Math.sin(lean) * h, ty = y - Math.cos(lean) * h;
  stroke(x, y, h, 3.2, -Math.PI / 2 + lean, jit(P.g.m, 4, 6, 4), 1, R(-.05, .05));
  for (let i = 0; i < 4; i++) {
    const t = R(.25, .8), side = i % 2 ? 1 : -1;
    stroke(x + (tx - x) * t, y + (ty - y) * t, R(22, 34), R(6, 9), -Math.PI / 2 + side * R(.9, 1.4), jit(P.g.l, 5, 6, 5), .95);
  }
  const r = R(17, 24);
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + R(-.1, .1); stroke(tx + Math.cos(a) * r * .35, ty + Math.sin(a) * r * .35, r * R(.8, 1.05), r * .2, a, jit(P.sunf[i % 2 ? 1 : 2], 4, 5, 5)); }
  dab(tx, ty, r * .5, jit(P.disc, 4, 6, 4));
  dab(tx - r * .12, ty - r * .14, r * .22, jit(P.sunf[0], 4, 6, 4), .6);
}

/** Paint the still garden (no sky: that's paintSky's) at `k` device pixels per logical pixel, all the way round.
    The near bushes come in a second call (paintNear), so a phone gets the main picture up a frame sooner. */
export function paintFar(far, dark, k = 1) {
  const P = dark ? NIGHT : DAY;
  wrap = true;
  // ---- far: trees, hedge, fence, flower clumps, lawn, over a clear sky ----
  // painted a little squashed towards the ground, so the garden sits low and leaves the sky room
  begin(far, 'far', k, SQUASH, H * (1 - SQUASH));
  seed = dark ? 202 : 101;

  // far tree line: hazy, low contrast
  ctx.fillStyle = hsl(P.far2);
  const n = Math.round(PW / 30), step = PW / n, ridge = [];
  for (let i = 0; i < n; i++) { const x = X0 + i * step; ridge.push([x, 592 + wave(x, 140) * 14 + wave(x, 47) * 10 + R(-8, 8)]); }
  ctx.beginPath(); ctx.moveTo(X0 - step, H);
  // (one point past each end, a turn over, so the line runs on through the seam)
  for (let i = -1; i <= n; i++) { const [x, y] = ridge[(i + n) % n]; ctx.lineTo(x + (i < 0 ? -PW : i === n ? PW : 0), y + 20); }
  ctx.lineTo(X0 + PW, H); ctx.fill();
  for (const [x, y] of ridge) for (let i = 0; i < 9; i++) dab(x + R(-20, 20), y + R(0, 60), R(14, 30), jit(rnd() < .3 ? P.far : P.far2, 5, 6, 5), R(.6, .95));

  // a few trees behind the hedge, each a few overlapping crowns, with open sky between them (the front's four, and
  // four more round the back)
  for (const [x, y, s] of [[110, 622, .8], [520, 632, .68], [1080, 628, .74], [1470, 620, .84], [1900, 626, .78], [2250, 618, .9], [-350, 630, .7], [-680, 624, .82]]) {
    const blobs = [[x, y, 90 * s], [x - 70 * s, y + 40 * s, 70 * s], [x + 74 * s, y + 34 * s, 72 * s], [x + R(-20, 20), y - 60 * s, 60 * s]];
    foliage(blobs, P.g, P, 1150 * s, [10, 24], [2.5, 5.5]);
  }

  // the hedge, with a few flowers caught in it
  const hedge = [], hn = Math.round(PW / 56);
  for (let i = 0; i < hn; i++) hedge.push([X0 + i * PW / hn + R(-10, 10), 690 + R(-12, 12), R(52, 70)]);
  foliage(hedge, P.hedge, P, 13000, [9, 20], [2.2, 4.6]);
  for (let i = 0; i < 80; i++) blossom(R(X0, X0 + PW), R(640, 730), R(3, 5.5), rnd() < .5 ? P.white : P.pink, P.yellow[1]);

  fence(P);

  // the lawn in front of the fence: the same greens as the lawn tile, so the two meet without a seam
  ctx.fillStyle = hsl(P.lawn); ctx.fillRect(X0, 800, PW, 100);
  const sh = ctx.createLinearGradient(0, 796, 0, 840);
  sh.addColorStop(0, hsl(P.blades[0], .7)); sh.addColorStop(1, hsl(P.blades[0], 0));
  ctx.fillStyle = sh; ctx.fillRect(X0, 796, PW, 44);
  blades(X0, X0 + PW, 806, 905, 7600, P.blades, [8, 20], [1.3, 2.8]);

  // round the back, a row of tall sunflowers looking over the fence
  for (const x of [1820, 1885, 1960, 2030, 2105, 2175]) sunflower(x + R(-12, 12), 826 + R(-4, 6), R(170, 230), P);

  // low flower clumps along the foot of the fence, so even a phone sees flowers
  for (const [x, kind, n] of [[150, 'mari', 3], [330, 'white', 5], [520, 'rose', 2], [700, 'mari', 3], [880, 'pink', 4], [1060, 'mari', 3], [1250, 'white', 4], [1450, 'rose', 2],
    [1680, 'white', 3], [2290, 'mari', 3], [-700, 'rose', 3], [-520, 'white', 4], [-330, 'mari', 3], [-140, 'pink', 3]]) {
    clump(x + R(-30, 30), 822 + R(-6, 6), R(48, 64), P, { kind, n });
  }
  for (let i = 0; i < 140; i++) dab(R(X0, X0 + PW), R(840, 900), R(1.5, 2.6), jit(rnd() < .5 ? P.dot : P.white[1], 6, 8, 5), .85);
}

/** The bushes leaning in from both sides of the front view, on their own canvas so they can sway. */
export function paintNear(near, dark, k = 1) {
  const P = dark ? NIGHT : DAY;
  wrap = false;
  begin(near, 'near', k);
  seed = dark ? 909 : 808;
  const sides = [
    [[-40, 720, 170], [80, 800, 160], [210, 880, 120], [20, 580, 120], [130, 660, 104], [-30, 900, 190], [320, 920, 90]],
    [[1650, 700, 170], [1520, 790, 160], [1400, 880, 120], [1590, 560, 116], [1470, 650, 100], [1640, 900, 190], [1290, 925, 86]]
  ];
  sides.forEach((blobs, side) => {
    // painted smaller, tucked into the bottom corners, so they frame the sky instead of filling it
    const ox = side ? W : 0;
    ctx.save();
    ctx.translate(ox, H); ctx.scale(.72, .72); ctx.translate(-ox, -H);
    const dir = side ? -1 : 1;
    // ferns and tall blades sticking out behind
    for (let i = 0; i < 6; i++) { const [bx, by, br] = blobs[Math.floor(R(0, 4))]; fern(bx + dir * R(.2, .7) * br, by - R(.1, .5) * br, R(90, 150), -Math.PI / 2 + dir * R(.3, .9), P.fern, .85); }
    foliage(blobs, P.g, P, 12000, [12, 30], [2.8, 6.5]);
    for (let i = 0; i < 9; i++) { const [bx, by, br] = blobs[Math.floor(R(0, blobs.length))]; fern(bx + dir * R(0, .6) * br, by - R(0, .4) * br, R(70, 120), -Math.PI / 2 + dir * R(.2, 1.2), P.fern, .95); }
    // flowers on the lit faces: marigolds mostly, a few coral roses, some small white ones
    for (let i = 0; i < 12; i++) {
      const [bx, by, br] = blobs[Math.floor(R(0, blobs.length))], a = R(-Math.PI * .95, Math.PI * .2), d = R(.15, .95) * br;
      const fx = bx + Math.cos(a) * d, fy = by + Math.sin(a) * d;
      const t = rnd();
      if (t < .62) bloom(fx, fy, R(12, 20), P.mari, ...P.light);
      else if (t < .82) bloom(fx, fy, R(10, 16), P.rose, ...P.light);
      else blossom(fx, fy, R(6, 9), P.white, P.yellow[1]);
    }
    blades(side ? 1250 : -20, side ? 1620 : 350, 860, 910, 900, P.blades, [18, 46], [1.8, 3.6]);
    ctx.restore();
  });
}

/** A seamless tile of painted lawn for the page below the backdrop, tinted like the garden. Returns a data URL.
    The untinted tile is painted once per palette and kept; later calls only re-tint it. */
const lawnTiles = {};
function lawnTile(dark, size) {
  const id = `${dark}:${size}`;
  if (lawnTiles[id]) return lawnTiles[id];
  const P = dark ? NIGHT : DAY;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  ctx = c.getContext('2d');
  wrap = false;
  seed = dark ? 77 : 66;
  ctx.fillStyle = hsl(P.lawn); ctx.fillRect(0, 0, size, size);
  const marks = [];
  for (let i = 0; i < 26; i++) marks.push(['dab', R(0, size), R(0, size), R(18, 40), jit(rnd() < .5 ? P.blades[0] : P.blades[2], 4, 6, 4), .22]);
  for (let i = 0; i < 1500; i++) {
    const col = P.blades[Math.min(3, Math.floor(Math.pow(rnd(), .8) * 4))];
    marks.push(['stroke', R(0, size), R(0, size), R(7, 17), R(1.2, 2.6), -Math.PI / 2 + R(-.5, .5), jit(col, 4, 6, 5), 1, R(-.3, .3)]);
  }
  for (let i = 0; i < 9; i++) marks.push(['dab', R(0, size), R(0, size), R(1.6, 2.6), jit(rnd() < .5 ? P.dot : P.white[1], 6, 8, 5), .85]);
  // every mark is drawn again one tile over wherever it crosses an edge, so the tile repeats without seams
  // (only the marks that actually reach over that edge: the rest would land outside the tile)
  for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
    ctx.save(); ctx.translate(dx, dy);
    for (const [t, ...a] of marks) {
      const [x, y, s] = a, reach = t === 'dab' ? s * 1.2 : s * 1.4 + 4;
      if (x + dx + reach < 0 || x + dx - reach > size || y + dy + reach < 0 || y + dy - reach > size) continue;
      (t === 'dab' ? dab : stroke)(...a);
    }
    ctx.restore();
  }
  return (lawnTiles[id] = c);
}
export function paintLawn(dark, tint = [255, 255, 255, 0], size = 320) {
  const base = lawnTile(dark, size);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d');
  x.drawImage(base, 0, 0);
  const [r, g, b, a] = tint;
  if (a > .005) {
    x.globalCompositeOperation = 'multiply';
    x.fillStyle = rgb([255 - a * (255 - r), 255 - a * (255 - g), 255 - a * (255 - b)]);
    x.fillRect(0, 0, size, size);
    x.globalCompositeOperation = 'source-over';
  }
  return c.toDataURL('image/png');
}

// ---- the light that moves, over the painting ----
let ms = 5;
const mr = () => (ms = ms * 16807 % 2147483647) / 2147483647;
const f = (n, d = 1) => n.toFixed(d);
const live = (cls, inner, d) => `<g class="${cls}" style="--d:${f(d)}s;--o:${f(-mr() * d)}s">${inner}</g>`;

/** Markup that goes all the way round: drawn once, and again a turn over for a view that crosses the seam. The group
    is tagged with the canvas it moves with when the camera looks up (`sky` or `far`, see Scene.svelte). */
const round = (layer, inner) => `<g data-layer="${layer}"><g>${inner}</g><g transform="translate(${PW} 0)">${inner}</g></g>`;
/** somewhere round the panorama, kept `room` short of its seam for things that drift that far to the right */
const ax = (room = 0) => X0 + mr() * (PW - room);

function motion(lite) {
  ms = 5;
  // smooth mode (perf.svelte.js) sends fewer motes, stars and fireflies through the light; the rest is the same
  const n = (full, few) => lite ? few : full;
  let o = '<defs>'
    + '<radialGradient id="bgMote"><stop offset="0" stop-color="#fffbe8"/><stop offset=".4" stop-color="#fff2c4" stop-opacity=".7"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient>'
    + '<radialGradient id="bgFly"><stop offset="0" stop-color="#fff6c0"/><stop offset=".25" stop-color="#ffd76a" stop-opacity=".8"/><stop offset="1" stop-color="#ffc24a" stop-opacity="0"/></radialGradient>'
    + '<linearGradient id="bgRay" gradientUnits="userSpaceOnUse" x1="1200" y1="150" x2="700" y2="850"><stop offset="0" stop-color="#fff6d8" stop-opacity=".5"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></linearGradient>'
    + '</defs>';
  // by day: sunbeams and birds in the sky; dust in the light, drifting petals and butterflies over the garden
  const rays = '<g class="rays">' + [[-.62, 60], [-.78, 110], [-.95, 50], [-1.12, 90], [-1.3, 40]].map(([a, w]) => {
    const x = 1180, y = 250, L = 1100, ex = x + Math.cos(Math.PI + a) * L, ey = y - Math.sin(Math.PI + a) * L;
    const nx = Math.sin(a) * w, ny = Math.cos(a) * w;
    return live('ray', `<path d="M${x} ${y}L${f(ex - nx, 0)} ${f(ey - ny, 0)}L${f(ex + nx, 0)} ${f(ey + ny, 0)}Z" fill="url(#bgRay)" opacity=".5"/>`, 7 + mr() * 6);
  }).join('') + '</g>';
  // (each bird crosses 1870 px from where it starts: these stay clear of the seam)
  const bird = (x, y, d, s) => live('bird', `<g transform="translate(${x} ${y}) scale(${s})">${live('wingbeat', '<path d="M-14 0q7 -8 14 0q7 -8 14 0" fill="none" stroke="#4d5a52" stroke-width="2.6" stroke-linecap="round" opacity=".7"/>', .6 + mr() * .3)}</g>`, d);
  const birds = bird(0, 400, 38, 1) + bird(0, 350, 52, .8) + bird(0, 440, 45, .7) + bird(-650, 300, 48, .75);
  const motes = Array.from({ length: n(46, 16) }, () => {
    const r = 1.5 + mr() * 3.5;
    return live('mote', `<circle cx="${f(ax(30), 0)}" cy="${f(300 + mr() * 560, 0)}" r="${f(r * 2.4)}" fill="url(#bgMote)"/>`, 7 + mr() * 9);
  }).join('');
  const petal = c => `<path d="M0 -5C4 -3 5 2 0 5C-5 2 -4 -3 0 -5Z" fill="${c}" opacity=".9"/><path d="M-1 -3C1 -2 2 0 0 2" stroke="#fff6e0" stroke-width="1" fill="none" opacity=".6"/>`;
  const petals = Array.from({ length: 7 }, (_, i) => live('petal', `<g transform="translate(${f(ax(880), 0)} ${f(300 + mr() * 320, 0)}) scale(${f(1 + mr() * .8, 2)})">${petal(['#f0a14a', '#e9806a', '#f7d27a', '#f4e8d0'][i % 4])}</g>`, 18 + mr() * 14)).join('');
  const butterfly = (x, y, a, d, c1, c2) => {
    const wings = `<ellipse cx="-8" cy="-5" rx="8" ry="11" fill="${c1}"/><ellipse cx="8" cy="-5" rx="8" ry="11" fill="${c1}"/><ellipse cx="-5" cy="7" rx="5.5" ry="6.5" fill="${c2}"/><ellipse cx="5" cy="7" rx="5.5" ry="6.5" fill="${c2}"/><ellipse cx="-9" cy="-7" rx="3" ry="4.5" fill="#fff8e6" opacity=".55"/><ellipse cx="9" cy="-7" rx="3" ry="4.5" fill="#fff8e6" opacity=".55"/>`;
    return live('fly', `<g transform="translate(${x} ${y}) rotate(${a})">${live('flap', wings, .3 + mr() * .1)}<path d="M0 -10V12" stroke="#4a3322" stroke-width="2" stroke-linecap="round" opacity=".8"/></g>`, d);
  };
  const flies = butterfly(420, 600, -12, 22, '#f2b553', '#e98a52') + butterfly(1180, 560, 14, 27, '#f7efe0', '#e8c9a8')
    + butterfly(1950, 610, -8, 25, '#f7d27a', '#f0a14a') + butterfly(-430, 580, 10, 24, '#f4e8d0', '#e9806a');
  o += `<g class="day">${round('sky', rays + birds)}${round('far', motes + petals + flies)}</g>`;
  // by night: twinkling stars and now and then a shooting star overhead, fireflies over the garden
  const twinkles = Array.from({ length: n(30, 16) }, () => {
    const x = f(ax(), 0), y = f(SKY_TOP + 30 + mr() * (410 - SKY_TOP - 30), 0), s = 4 + mr() * 6, c = mr() < .4 ? '#ffc6dc' : '#fff4d6';
    return live('twinkle', `<path d="M${x} ${f(y - s)}L${f(+x + s * .18)} ${f(y - s * .18)}L${f(+x + s)} ${y}L${f(+x + s * .18)} ${f(+y + s * .18)}L${x} ${f(+y + s)}L${f(x - s * .18)} ${f(+y + s * .18)}L${f(x - s)} ${y}L${f(x - s * .18)} ${f(y - s * .18)}Z" fill="${c}"/>`, 2.5 + mr() * 3);
  }).join('');
  const shoots = [[1180, 90, 13], [560, 60, 19], [2100, -120, 16], [-250, -260, 22], [300, -330, 25]].map(([x, y, d]) =>
    live('shoot', `<path d="M${x} ${y}l-150 52" stroke="#fff4d6" stroke-width="2.5" stroke-linecap="round" opacity=".8"/><circle cx="${x}" cy="${y}" r="3" fill="#fff8e6"/>`, d)).join('');
  const fireflies = Array.from({ length: n(36, 16) }, () => {
    const x = f(ax(40), 0), y = f(580 + mr() * 300, 0);
    return live('firefly', `<circle cx="${x}" cy="${y}" r="16" fill="url(#bgFly)" opacity=".7"/><circle cx="${x}" cy="${y}" r="2.4" fill="#fff8d0"/>`, 6 + mr() * 6);
  }).join('');
  o += `<g class="night">${round('sky', twinkles + shoots)}${round('far', fireflies)}</g>`;
  // (the camera sets the viewBox to whatever it is looking at)
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${o}</svg>`;
}
const motions = {};
/** The moving light, as SVG markup: `lite` for smooth mode. */
export const motionSVG = (lite = false) => (motions[+!!lite] ??= motion(lite));

/** What moves in the sky during a garden event, as SVG markup over the painting (or '' for none), all the way round
    the sky. Most of it is laid out in the strip from y 150 down to the trees, which eventBand fits into whatever part
    of the sky the front view shows; Starfall sends a few meteors high overhead too, for anyone looking up. */
function eventMotion(type, lite) {
  const svg = (defs, o) => `<svg class="ev-sky" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${defs}<g data-layer="sky"><g class="ev-band"><g>${o}</g><g transform="translate(${PW} 0)">${o}</g></g></g></svg>`;
  if (type === 'aurora') {
    // soft glows that slowly brighten and fade over the painted curtains, so the lights seem to move
    ms = 13;
    const glow = (id, c) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity=".5"/><stop offset=".6" stop-color="${c}" stop-opacity=".18"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
    const count = lite ? 7 : 14;
    const o = Array.from({ length: count }, (_, i) => {
      const x = X0 + (i + mr() * .5) * PW / count, y = 330 + mr() * 120;
      return live('aur', `<ellipse cx="${f(x, 0)}" cy="${f(y, 0)}" rx="${f(220 + mr() * 160, 0)}" ry="${f(70 + mr() * 40, 0)}" fill="url(#${i % 2 ? 'bgAurV' : 'bgAurG'})"/>`, 7 + mr() * 6);
    }).join('');
    return svg('<defs>' + glow('bgAurG', '#5dffb0') + glow('bgAurV', '#b98cff') + '</defs>', o);
  }
  if (type !== 'stars') return '';
  ms = 11;
  const defs = '<defs><linearGradient id="bgMeteor"><stop offset="0" stop-color="#fffaf0"/><stop offset=".15" stop-color="#ffe6b0" stop-opacity=".85"/><stop offset="1" stop-color="#ffd0e4" stop-opacity="0"/></linearGradient>'
    + '<radialGradient id="bgMeteorHead"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#fff4d0" stop-opacity=".8"/><stop offset="1" stop-color="#ffe0a0" stop-opacity="0"/></radialGradient></defs>';
  // meteors fall down and to the left (380 px): they start that far clear of the seam
  const low = lite ? 10 : 18, all = low + (lite ? 4 : 8);
  const o = Array.from({ length: all }, (_, i) => {
    const x = X0 + 380 + mr() * (PW - 380), y = i < low ? 170 + mr() * 300 : SKY_TOP + 250 + mr() * (170 - SKY_TOP - 250), L = 140 + mr() * 160, s = .7 + mr() * .6;
    return live('meteor', `<g transform="translate(${f(x, 0)} ${f(y, 0)}) rotate(-24) scale(${f(s, 2)})"><path d="M0 -2.2L${f(L, 0)} -.4L${f(L, 0)} .4L0 2.2Z" fill="url(#bgMeteor)"/><circle r="9" fill="url(#bgMeteorHead)"/></g>`, 2.6 + mr() * 3.4);
  }).join('');
  return svg(defs, o);
}
/** The transform that fits eventSVG's sky (laid out for a sky showing from y 150 down) into the strip of sky the front
    view shows from `top`: moved down and pressed flatter, never stretched. Only up and down, so it still joins up all
    the way round. */
export function eventBand(top = 0) {
  const t = clamp(top, 0, HZ - 200), s = clamp((HZ - t) / (HZ - 150), .45, 1);
  return `translate(0 ${f(t, 0)}) scale(1 ${f(s, 3)}) translate(0 -150)`;
}
const eventMotions = {};
export const eventSVG = (type, lite = false) => (eventMotions[`${type}:${+!!lite}`] ??= eventMotion(type, lite));
