// The garden's soundscape: background music plus ambient layers (rain, breeze, birds, crickets)
// and soft interface sounds. Everything except the music is synthesized live with the Web Audio API,
// so there are no recordings to download or license.
//
// One AudioContext is made on first use and lives for the whole visit. The site changes pages by
// #hash, so sound keeps playing across every page change.
//
// In smooth mode (perf.svelte.js) the same sounds cost less: a larger audio buffer, so a busy phone doesn't
// crackle, a shorter mono reverb (a quarter of the work of the full stereo one), and fewer raindrops.

import { perf } from './perf.svelte.js';

const KEY = 'bg-sound';
const OLD_KEY = 'bg-music';
const MUSIC_SOURCES = [
  './music/room-peaceful.ogg', // the copy served with the site (public/music)
  'https://static.wikia.nocookie.net/omori/images/1/18/Room_peaceful.rpgmvo.ogg/revision/latest?cb=20210331072710'
];

export const LAYERS = [
  { id: 'music', name: 'Music', icon: 'song' },
  { id: 'rain', name: 'Rain', icon: 'rain' },
  { id: 'breeze', name: 'Breeze', icon: 'wind' },
  { id: 'birds', name: 'Birds', icon: 'bird' },
  { id: 'crickets', name: 'Crickets', icon: 'moon' }
];

export const MOODS = [
  { id: 'morning', name: 'Morning', icon: 'sun', mix: { music: 0.45, rain: 0, breeze: 0.3, birds: 0.45, crickets: 0 } },
  { id: 'rainy', name: 'Rainy day', icon: 'rain', mix: { music: 0.35, rain: 0.7, breeze: 0.15, birds: 0, crickets: 0 } },
  { id: 'night', name: 'Night', icon: 'moon', mix: { music: 0.3, rain: 0, breeze: 0.25, birds: 0, crickets: 0.5 } },
  { id: 'nature', name: 'Just nature', icon: 'leaf', mix: { music: 0, rain: 0.25, breeze: 0.4, birds: 0.3, crickets: 0 } }
];

// What a garden event adds while it lasts, if "follow the weather" is on.
const WEATHER = {
  rain: { rain: 0.6, birds: 0 },
  wind: { breeze: 0.65 },
  stars: { crickets: 0.4 }, moon: { crickets: 0.45 }, aurora: { crickets: 0.35 },
  flutter: { birds: 0.45 }, bees: { birds: 0.35 }, rainbow: { birds: 0.4 },
  snow: { birds: 0, crickets: 0 }
};
export const WEATHER_NOTE = {
  rain: 'The rain joins in while it falls.',
  wind: 'The petal wind is blowing through.',
  stars: 'Crickets sing under the falling stars.', moon: 'Crickets sing under the moon.', aurora: 'Crickets sing under the lights.',
  flutter: 'Birds follow the butterflies in.', bees: 'Birds hum along with the bees.', rainbow: 'Birds come out for the rainbow.',
  snow: 'The snow hushes the garden.'
};

// Loudness of each layer at level 1, so the sliders feel even.
const SCALE = { rain: 0.55, breeze: 0.7, birds: 0.9, crickets: 0.5 };

export const sound = $state({
  on: true,
  vol: 0.8,
  mix: { ...MOODS[0].mix },
  follow: true,
  ui: true,
  weather: '',
  musicReady: true
});

let ctx, out, master, uiBus, verb;
const nodes = {};          // per-layer output gain nodes
const next = {};           // next scheduled time for the layers made of separate sounds
let ticker = 0;
let audio, musicSrc = 0, musicTween = 0;
let started = false;

/* ---------- settings ---------- */

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (typeof s.on === 'boolean') sound.on = s.on;
      if (typeof s.vol === 'number') sound.vol = clamp(s.vol);
      if (typeof s.follow === 'boolean') sound.follow = s.follow;
      if (typeof s.ui === 'boolean') sound.ui = s.ui;
      if (s.mix) for (const l of LAYERS) if (typeof s.mix[l.id] === 'number') sound.mix[l.id] = clamp(s.mix[l.id]);
    } else if (localStorage.getItem(OLD_KEY) === 'off') {
      sound.on = false;
    }
  } catch {}
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ on: sound.on, vol: sound.vol, mix: sound.mix, follow: sound.follow, ui: sound.ui })); } catch {}
}
const clamp = v => Math.max(0, Math.min(1, +v || 0));

/** The level a layer actually plays at, after the weather has had its say. */
export function levelOf(id) {
  const user = sound.mix[id] || 0;
  const w = sound.follow && WEATHER[sound.weather];
  if (!w || !(id in w)) return user;
  return w[id] === 0 ? user * 0.25 : Math.max(user, w[id]);
}
/** Which mood the current mix matches, if any. */
export function moodNow() {
  return MOODS.find(m => LAYERS.every(l => Math.abs((m.mix[l.id] || 0) - sound.mix[l.id]) < 0.02))?.id || '';
}
export const playing = () => sound.on && LAYERS.some(l => levelOf(l.id) > 0.01);

/* ---------- the audio graph ---------- */

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  // smooth mode trades a few milliseconds of delay for a buffer that doesn't run dry on a slow phone
  try { ctx = new AC(perf.lite ? { latencyHint: 'balanced' } : undefined); } catch { ctx = new AC(); }
  // a gentle limiter so stacked layers never get harsh
  out = ctx.createDynamicsCompressor();
  out.threshold.value = -16; out.knee.value = 12; out.ratio.value = 3; out.attack.value = 0.01; out.release.value = 0.4;
  out.connect(ctx.destination);
  master = ctx.createGain(); master.gain.value = 0; master.connect(out);
  uiBus = ctx.createGain(); uiBus.gain.value = 1; uiBus.connect(out);
  // a soft garden-sized room: decaying noise as the impulse
  verb = ctx.createConvolver();
  if (perf.lite) { verb.channelCount = 1; verb.channelCountMode = 'explicit'; }
  verb.buffer = perf.lite ? impulse(1.5, 1) : impulse(2.4);
  const wet = ctx.createGain(); wet.gain.value = 0.32;
  verb.connect(wet).connect(out);
  ticker = setInterval(tick, 150);
  return ctx;
}

function impulse(secs, chans = 2) {
  const n = Math.floor(ctx.sampleRate * secs), b = ctx.createBuffer(chans, n, ctx.sampleRate);
  for (let c = 0; c < chans; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2);
  }
  return b;
}

/** A few seconds of noise that loops without a seam. kind: white | pink | brown */
const noiseCache = {};
function noise(kind) {
  if (noiseCache[kind]) return noiseCache[kind];
  const sr = ctx.sampleRate, n = sr * 7, fade = Math.floor(sr * 0.25);
  const b = ctx.createBuffer(2, n, sr);
  for (let c = 0; c < 2; c++) {
    const raw = new Float32Array(n + fade);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
    for (let i = 0; i < raw.length; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'white') raw[i] = w * 0.5;
      else if (kind === 'pink') {
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
        raw[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
      } else { last = (last + 0.02 * w) / 1.02; raw[i] = last * 3.5; }
    }
    // cross-fade the tail into the head so the loop point is continuous
    const d = b.getChannelData(c);
    for (let i = 0; i < n; i++) d[i] = i < fade ? raw[i] * (i / fade) + raw[n + i] * (1 - i / fade) : raw[i];
  }
  return (noiseCache[kind] = b);
}
function loop(kind) {
  const s = ctx.createBufferSource();
  s.buffer = noise(kind); s.loop = true;
  s.loopStart = 0; s.start(ctx.currentTime, Math.random() * 6);
  return s;
}
function filter(type, freq, q = 0.7) {
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; return f;
}
function gain(v) { const g = ctx.createGain(); g.gain.value = v; return g; }
function lfo(rate, depth, target) {
  const o = ctx.createOscillator(); o.frequency.value = rate;
  const g = gain(depth); o.connect(g).connect(target); o.start();
}

/** Build a layer the first time it's needed. */
function layer(id) {
  if (nodes[id]) return nodes[id];
  const g = gain(0); g.connect(master);
  if (id === 'rain') {
    // the hiss of rain on leaves, the low body of a downpour, and the drips scheduled in tick()
    const hiss = loop('pink'), hp = filter('highpass', 600), lp = filter('lowpass', 7500), hg = gain(0.55);
    hiss.connect(hp).connect(lp).connect(hg).connect(g);
    lfo(0.09, 900, lp.frequency);
    const body = loop('brown'), blp = filter('lowpass', 450), bg = gain(0.5);
    body.connect(blp).connect(bg).connect(g);
  } else if (id === 'breeze') {
    // wind through the hedge: brown noise through a band that slowly wanders, in gusts
    const air = loop('brown'), bp = filter('bandpass', 520, 0.6), gust = gain(0.7);
    air.connect(bp).connect(gust).connect(g);
    lfo(0.045, 260, bp.frequency);
    lfo(0.07, 0.35, gust.gain);
    // and a faint rustle of leaves on top
    const leaves = loop('pink'), hp = filter('highpass', 2600), lg = gain(0.05);
    leaves.connect(hp).connect(lg).connect(g);
    lfo(0.11, 0.045, lg.gain);
  }
  // birds and crickets are separate little sounds, scheduled in tick()
  g.connect(verb);
  return (nodes[id] = g);
}

/** Fade every layer (and the music) to where it should be now. */
function apply() {
  if (ctx) {
    const t = ctx.currentTime;
    master.gain.setTargetAtTime(sound.on ? sound.vol : 0, t, 0.5);
    uiBus.gain.setTargetAtTime(sound.ui && sound.on ? sound.vol * 0.9 : 0, t, 0.05);
    for (const id of Object.keys(SCALE)) {
      const v = levelOf(id) * SCALE[id];
      if (v > 0.001 || nodes[id]) layer(id).gain.setTargetAtTime(v, t, 0.8);
    }
  }
  fadeMusic();
}

/* ---------- scheduled sounds: drips, birds, crickets ---------- */

function tick() {
  if (!ctx || ctx.state !== 'running' || !sound.on) return;
  const t = ctx.currentTime, ahead = t + 1.3;
  for (const id of ['rain', 'birds', 'crickets']) {
    const lv = levelOf(id);
    if (lv < 0.01) { next[id] = 0; continue; }
    if (!next[id] || next[id] < t) next[id] = t + 0.05 + Math.random() * 0.4;
    const dest = layer(id);
    while (next[id] < ahead) next[id] += play[id](next[id], dest, lv);
  }
}

const rnd = (a, b) => a + Math.random() * (b - a);
// A few fixed spots across the stereo field for each layer, made once and shared: a fresh panner for every drip
// and chirp kept the browser building and throwing away dozens of audio nodes a second.
const PAN_SPOTS = [-0.85, -0.57, -0.28, 0, 0.28, 0.57, 0.85];
const pans = new Map();
function panner(dest, p) {
  if (!ctx.createStereoPanner) return dest;
  let spots = pans.get(dest);
  if (!spots) {
    spots = PAN_SPOTS.map(v => { const s = ctx.createStereoPanner(); s.pan.value = v; s.connect(dest); return s; });
    pans.set(dest, spots);
  }
  return spots[Math.max(0, Math.min(6, Math.round((p + 0.85) / 1.7 * 6)))];
}
function blip(dest, t, f0, f1, dur, vol, type = 'sine') {
  const o = ctx.createOscillator(), g = gain(0);
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + Math.min(0.012, dur / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(dest);
  o.start(t); o.stop(t + dur + 0.02);
}

// Each returns how long until the next one.
const play = {
  rain(t, dest, lv) {
    // a single drip landing on a leaf
    const f = rnd(1600, 4200);
    // (smooth mode: a little over half as many, each a touch louder, under the same hiss)
    blip(panner(dest, rnd(-0.9, 0.9)), t, f, f * 0.55, rnd(0.025, 0.06), rnd(0.02, 0.09) * (perf.lite ? 1.25 : 1));
    return rnd(0.03, 0.22) / (0.4 + lv) * (perf.lite ? 1.8 : 1);
  },
  birds(t, dest) {
    const out = panner(dest, rnd(-0.85, 0.85));
    const far = Math.random() < 0.4, v = far ? rnd(0.03, 0.06) : rnd(0.07, 0.13);
    const kind = Math.random();
    let at = t;
    if (kind < 0.45) {
      // a rising tweet or two
      const n = 2 + Math.floor(Math.random() * 3), f = rnd(2900, 4300);
      for (let i = 0; i < n; i++) { const d = rnd(0.06, 0.1); blip(out, at, f * (1 + i * 0.04), f * 1.35, d, v); at += d + rnd(0.03, 0.07); }
    } else if (kind < 0.75) {
      // a quick trill
      const n = 6 + Math.floor(Math.random() * 6), hi = rnd(3600, 4600), lo = hi * 0.86;
      for (let i = 0; i < n; i++) { blip(out, at, i % 2 ? lo : hi, i % 2 ? hi : lo, 0.035, v * 0.8); at += 0.045; }
    } else {
      // a soft two-note whistle, high then lower
      const f = rnd(2300, 3100);
      blip(out, at, f, f * 0.97, 0.28, v * 0.9); at += 0.34;
      blip(out, at, f * 0.84, f * 0.8, 0.3, v * 0.8); at += 0.3;
    }
    return at - t + rnd(1.1, 5.5);
  },
  crickets(t, dest) {
    // two or three crickets, each chirping three quick pulses, a little out of step
    const voices = [[-0.6, 4400, 1], [0.55, 4650, 0.8], [0.1, 4150, 0.4]];
    for (const [p, f, v] of voices) {
      if (Math.random() < 0.15) continue;
      const out = panner(dest, p), start = t + rnd(0, 0.35);
      for (let i = 0; i < 3; i++) blip(out, start + i * 0.042, f, f * 0.98, 0.024, 0.05 * v);
    }
    return rnd(0.8, 1.05);
  }
};

/* ---------- music ---------- */

function makeMusic() {
  audio = new Audio();
  audio.loop = true; audio.preload = 'auto'; audio.volume = 0;
  audio.src = MUSIC_SOURCES[musicSrc];
  audio.addEventListener('error', () => {
    if (++musicSrc < MUSIC_SOURCES.length) { audio.src = MUSIC_SOURCES[musicSrc]; fadeMusic(); }
    else sound.musicReady = false;
  });
}
function fadeMusic() {
  if (!audio || !sound.musicReady) return;
  const target = sound.on ? sound.vol * levelOf('music') * 0.7 : 0;
  if (target > 0.001 && audio.paused) audio.play().catch(() => {});
  cancelAnimationFrame(musicTween);
  const step = () => {
    const d = target - audio.volume;
    if (Math.abs(d) < 0.01) {
      audio.volume = target;
      if (target <= 0.001 && !audio.paused) audio.pause();
      return;
    }
    audio.volume = Math.max(0, Math.min(1, audio.volume + d * 0.08));
    musicTween = requestAnimationFrame(step);
  };
  step();
}

/* ---------- starting up ---------- */

/** Browsers keep sound off until the visitor clicks or presses a key. */
function unlock() {
  const go = () => {
    ensure();
    ctx?.resume().then(apply).catch(() => {});
    fadeMusic();
    for (const ev of ['pointerdown', 'keydown', 'touchstart']) window.removeEventListener(ev, go, true);
  };
  for (const ev of ['pointerdown', 'keydown', 'touchstart']) window.addEventListener(ev, go, { capture: true });
}

/** Start the soundscape (once per page load). */
export function initSound() {
  if (started) return;
  started = true;
  load();
  makeMusic();
  unlock();
  // try straight away too: it works if the browser already trusts the site
  ensure();
  if (ctx?.state === 'running') apply(); else fadeMusic();
}

/* ---------- controls ---------- */

export function toggleSound() { sound.on = !sound.on; wake(); apply(); save(); }
export function setVolume(v) { sound.vol = clamp(v); apply(); save(); }
export function setLevel(id, v) { sound.mix[id] = clamp(v); if (v > 0 && !sound.on) sound.on = true; wake(); apply(); save(); }
export function setMood(id) {
  const m = MOODS.find(x => x.id === id);
  if (!m) return;
  Object.assign(sound.mix, m.mix);
  sound.on = true;
  wake(); apply(); save();
  sfx.click();
}
export function setFollow(v) { sound.follow = !!v; apply(); save(); }
export function setUiSounds(v) { sound.ui = !!v; apply(); save(); }
/** Called whenever the garden's event changes. */
export function setWeather(type) { if (sound.weather !== type) { sound.weather = type || ''; apply(); } }

function wake() { ensure(); if (ctx && ctx.state !== 'running') ctx.resume().then(apply).catch(() => {}); }

/* ---------- interface sounds ---------- */

// A soft kalimba pluck: a sine with a quiet octave above, fading out.
function pluck(f, t, vol = 0.16, len = 0.9) {
  const g = gain(0), lp = filter('lowpass', 3200);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  lp.connect(g); g.connect(uiBus); g.connect(verb);
  for (const [m, a, type] of [[1, 1, 'sine'], [2, 0.18, 'triangle'], [3.01, 0.05, 'sine']]) {
    const o = ctx.createOscillator(), og = gain(a);
    o.type = type; o.frequency.value = f * m;
    o.connect(og).connect(lp); o.start(t); o.stop(t + len + 0.05);
  }
}
// C major pentatonic, two octaves from C5
const SCALE_HZ = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760];
const ready = () => sound.on && sound.ui && ensure() && (ctx.state === 'running' || (ctx.resume(), true));

let pour = null;
export const sfx = {
  /** Tapping the flower: each tap in a row climbs the scale. */
  tap(n = 1, soft = false) {
    if (!ready()) return;
    const i = (n - 1) % SCALE_HZ.length;
    pluck(SCALE_HZ[soft ? Math.min(i, 3) : i] * (1 + rnd(-0.003, 0.003)), ctx.currentTime, soft ? 0.07 : 0.14, soft ? 0.5 : 0.9);
  },
  buy() {
    if (!ready()) return;
    const t = ctx.currentTime;
    [0, 2, 4, 5].forEach((k, i) => pluck(SCALE_HZ[k], t + i * 0.075, 0.12, 1.1));
  },
  watered() {
    if (!ready()) return;
    const t = ctx.currentTime;
    [3, 5, 7, 9].forEach((k, i) => pluck(SCALE_HZ[k], t + 0.05 + i * 0.12, 0.11, 1.4));
  },
  gift() {
    if (!ready()) return;
    const t = ctx.currentTime;
    [6, 7, 8, 9, 8].forEach((k, i) => pluck(SCALE_HZ[k] * 1.0, t + i * 0.05, 0.06, 0.8));
  },
  love() {
    if (!ready()) return;
    const t = ctx.currentTime;
    pluck(440, t, 0.12, 0.8); pluck(659.25, t + 0.13, 0.12, 1.2);
  },
  press() {
    if (!ready()) return;
    const t = ctx.currentTime;
    [0, 2, 4, 5, 7, 9].forEach((k, i) => pluck(SCALE_HZ[k] / 2, t + i * 0.16, 0.12, 2));
  },
  /** A soft wooden tock for "can't do that right now". */
  nope() {
    if (!ready()) return;
    const t = ctx.currentTime;
    blip(uiBus, t, 220, 150, 0.14, 0.12);
  },
  /** A tiny tick for menus and tabs. */
  click() {
    if (!ready()) return;
    blip(uiBus, ctx.currentTime, 1500, 900, 0.03, 0.035);
  },
  /** Water trickling from the can while you hold it. */
  pourStart() {
    if (!ready() || pour) return;
    const src = loop('white'), bp = filter('bandpass', 1500, 1.4), g = gain(0);
    src.connect(bp).connect(g); g.connect(uiBus); g.connect(verb);
    g.gain.setTargetAtTime(0.22, ctx.currentTime, 0.08);
    const id = setInterval(() => bp.frequency.setTargetAtTime(rnd(900, 2600), ctx.currentTime, 0.02), 55);
    pour = { src, g, id };
  },
  pourStop() {
    if (!pour) return;
    const { src, g, id } = pour; pour = null;
    clearInterval(id);
    g.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
    src.stop(ctx.currentTime + 0.6);
  }
};

// Stop the scheduler if the module is ever reloaded during development.
if (import.meta.hot) import.meta.hot.dispose(() => { clearInterval(ticker); audio?.pause(); ctx?.close(); });
