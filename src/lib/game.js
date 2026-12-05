// Pure game rules: growth over time, stages, upgrades, dates. No UI, no storage.

// Flowers grow only with time. A watered flower grows 1 growth an hour at normal speed,
// so the numbers below are hours of watered time: a flower watered every day blooms in
// about a week and reaches full bloom in about ten days. Tapping earns petals, not growth.
export const HOUR = 36e5;
export const HYD = 30 * HOUR;                  // one watering keeps a flower growing for 30 hours
export const SONG_HOURS = 6;                   // each "humming" level makes water last 6 hours longer
export const TH = [0, 6, 30, 84, 156, 240];    // growth (watered hours) needed for each stage
export const EXTRA = 72, MAXEX = 4;            // after full bloom: one more blossom every 3 days
export const STAGE = ['Seed', 'Sprout', 'Seedling', 'Bud', 'Bloom', 'Full bloom'];

export const KINDS = {
  sunflower: { label: 'Sunflower', mean: 'adoration', petal: '#f0b02e', pot: '#c47a52' },
  tulip: { label: 'Tulip', mean: 'a confession of love', petal: '#ea7a91', pot: '#8e9fc4' },
  gardenia: { label: 'Gardenia', mean: 'a secret kept close', petal: '#f3ead4', pot: '#c98f86' },
  lily: { label: 'Lily', mean: 'a pure heart', petal: '#b393de', pot: '#86ab95' },
  forget: { label: 'Forget-me-not', mean: 'remember me', petal: '#6f98d4', pot: '#d9a46c' },
  daisy: { label: 'Daisy', mean: 'innocence', petal: '#f7f1e3', pot: '#cfae58' },
  // The OMORI friends' flowers: free to plant from the start, no seeds needed.
  whitetulip: { label: 'White tulip', mean: 'forgiveness', petal: '#f7f4ec', pot: '#9aa7b8' },
  lilyvalley: { label: 'Lily of the valley', mean: 'happiness, come back again', petal: '#fbfaf3', pot: '#8fae9a' },
  gladiolus: { label: 'Gladiolus', mean: 'strength of character', petal: '#ee7f6b', pot: '#b9a07a' },
  rose: { label: 'Rose', mean: 'love, said out loud', petal: '#c8384f', pot: '#7f9a8a' },
  cactus: { label: 'Cactus', mean: 'warmth that endures', petal: '#f08aa8', pot: '#d48a62' },
  // These are unlocked with seeds from pressed flowers (see PERKS below).
  lavender: { label: 'Lavender', mean: 'quiet devotion', petal: '#9b7fd1', pot: '#d8c3a0', seeds: 5 },
  moonflower: { label: 'Moonflower', mean: 'dreaming of you', petal: '#eeeefc', pot: '#5e6f9e', seeds: 8 },
  poppy: { label: 'Poppy', mean: 'sweet dreams', petal: '#e8553a', pot: '#9fb3a0', seeds: 12 },
  camellia: { label: 'Camellia', mean: 'longing for you', petal: '#e98fa6', pot: '#a8968a', seeds: 16 }
};
export const KIND_IDS = Object.keys(KINDS);
const LOCKED_KINDS = KIND_IDS.filter(id => KINDS[id].seeds);

export const DEW_PETALS = 6;                    // each "morning dew" level: petals per watering
export const CLOVER_CHANCE = 0.02, CLOVER_PETALS = 6;   // each "clover" level: chance of a lucky tap
export const CHIME_SPEED = 0.25;               // each "wind chime" level: happy taps come back this much faster
export const UPS = [
  { k: 'can', icon: 'can', name: 'Petal basket', what: '+1 petal for each tap', base: 15, mul: 1.9, max: 4 },
  { k: 'sun', icon: 'window', name: 'Sunny windowsill', what: 'Grows 10% faster', base: 30, mul: 1.7, max: 5 },
  { k: 'song', icon: 'song', name: 'Humming while you water', what: `Water lasts ${SONG_HOURS} hours longer`, base: 50, mul: 2, max: 3 },
  { k: 'dew', icon: 'dew', name: 'Morning dew', what: `+${DEW_PETALS} petals each watering`, base: 40, mul: 1.8, max: 4 },
  { k: 'chime', icon: 'chime', name: 'Wind chime', what: `Happy taps come back ${CHIME_SPEED * 100}% faster`, base: 60, mul: 1.8, max: 3 },
  { k: 'clover', icon: 'clover', name: 'Four-leaf clover', what: `1 in ${1 / CLOVER_CHANCE} more taps brings ${CLOVER_PETALS} extra`, base: 80, mul: 1.9, max: 4 }
];
export const UP_KEYS = UPS.map(u => u.k);
export const cost = (u, lvl) => Math.round(u.base * u.mul ** lvl);

// Happy taps: a flower enjoys being tended, up to a point. Each tap uses one; one comes back every
// few minutes. Once they're used up the flower is content, and a tap brings just 1 petal (no lucky
// rolls, no rare mutations) until it misses you again. Bees and events don't use them.
export const JOY_MAX = 40, JOY_EVERY = 5 * 60e3, ROOTS_JOY = 10;
export const joyMax = p => JOY_MAX + ROOTS_JOY * p.up.perk.roots;
/** Milliseconds for one happy tap to come back (the wind chime makes it quicker). */
export const joyEvery = p => JOY_EVERY / (1 + CHIME_SPEED * (p.up.chime || 0));
export const joyAt = (p, now) => Math.min(joyMax(p), p.up.joy + Math.max(0, now - p.up.joyAt) / joyEvery(p));
/** Milliseconds until the meter is full again. */
export const joyFullIn = (p, now) => Math.max(0, (joyMax(p) - joyAt(p, now)) * joyEvery(p));

// Pressing: a flower at full bloom can be pressed into the herbarium, a keepsake album that stays
// across replants. Pressing gives seeds, spent on perks that every later flower keeps, and on new
// kinds of flower. The upgrades bought with petals start over with each new flower.
export const HERB_MAX = 48;
export const PURSE_PETALS = 60, THUMB_HOURS = 12;
// Petals left over when you press turn into seeds too: one for every 400, up to 5. So petals still
// matter once every upgrade is bought.
export const SPARE_PETALS = 400, SPARE_MAX = 5;
export const CHARM_BOOST = 0.25;   // each "weather charm" level: weather traits are caught this much more often
export const PERKS = [
  { k: 'roots', name: 'Deep roots', what: `+${ROOTS_JOY} happy taps`, costs: [3, 5, 8] },
  { k: 'purse', name: 'Seed purse', what: `New flowers start with ${PURSE_PETALS} more petals`, costs: [2, 4, 6] },
  { k: 'thumb', name: 'Green thumb', what: `New flowers start ${THUMB_HOURS} hours grown`, costs: [4, 6, 9] },
  { k: 'heir', name: 'Heirloom', what: 'Keep one more trait when you replant', costs: [6, 12] },
  { k: 'charm', name: 'Weather charm', what: `Catch traits in the weather ${CHARM_BOOST * 100}% more often`, costs: [4, 7, 11] },
  { k: 'press', name: 'Flower press', what: '+1 seed each time you press a flower', costs: [5, 9, 14] }
];

// Mutations ("traits"): things a flower picks up for good. They're stored as up.mut (a list of ids)
// so the security rules, which only allow fixed top-level plot fields, don't need to change.
// Three kinds:
//  - weather: caught while the keeper is here during that event. perMin is the chance for each full
//    minute here. Events are short (5 min, Starfall 3), so staying for a whole one catches a common
//    trait about 1 time in 4, and Starlit about 1 in 5. All six together make the flower Prismatic.
//  - fusion: once a flower has both of its weather traits, either of their events can fuse them into
//    something rarer (perMin again). The two traits stay; the fusion is added on top.
//    The first six together make the flower Prismatic. The rarer skies (snow, rainbow, northern
//    lights) have traits too, but Prismatic doesn't need them, so it never gets harder to keep.
//    A rainbow can bring any missing weather trait (RAINBOW_ANY a minute each), not just its own.
//  - rare: no event needed. Each tap (or each daily watering) has a 1 in `odds` chance. One with
//    `during` can only happen while that event is on.
// Seeds can't catch anything yet. Each mutation has its own effects (fx), totalled by effects():
//   tap: + petals per tap     grow: + growth speed (0.1 = 10%)   hyd: + hours each watering lasts
//   water: + petals per watering   lucky: [chance, petals] extra roll on every tap
//   drift: a petal every this many ms while the keeper is here   mult: × petals per tap
export const TRAITS = {
  dewy: { name: 'Dewy', kind: 'weather', from: 'rain', perMin: 0.056, fx: { hyd: 4 }, looks: 'beads of rain on its petals' },
  breezy: { name: 'Breezy', kind: 'weather', from: 'wind', perMin: 0.056, fx: { tap: 1 }, looks: 'petals that drift on a breeze of their own' },
  pollinated: { name: 'Pollinated', kind: 'weather', from: 'flutter', perMin: 0.056, fx: { grow: 0.1 }, looks: 'golden pollen and a butterfly that stayed' },
  starlit: { name: 'Starlit', kind: 'weather', from: 'stars', perMin: 0.072, fx: { tap: 2 }, looks: 'a soft golden glow and a few stars' },
  moonlit: { name: 'Moonlit', kind: 'weather', from: 'moon', perMin: 0.056, fx: { water: 8 }, looks: 'a pale crescent moon resting behind it' },
  honeyed: { name: 'Honeyed', kind: 'weather', from: 'bees', perMin: 0.056, fx: { lucky: [0.1, 5] }, looks: 'drops of honey and a sleepy bee' },
  snowy: { name: 'Snowy', kind: 'weather', from: 'snow', perMin: 0.056, fx: { tap: 1, hyd: 2 }, looks: 'a little cap of snow that never melts' },
  iridescent: { name: 'Iridescent', kind: 'weather', from: 'rainbow', perMin: 0.08, fx: { lucky: [0.05, 12] }, looks: 'petals with a shifting rainbow sheen' },
  auroral: { name: 'Auroral', kind: 'weather', from: 'aurora', perMin: 0.07, fx: { grow: 0.15 }, looks: 'ribbons of green and violet light drifting off its petals' },

  frosted: { name: 'Frosted', kind: 'fusion', of: ['dewy', 'moonlit'], perMin: 0.04, fx: { hyd: 8, water: 6 }, looks: 'silver frost on its petals that never melts' },
  blossoming: { name: 'Blossoming', kind: 'fusion', of: ['breezy', 'pollinated'], perMin: 0.04, fx: { drift: 30e3 }, looks: 'tiny new blossoms that keep floating off it' },
  celestial: { name: 'Celestial', kind: 'fusion', of: ['starlit', 'moonlit'], perMin: 0.04, fx: { lucky: [0.125, 8] }, looks: 'a little ring of stars circling its head' },
  gilded: { name: 'Gilded', kind: 'fusion', of: ['pollinated', 'honeyed'], perMin: 0.04, fx: { tap: 3, grow: 0.05 }, looks: 'petals edged in gold leaf' },
  crystalline: { name: 'Crystalline', kind: 'fusion', of: ['snowy', 'starlit'], perMin: 0.04, fx: { tap: 2, hyd: 4 }, looks: 'petals turned to clear ice that catches the light' },
  cosy: { name: 'Cosy', kind: 'fusion', of: ['snowy', 'honeyed'], perMin: 0.04, fx: { water: 10, grow: 0.05 }, looks: 'a tiny knitted scarf and a warm glow against the cold' },
  radiant: { name: 'Radiant', kind: 'fusion', of: ['iridescent', 'auroral'], perMin: 0.04, fx: { tap: 3, lucky: [0.1, 10] }, looks: 'a halo that shifts through every colour of the night sky' },

  golden: { name: 'Golden', kind: 'rare', on: 'tap', odds: 3000, fx: { mult: 2 }, looks: 'the whole flower turned to warm gold' },
  twilight: { name: 'Twilight', kind: 'rare', on: 'water', odds: 30, fx: { grow: 0.2, hyd: 6 }, looks: 'petals the colour of the sky just after sunset' },
  frostbloom: { name: 'Frostbloom', kind: 'rare', on: 'tap', during: 'snow', odds: 250, fx: { tap: 2, drift: 20e3 }, looks: 'the whole flower turned to pale blue ice' }
};
export const TRAIT_IDS = Object.keys(TRAITS);
export const traitsOf = kind => TRAIT_IDS.filter(id => TRAITS[id].kind === kind);
export const WEATHER_IDS = traitsOf('weather'), FUSION_IDS = traitsOf('fusion'), RARE_IDS = traitsOf('rare');
// The six garden-weather traits that make a flower Prismatic, and the rarer skies' traits that don't.
export const PRISM_IDS = ['dewy', 'breezy', 'pollinated', 'starlit', 'moonlit', 'honeyed'];
export const SKY_IDS = WEATHER_IDS.filter(id => !PRISM_IDS.includes(id));
export const PRISM_MULT = 2;
export const RAINBOW_ANY = 0.015;   // keep in step with events.js
export const traitFor = type => WEATHER_IDS.find(id => TRAITS[id].from === type) || '';
export const prismatic = p => PRISM_IDS.every(id => p.up.mut.includes(id));

const pct = x => `${Math.round(x * 100)}%`;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** One effect list in words: "+2 petals per tap, grows 10% faster". */
export function fxText(fx) {
  const out = [];
  if (fx.tap) out.push(`+${plural(fx.tap, 'petal')} per tap`);
  if (fx.mult) out.push(`×${fx.mult} petals per tap`);
  if (fx.lucky) out.push(`1 in ${Math.round(1 / fx.lucky[0])} taps brings ${fx.lucky[1]} extra`);
  if (fx.grow) out.push(`grows ${pct(fx.grow)} faster`);
  if (fx.hyd) out.push(`water lasts ${plural(fx.hyd, 'hour')} longer`);
  if (fx.water) out.push(`+${plural(fx.water, 'petal')} each watering`);
  if (fx.drift) out.push(`a petal every ${fx.drift / 1000} seconds while you're here`);
  return out.join(', ');
}
export const traitWhat = id => fxText(TRAITS[id].fx);
/** How to get a mutation, in words, for the collection's hints. */
export function traitHow(id, EVENTS = {}) {
  const t = TRAITS[id];
  if (t.kind === 'weather') return `Be here during ${EVENTS[t.from]?.name || 'its event'}`;
  if (t.kind === 'fusion') return `Have ${TRAITS[t.of[0]].name} and ${TRAITS[t.of[1]].name}, then be here during either one's event`;
  if (t.during) return `A 1 in ${t.odds.toLocaleString()} chance on any tap during ${EVENTS[t.during]?.name || 'its event'}`;
  return t.on === 'tap' ? `A 1 in ${t.odds.toLocaleString()} chance on any tap` : `A 1 in ${t.odds} chance each time you water`;
}

/** Every mutation's effects added up, Prismatic included. */
export function effects(p) {
  const e = { tap: 0, mult: 1, grow: 0, hyd: 0, water: 0, lucky: [], drift: 0 };
  for (const id of p.up.mut) {
    const fx = TRAITS[id].fx;
    e.tap += fx.tap || 0; e.grow += fx.grow || 0; e.hyd += fx.hyd || 0; e.water += fx.water || 0;
    if (fx.mult) e.mult *= fx.mult;
    if (fx.lucky) e.lucky.push({ id, chance: fx.lucky[0], petals: fx.lucky[1] });
    if (fx.drift) e.drift = e.drift ? Math.min(e.drift, fx.drift) : fx.drift;
  }
  if (prismatic(p)) e.mult *= PRISM_MULT;
  return e;
}
export const petalsPerTap = p => { const e = effects(p); return (1 + p.up.can + e.tap) * e.mult; };

/** The seeds pressing this flower would give, as [reason, seeds] pairs, plus the total.
    `g` is its growth now. Only flowers at full bloom can be pressed. */
export function seedsFor(p, g) {
  const parts = [['full bloom', 3]];
  const ex = extrasOf(g);
  if (ex) parts.push([ex === 1 ? 'an extra blossom' : `${ex} extra blossoms`, ex]);
  const m = Math.floor(p.up.mut.length / 2);
  if (m) parts.push([`${p.up.mut.length} traits`, m]);
  if (prismatic(p)) parts.push(['Prismatic', 2]);
  const spare = Math.min(SPARE_MAX, Math.floor(p.petals / SPARE_PETALS));
  if (spare) parts.push([`${(spare * SPARE_PETALS).toLocaleString()} spare petals`, spare]);
  if (!p.up.herb.some(h => h.kind === p.kind)) parts.push([`your first ${KINDS[p.kind].label.toLowerCase()}`, 2]);
  if (p.up.perk.press) parts.push(['your flower press', p.up.perk.press]);
  return { parts, total: parts.reduce((n, [, x]) => n + x, 0) };
}

/** What a garden event could give this flower right now: its weather trait if missing, plus any
    fusion it's ready for (both halves owned) that this event can trigger. A rainbow can also bring
    any other missing weather trait. */
export function chancesFor(p, type, stage) {
  if (stage < 1) return [];
  const own = id => p.up.mut.includes(id);
  const base = traitFor(type);
  const out = base && !own(base) ? [base] : [];
  if (type === 'rainbow') for (const id of WEATHER_IDS) if (id !== base && !own(id)) out.push(id);
  for (const id of FUSION_IDS) {
    const t = TRAITS[id];
    if (!own(id) && t.of.every(own) && t.of.some(of => TRAITS[of].from === type)) out.push(id);
  }
  return out;
}

/** Roll for what an event could give over `minutes` full minutes of the keeper being here.
    Returns the id caught, or ''. `rand` can be swapped out in tests. */
export function rollTrait(p, type, minutes, stage, rand = Math.random) {
  const ids = chancesFor(p, type, stage);
  const charm = 1 + CHARM_BOOST * (p.up.perk.charm || 0);
  const chance = id => charm * (TRAITS[id].kind === 'weather' && TRAITS[id].from !== type ? RAINBOW_ANY : TRAITS[id].perMin);
  for (let i = 0; i < minutes; i++) for (const id of ids) if (rand() < chance(id)) return id;
  return '';
}

/** Roll for a rare mutation on a tap or a watering, during event `ev` (or none). Returns the id caught, or ''. */
export function rollRare(p, on, stage, ev = '', rand = Math.random) {
  if (stage < 1) return '';
  for (const id of RARE_IDS) {
    const t = TRAITS[id];
    if (t.during && t.during !== ev) continue;
    if (t.on === on && !p.up.mut.includes(id) && rand() < 1 / t.odds) return id;
  }
  return '';
}

/** The extra petals from lucky rolls on one tap, with what brought them: a mutation's id, or 'clover'. */
export function luckyRoll(p, rand = Math.random) {
  let petals = 0, by = '';
  for (const l of effects(p).lucky) if (rand() < l.chance) { petals += l.petals; by ||= l.id; }
  if (p.up.clover && rand() < CLOVER_CHANCE * p.up.clover) { petals += CLOVER_PETALS; by ||= 'clover'; }
  return { petals, by };
}
// Other people's plots are untrusted: keep only known trait ids, once each.
const cleanMut = m => (Array.isArray(m) ? [...new Set(m.filter(id => typeof id === 'string' && Object.hasOwn(TRAITS, id)))] : []);
const cleanHerb = h => (Array.isArray(h) ? h : []).filter(x => x && KINDS[x.kind]).slice(0, HERB_MAX).map(x => ({
  kind: x.kind, name: String(x.name || 'A flower').slice(0, 20), born: num(x.born), at: num(x.at),
  ex: Math.max(0, Math.min(MAXEX, Math.floor(num(x.ex)))), mut: cleanMut(x.mut)
}));
const cleanPerk = k => Object.fromEntries(PERKS.map(u => [u.k, Math.max(0, Math.min(u.costs.length, Math.floor(num(k?.[u.k]))))]));
const cleanKinds = k => (Array.isArray(k) ? [...new Set(k.filter(id => LOCKED_KINDS.includes(id)))] : []);

export const TAP_LINES = [
  n => `${n} sways a little.`,
  n => `You brush a speck of dirt off ${n}'s leaves.`,
  n => `You hum something soft. ${n} seems to listen.`,
  n => `${n} leans toward the light.`,
  n => `A tiny beetle wanders off ${n}. Good riddance.`,
  n => `${n} looks very proud of itself.`,
  n => `The soil smells like rain.`
];

const pad = n => String(n).padStart(2, '0');
export const dayOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => dayOf(new Date());
export const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dayOf(d); };

const num = (x, d = 0) => (x !== null && x !== undefined && x !== '' && Number.isFinite(+x)) ? +x : d;
const lvl = (x, k) => Math.max(0, Math.min(UPS.find(u => u.k === k).max, Math.floor(num(x))));

/** Turn any stored plot (possibly from someone else) into a safe, complete object. */
export function cleanPlot(id, d) {
  d = d || {};
  const up = d.up || {};
  const now = Date.now();
  return {
    id,
    kind: KINDS[d.kind] ? d.kind : 'daisy',
    name: String(d.name || 'A flower').slice(0, 20),
    keeper: String(d.keeper || 'someone').slice(0, 16),
    g: Math.max(0, num(d.g)),
    t: Math.min(now, num(d.t, now)),
    w: Math.min(now, num(d.w)),
    day: typeof d.day === 'string' ? d.day.slice(0, 10) : '',
    streak: Math.max(0, Math.floor(num(d.streak))),
    petals: Math.max(0, num(d.petals)),
    taps: Math.max(0, Math.floor(num(d.taps))),
    up: {
      ...Object.fromEntries(UP_KEYS.map(k => [k, lvl(up[k], k)])), mut: cleanMut(up.mut),
      // Kept across replants: seeds, the herbarium, seed perks and unlocked kinds.
      seeds: Math.max(0, Math.floor(num(up.seeds))), herb: cleanHerb(up.herb), perk: cleanPerk(up.perk), kinds: cleanKinds(up.kinds),
      // Happy taps (older flowers have none stored: they start full).
      joy: Math.max(0, Math.min(JOY_MAX + ROOTS_JOY * 3, num(up.joy, JOY_MAX + ROOTS_JOY * 3))), joyAt: Math.min(now, num(up.joyAt))
    },
    born: num(d.born, now),
    ar: Math.max(0, Math.floor(num(d.ar))),
    gone: d.gone === true
  };
}

/** The fields that get stored. */
export const plotBody = p => ({
  kind: p.kind, name: p.name, keeper: p.keeper, g: p.g, t: p.t, w: p.w, day: p.day,
  streak: p.streak, petals: p.petals, taps: p.taps,
  up: {
    ...Object.fromEntries(UP_KEYS.map(k => [k, p.up[k]])), mut: [...p.up.mut],
    seeds: p.up.seeds, herb: p.up.herb.map(h => ({ ...h, mut: [...h.mut] })), perk: { ...p.up.perk }, kinds: [...p.up.kinds],
    joy: p.up.joy, joyAt: p.up.joyAt
  }, born: p.born, ar: p.ar, gone: p.gone
});

/** Growth per watered hour: 1 at normal speed, +10% per windowsill level and growth from mutations
    (added together), then +10% per friend's love (up to 5). */
export const rateOf = (p, loves) => (1 + 0.1 * p.up.sun + effects(p).grow) * (1 + 0.1 * Math.min(loves, 5));
export const hydOf = p => HYD + (p.up.song * SONG_HOURS + effects(p).hyd) * HOUR;
export const hydrated = (p, now) => now < p.w + hydOf(p);
export const growthAt = (p, now, loves) => p.g + rateOf(p, loves) * Math.max(0, Math.min(now, p.w + hydOf(p)) - p.t) / HOUR;
export const stageOf = g => { let s = 0; TH.forEach((v, i) => { if (g >= v) s = i; }); return s; };
export const extrasOf = g => g < TH[5] ? 0 : Math.min(MAXEX, Math.floor((g - TH[5]) / EXTRA));

/** "about 2 days 5 hours" */
export function duration(hours) {
  if (hours < 1) return 'under an hour';
  const h = Math.ceil(hours);
  if (h < 24) return `about ${h} hour${h === 1 ? '' : 's'}`;
  const d = Math.floor(h / 24), r = h % 24;
  return `about ${d} day${d === 1 ? '' : 's'}${r ? ` ${r} hour${r === 1 ? '' : 's'}` : ''}`;
}

/** Progress toward the next milestone, for the growth bar. `rate` is growth per hour. */
export function progress(g, rate = 1) {
  const s = stageOf(g), ex = extrasOf(g);
  const wait = need => duration(need / rate);
  if (s < 5) return { pct: (g - TH[s]) / (TH[s + 1] - TH[s]), next: `${STAGE[s + 1]} in ${wait(TH[s + 1] - g)} of water` };
  if (ex < MAXEX) {
    const base = TH[5] + ex * EXTRA;
    return { pct: (g - base) / EXTRA, next: `Another blossom in ${wait(base + EXTRA - g)} of water` };
  }
  return { pct: 1, next: 'As full as a flower can be. Keep tending it anyway.' };
}
