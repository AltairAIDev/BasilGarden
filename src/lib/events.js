// Garden events: weather and visitors that everyone sees at the same moment.
// Like quick weather in a farming game: short events, often. The schedule is worked out from the
// clock alone (20-minute slots), so every player's browser agrees on it without any server. A keeper can also start one for everyone (stored in config/app).
// An event only helps a flower while its keeper has the garden open.

const MIN = 6e4;

export const EVENTS = {
  rain: {
    name: 'Spring rain',
    short: 'Rain-fed',
    len: 5, weight: 32,                 // minutes it lasts; how often it comes, against the others
    blurb: 'Flowers whose keeper is here grow 4× as fast, even when thirsty.',
    start: n => `It's starting to rain. While you're here, ${n} drinks it in and grows 4× as fast.`
  },
  wind: {
    name: 'Petal wind',
    short: 'Windswept',
    len: 5, weight: 20,
    blurb: 'Every tap brings double petals for keepers who are here.',
    start: n => `A warm wind full of petals. While it blows, every tap on ${n} brings double petals.`
  },
  flutter: {
    name: 'Butterfly visit',
    short: 'Visited',
    len: 5, weight: 20,
    blurb: 'Butterflies bring a petal every 20 seconds to flowers whose keeper is here.',
    start: n => `Butterflies are visiting the garden. Stay a while: they bring ${n} a petal every 20 seconds.`
  },
  stars: {
    name: 'Starfall',
    short: 'Stargazing',
    len: 3, weight: 10,                 // the rare one
    blurb: 'Stars are falling. Each tap has a 1 in 5 chance of 5 stardust petals for keepers who are here.',
    start: n => `Stars are falling over the garden. Each tap on ${n} might catch some stardust.`
  },
  moon: {
    name: 'Moonlit night',
    short: 'Moon-dewed',
    len: 5, weight: 10,
    blurb: 'Night dew tops up the water of flowers whose keeper is here: an hour of water every minute.',
    start: n => `The moon is up and the dew is settling. While you're here, ${n} sips an hour of water every minute.`
  },
  bees: {
    name: 'Bee hum',
    short: 'Bee-tended',
    len: 4, weight: 8,
    blurb: 'Bees tend the flowers of keepers who are here: a free tap every 6 seconds.',
    start: n => `Bees are humming through the garden. While you're here, they tend ${n} for you.`
  },
  snow: {
    name: 'Snowfall',
    short: 'Snow-kissed',
    len: 5, weight: 10, winter: 3,      // three times as likely in December, January and February
    blurb: 'Tap quickly to roll a snowball: each tap in a row brings 1 more petal than the last, up to +8, for keepers who are here.',
    start: n => `It's snowing! Tap ${n} quickly to roll a snowball: every tap in a row brings one more petal.`
  },
  rainbow: {
    name: 'Rainbow',
    short: 'Rainbow-lit',
    len: 3, weight: 5,                  // rare, like Starfall
    blurb: 'A rainbow over the garden. Flowers whose keeper is here might catch any weather trait they are missing.',
    start: n => `A rainbow! While it lasts, ${n} could catch any weather trait it's still missing.`
  },
  aurora: {
    name: 'Northern lights',
    short: 'Aurora-touched',
    len: 4, weight: 5,
    blurb: 'Ribbons of light in the sky. Every tap brings 1 extra petal for each mutation the flower has, for keepers who are here.',
    start: n => `The northern lights are out. Every mutation ${n} has adds a petal to each tap.`
  }
};
export const EVENT_TYPES = Object.keys(EVENTS);
export const RAIN_BOOST = 3;        // rain adds 3× the normal growth rate on top (4× in all)
export const FLUTTER_EVERY = 20e3;  // ms between butterfly petals
export const STAR_CHANCE = 0.2, STAR_PETALS = 5;
export const MOON_REFILL = 60;      // the moon adds this many ms of water per ms here (an hour a minute)
export const BEE_EVERY = 6e3;       // ms between free taps from the bees
export const SNOW_GAP = 1500;       // ms between taps that still count as "in a row" for a snowball
export const SNOW_MAX = 8;          // the most extra petals a snowball adds to one tap
export const RAINBOW_ANY = 0.015;   // per minute, for each weather trait a rainbow could bring that isn't its own
export const KEEPER_EVENT_MIN = 5;  // how long a keeper-started event lasts
const SLOT = 20 * MIN;              // one chance of weather every 20 minutes

// Seasonal weather: some events come more often in some months (UTC, so every browser agrees).
const isWinter = t => [11, 0, 1].includes(new Date(t).getUTCMonth());
const weightOf = (type, t) => EVENTS[type].weight * (EVENTS[type].winter && isWinter(t) ? EVENTS[type].winter : 1);

// A small integer hash, the same in every browser.
function hash(n) {
  let x = (n ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}

/** The scheduled event of one 20-minute slot, or null. About 6 in 7 slots bring one, starting
    0 to 10 minutes in, so an event never runs into the next slot. That's one every 23 minutes on
    average: rain most often, Starfall, Rainbow and Northern lights a few times a day. */
function slotEvent(slot) {
  const h = hash(slot);
  if (h % 100 >= 85) return null;
  const t0 = slot * SLOT;
  const total = EVENT_TYPES.reduce((n, t) => n + weightOf(t, t0), 0);
  let pick = (h >>> 8) % total, type = EVENT_TYPES[0];
  for (const t of EVENT_TYPES) { const w = weightOf(t, t0); if (pick < w) { type = t; break; } pick -= w; }
  const start = slot * SLOT + ((h >>> 20) % 11) * MIN;
  return { type, start, end: start + EVENTS[type].len * MIN, by: 'sky' };
}

/** A keeper's event from the config document, if it's well formed. */
export function cleanKeeperEvent(e) {
  if (!e || !EVENTS[e.type] || !Number.isFinite(e.start) || !Number.isFinite(e.end)) return null;
  return { type: e.type, start: e.start, end: e.end, by: 'keeper' };
}

/** What is happening right now: a keeper's event wins over the sky's schedule. */
export function eventAt(now, keeper) {
  if (keeper && now >= keeper.start && now < keeper.end) return keeper;
  const e = slotEvent(Math.floor(now / SLOT));
  return e && now >= e.start && now < e.end ? e : null;
}

/** The next scheduled event after `now`, looking up to a day ahead. */
export function nextEvent(now) {
  for (let s = Math.floor(now / SLOT); s < Math.floor(now / SLOT) + 72; s++) {
    const e = slotEvent(s);
    if (e && e.start > now) return e;
  }
  return null;
}

/** "4:32" under 10 minutes (events are short, so count down), else "12 min", "1 h 5 min" */
export function mins(ms) {
  if (ms < 10 * MIN) { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  const m = Math.max(1, Math.ceil(ms / MIN));
  return m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`;
}

/** Presence: a keeper counts as here if their page checked in within the last 2 minutes. */
export const PRESENCE_EVERY = 45e3, PRESENCE_FRESH = 120e3;
export const isHere = (at, now) => Number.isFinite(at) && now - at < PRESENCE_FRESH;
