// App state shared by every component, plus the actions that change it.
import { createDemoBackend } from './backend/demo.js';
import { cleanPlot, plotBody, growthAt, today, yesterday, UPS, cost, petalsPerTap, TAP_LINES, hydrated, rateOf, HOUR, stageOf, rollTrait, rollRare, luckyRoll, effects, TRAITS, traitWhat, prismatic, KINDS, PERKS, joyAt, joyMax, joyEvery, ROOTS_JOY, DEW_PETALS, seedsFor, extrasOf, HERB_MAX, PURSE_PETALS, THUMB_HOURS } from './game.js';
import { EVENTS, eventAt, cleanKeeperEvent, RAIN_BOOST, FLUTTER_EVERY, STAR_CHANCE, STAR_PETALS, MOON_REFILL, BEE_EVERY, SNOW_GAP, SNOW_MAX, KEEPER_EVENT_MIN, PRESENCE_EVERY, isHere } from './events.js';
import { isValidUsername, normalizeUsername, USERNAME_HINT } from './username.js';

const env = import.meta.env;
const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID
};

export const S = $state({
  backend: null,
  live: false,
  authReady: false,
  uid: null,
  profile: undefined,        // undefined while loading, null when this login has no garden record
  config: { signupOpen: false, missing: false, event: null },
  event: null,               // the garden event happening now (see events.js), the same for everyone
  online: {},                // uid -> last check-in time, for showing who is here
  gift: null,                // { id, text } a bonus to show over my flower
  plots: {},                 // everyone else's plots, cleaned
  loves: [],
  users: {},                 // admins only
  me: null,                  // my plot (kept locally, saved every few seconds)
  husk: null,                // my pressed or cleared plot while there's no flower: it keeps seeds and the herbarium
  pressed: null,             // { name, kind, seeds, parts } the flower I just pressed, for the replant page
  meLoaded: false,
  meAr: 0,                   // admin revision of my plot: a higher number means the admin changed it
  now: Date.now(),
  slow: Date.now(),
  horizon: null,
  visit: null,               // a friend's flower picked in the garden field, to open on the My flower page
  banner: '',
  sync: '',
  say: '',
  creating: false
});

let dataSubs = [];
let profileSub = null;
let dirty = false, saving = false, tapCount = 0;
let lastTick = Date.now(), flutterMs = 0, beeMs = 0, driftMs = 0, traitMs = 0, giftId = 0, rainSaved = 0;
let snowball = 0, lastHandTap = 0;   // taps in a row during Snowfall

export const lovesFor = id => { const t = today(); return S.loves.filter(l => l.to === id && l.day === t).length; };
export const sentLove = id => { const t = today(); return S.loves.some(l => l.to === id && l.from === S.uid && l.day === t); };
export const isActive = () => !!(S.profile && !S.profile.blocked);
export const isAdmin = () => isActive() && S.profile.role === 'admin';
/** Is this keeper in the garden right now? I always am, while this page is open. */
export const here = (id, now = S.now) => id === S.uid ? true : isHere(S.online[id], now);

/* ---------- start-up and subscriptions ---------- */
let booted = false;
export async function boot() {
  if (booted) return;
  booted = true;
  if (firebaseConfig.apiKey) {
    try {
      const { createFirebaseBackend } = await import('./backend/firebase.js');
      S.backend = createFirebaseBackend(firebaseConfig);
      S.live = true;
    }
    catch (e) { console.error(e); S.banner = `Couldn't start Firebase (${e.code || e.message}). Running the local demo instead.`; }
  }
  if (!S.backend) {
    S.backend = createDemoBackend();
    S.live = false;
    S.banner ||= 'Demo mode: everything is saved in this browser only. Log in as admin / garden or mika / flower, or sign up. Add your Firebase keys to .env to share the garden (see README).';
  }

  S.backend.watchConfig(c => {
    S.config = c ? { signupOpen: c.signupOpen === true, missing: false, event: cleanKeeperEvent(c.event) } : { signupOpen: false, missing: true, event: null };
    checkEvent();
  });

  S.backend.onAuth(u => {
    stopData();
    if (profileSub) { profileSub(); profileSub = null; }
    Object.assign(S, { uid: u ? u.uid : null, profile: u ? undefined : null, me: null, husk: null, pressed: null, meLoaded: false, meAr: 0, plots: {}, loves: [], users: {}, say: '', sync: '' });
    dirty = false;
    S.authReady = true;
    if (!u) return;
    profileSub = S.backend.watchProfile(u.uid, p => {
      const before = S.profile;
      S.profile = p ? { username: String(p.username || ''), role: p.role === 'admin' ? 'admin' : 'player', blocked: p.blocked === true } : null;
      const wasActive = !!(before && !before.blocked);
      const roleChanged = before && S.profile && before.role !== S.profile.role;
      if (isActive() && (!wasActive || roleChanged)) startData();
      if (!isActive()) stopData();
    }, e => { console.error(e); S.profile = null; });
  });

  setInterval(() => { S.now = Date.now(); checkEvent(); }, 1000);
  setInterval(eventTick, 5000);
  setInterval(checkIn, PRESENCE_EVERY);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { lastTick = Date.now(); checkIn(); } });
  window.addEventListener('pagehide', () => { if (S.uid && isActive()) S.backend.setPresence?.(S.uid, 0).catch(() => {}); });
  setInterval(() => { S.slow = Date.now(); }, 20000);
  setInterval(flush, 3000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  window.addEventListener('pagehide', flush);
}

function startData() {
  stopData();
  const lost = e => { console.error(e); S.banner = 'Lost the connection to the garden. Reload the page to reconnect.'; };
  dataSubs.push(S.backend.watchPlots(onPlots, lost));
  dataSubs.push(S.backend.watchLoves(list => {
    const t = today();
    S.loves = (list || []).filter(l => l && typeof l.to === 'string' && typeof l.from === 'string' && l.day === t);
  }));
  if (S.profile.role === 'admin') dataSubs.push(S.backend.watchUsers(m => { S.users = m; }, lost));
  // Presence needs the newer security rules; without them friends just don't show as here.
  if (S.backend.watchPresence) dataSubs.push(S.backend.watchPresence(m => { S.online = m || {}; }, e => console.warn('Presence is off:', e.code || e.message)));
  checkIn();
}

/* ---------- garden events and presence ---------- */
function checkIn() {
  if (!S.uid || !isActive() || document.hidden || !S.backend.setPresence) return;
  S.backend.setPresence(S.uid, Date.now()).catch(() => {});
}

function checkEvent() {
  const e = eventAt(Date.now(), S.config.event);
  const key = e ? `${e.type}@${e.start}` : '';
  const was = S.event ? `${S.event.type}@${S.event.start}` : '';
  if (key === was) return;
  S.event = e;
  lastTick = Date.now(); flutterMs = 0; beeMs = 0; traitMs = 0; snowball = 0;
  if (e && S.me) S.say = EVENTS[e.type].start(S.me.name);
  else if (!e && was && S.me) S.say = `The garden goes quiet again. ${S.me.name} looks happy.`;
}

const gift = text => { S.gift = { id: ++giftId, text }; };

const myStage = (now = Date.now()) => stageOf(growthAt(S.me, now, lovesFor(S.uid)));

const KIND_WORD = { weather: 'turned', fusion: 'fused into something new:', rare: 'did something very rare and turned' };
function catchTrait(id) {
  const t = TRAITS[id];
  const wasPrism = prismatic(S.me);
  // Settle growth so far first: a mutation can change speed and water, and that shouldn't count backwards.
  fold();
  S.me.up.mut = [...S.me.up.mut, id];
  dirty = true; flush();
  const nowPrism = !wasPrism && prismatic(S.me);
  const how = t.kind === 'fusion' ? ` ${TRAITS[t.of[0]].name} and ${TRAITS[t.of[1]].name} came together.` : '';
  S.say = nowPrism
    ? `${S.me.name} caught the last weather trait and shimmers with every colour. It's Prismatic now: double petals for every tap!`
    : `${S.me.name} ${KIND_WORD[t.kind]} ${t.name}: ${t.looks}.${how} That's ${traitWhat(id)}, for good.`;
  gift(nowPrism ? 'Prismatic!' : `${t.name}!`);
}

// Runs every few seconds. Bonuses only build up while this page is open and showing.
function eventTick() {
  const now = Date.now();
  const dt = Math.min(now - lastTick, 15e3);
  lastTick = now;
  if (!S.me || !isActive() || document.hidden) return;
  // Blossoming (and anything else that drifts) brings petals whenever the keeper is here, event or not.
  const drift = effects(S.me).drift;
  if (drift) {
    driftMs += dt;
    while (driftMs >= drift) { driftMs -= drift; S.me.petals += 1; dirty = true; gift('+1 drifting petal'); }
  }
  if (!S.event) return;
  // Each full minute here is a chance to catch this event's trait, or a fusion it can trigger.
  traitMs += dt;
  const minutes = Math.floor(traitMs / 60e3);
  if (minutes) {
    traitMs -= minutes * 60e3;
    const caught = rollTrait(S.me, S.event.type, minutes, myStage(now));
    if (caught) catchTrait(caught);
  }
  if (S.event.type === 'rain') {
    // Rain adds 3x the normal growth on top, even when thirsty: 4x in all when watered, 3x when dry.
    S.me.g += rateOf(S.me, lovesFor(S.uid)) * RAIN_BOOST * dt / HOUR;
    if (now - rainSaved > 30e3) { rainSaved = now; dirty = true; }
  } else if (S.event.type === 'flutter') {
    flutterMs += dt;
    while (flutterMs >= FLUTTER_EVERY) {
      flutterMs -= FLUTTER_EVERY;
      S.me.petals += 1; dirty = true;
      gift('+1 from a butterfly');
    }
  } else if (S.event.type === 'moon') {
    // Night dew: top the water up, never past a full can. Settle growth first so a thirsty
    // flower doesn't grow backwards in time once it has water again.
    fold();
    S.me.w = Math.min(now, S.me.w + dt * MOON_REFILL);
    if (now - rainSaved > 30e3) { rainSaved = now; dirty = true; }
  } else if (S.event.type === 'bees') {
    beeMs += dt;
    while (beeMs >= BEE_EVERY) {
      beeMs -= BEE_EVERY;
      const gain = tend();
      gift(`+${gain} from the bees`);
    }
  }
}

function stopData() {
  dataSubs.forEach(f => f());
  dataSubs = [];
}

function onPlots(m) {
  const others = {};
  for (const [id, d] of Object.entries(m)) if (id !== S.uid) others[id] = cleanPlot(id, d);
  S.plots = others;

  const mine = m[S.uid] ? cleanPlot(S.uid, m[S.uid]) : null;
  const ar = mine ? mine.ar : 0;
  const take = () => { S.me = mine && !mine.gone ? mine : null; S.husk = mine && mine.gone ? mine : null; };
  if (!S.meLoaded) {
    take();
    S.meAr = ar;
    S.meLoaded = true;
    if (S.me) greet();
  } else if (mine && ar > S.meAr) {
    // The garden keeper changed my flower: take their version.
    S.meAr = ar;
    dirty = false;
    take();
    S.say = S.me ? `The garden keeper tended ${S.me.name}.` : '';
  }
}

/* ---------- saving my flower ---------- */
function fold() {
  const now = Date.now();
  S.me.g = growthAt(S.me, now, lovesFor(S.uid));
  S.me.t = now;
}

export async function flush() {
  const p = S.me || S.husk;
  if (!dirty || saving || !p || !S.uid || !isActive()) return;
  dirty = false; saving = true;
  if (S.me) fold();
  if (S.live) S.sync = 'Saving…';
  try {
    await S.backend.savePlot(S.uid, plotBody(p));
    S.sync = S.live ? 'Saved' : 'Saved in this browser';
  } catch (e) {
    console.error(e);
    dirty = true;
    S.sync = 'Not saved yet, retrying';
    // Firebase refused it outright: usually the live security rules are older than the site
    // (for example a new kind of flower). Retrying won't help, so say so plainly.
    if (e?.code === 'permission-denied') {
      S.sync = 'Not saved';
      S.banner = `Your flower couldn't be saved: the garden's server doesn't accept it yet. Ask the keeper to publish the latest rules (npm run deploy). Until then it will be gone when you reload.`;
    }
  }
  saving = false;
}

/* ---------- playing ---------- */
export function greet() {
  if (!S.me) return;
  const now = Date.now();
  if (S.event) S.say = EVENTS[S.event.type].start(S.me.name);
  else if (!hydrated(S.me, now)) S.say = `${S.me.name} is thirsty. Give it some water.`;
  else if (S.me.day !== today()) S.say = `Good to see you. ${S.me.name} is waiting for today's water.`;
  else S.say = `${S.me.name} is resting in the light.`;
}

// One round of tending, by a happy tap or by the bees: petals, lucky rolls and a tiny chance of a rare mutation.
// `hand` is true for your own taps (only those roll a snowball).
function tend(hand = false) {
  let gain = petalsPerTap(S.me);
  const ev = S.event?.type || '';
  if (ev === 'wind') gain *= 2;
  if (ev === 'stars' && Math.random() < STAR_CHANCE) { gain += STAR_PETALS; gift(`+${STAR_PETALS} stardust`); }
  // Northern lights: every mutation the flower has adds a petal.
  if (ev === 'aurora') gain += S.me.up.mut.length;
  // Snowfall: quick taps in a row roll a snowball, one more petal each time, up to SNOW_MAX.
  if (ev === 'snow' && hand) {
    const now = Date.now();
    const was = snowball;
    snowball = now - lastHandTap < SNOW_GAP ? Math.min(SNOW_MAX, snowball + 1) : 0;
    lastHandTap = now;
    gain += snowball;
    if (snowball === SNOW_MAX && was < SNOW_MAX) gift(`Giant snowball! +${SNOW_MAX} a tap`);
  }
  const luck = luckyRoll(S.me);
  if (luck.petals) { gain += luck.petals; gift(`+${luck.petals} ${TRAITS[luck.by]?.name.toLowerCase() || 'lucky clover'}`); }
  S.me.petals += gain;
  dirty = true;
  const rare = rollRare(S.me, 'tap', myStage(), ev);
  if (rare) catchTrait(rare);
  return gain;
}

// Tapping is tending: it earns petals for upgrades but doesn't make the flower grow.
// Only time (while watered) does that. Each tap uses a happy tap; once they're gone it brings just 1 petal.
export function tap() {
  if (!S.me) return 0;
  const now = Date.now(), j = joyAt(S.me, now);
  S.me.taps += 1;
  if (j < 1) {
    S.me.up.joy = j; S.me.up.joyAt = now;
    S.me.petals += 1; dirty = true;
    if (++tapCount % 7 === 0) S.say = `${S.me.name} is content for now. Taps bring just 1 petal until it misses you: a happy tap comes back every ${Math.round(joyEvery(S.me) / 6e3) / 10} minutes.`;
    return 1;
  }
  S.me.up.joy = j - 1; S.me.up.joyAt = now;
  const gain = tend(true);
  if (j - 1 < 1) S.say = `${S.me.name} is content now, and very well looked after. Taps bring just 1 petal for a while. Come back later, or be here when the weather turns.`;
  else if (++tapCount % 7 === 0) S.say = TAP_LINES[Math.floor(Math.random() * TAP_LINES.length)](S.me.name);
  return gain;
}

export function water() {
  if (!S.me || S.me.day === today()) return 0;
  fold();
  S.me.streak = S.me.day === yesterday() ? S.me.streak + 1 : 1;
  const gain = 10 + Math.min(S.me.streak, 7) * 2 + effects(S.me).water + DEW_PETALS * S.me.up.dew;
  S.me.petals += gain;
  S.me.w = Date.now(); S.me.day = today();
  dirty = true; flush();
  S.say = `${S.me.name} drinks it all up and starts growing again. +${gain} petals.${S.me.streak > 1 ? ` That's ${S.me.streak} days in a row.` : ''}`;
  const rare = rollRare(S.me, 'water', myStage(), S.event?.type || '');
  if (rare) catchTrait(rare);
  return gain;
}

export function buy(k) {
  const u = UPS.find(x => x.k === k);
  if (!S.me || !u || S.me.up[k] >= u.max) return;
  const c = cost(u, S.me.up[k]);
  if (S.me.petals < c) return;
  fold();
  if (k === 'chime') {
    // Settle the happy taps earned so far at the old pace before it speeds up.
    const now = Date.now();
    S.me.up.joy = joyAt(S.me, now); S.me.up.joyAt = now;
  }
  S.me.petals -= c; S.me.up[k] += 1;
  dirty = true;
  S.say = `${u.name}: now level ${S.me.up[k]}.`;
}

/* ---------- pressing, seeds and replanting ---------- */
// Seeds, the herbarium, perks and unlocked kinds live on my plot, or on its husk while there's no flower.
const bank = () => (S.me || S.husk)?.up;

/** Press my flower (full bloom only) into the herbarium for seeds. The flower is gone after this. */
export function press() {
  if (!S.me) return;
  fold();
  const p = S.me, g = p.g;
  if (stageOf(g) < 5) return;
  const { parts, total } = seedsFor(p, g);
  p.up.herb = [{ kind: p.kind, name: p.name, born: p.born, at: Date.now(), ex: extrasOf(g), mut: [...p.up.mut] }, ...p.up.herb].slice(0, HERB_MAX);
  p.up.seeds += total;
  p.gone = true;
  S.husk = p; S.me = null;
  S.pressed = { name: p.name, kind: p.kind, seeds: total, parts };
  dirty = true; flush();
}

/** The traits I can carry into a new flower: only right after pressing, from the flower just pressed. */
export function heirlooms() {
  const h = S.husk, last = h?.up.herb[0];
  return h && last && last.born === h.born ? { from: last, slots: h.up.perk.heir } : { from: null, slots: 0 };
}

export function buyPerk(k) {
  const b = bank(), u = PERKS.find(x => x.k === k);
  if (!b || !u || b.perk[k] >= u.costs.length) return false;
  const c = u.costs[b.perk[k]];
  if (b.seeds < c) return false;
  if (k === 'roots' && S.me) {
    // Deeper roots: the extra happy taps are ready at once.
    const now = Date.now();
    S.me.up.joy = joyAt(S.me, now) + ROOTS_JOY; S.me.up.joyAt = now;
  }
  b.seeds -= c; b.perk[k] += 1;
  dirty = true; flush();
  if (S.me) S.say = `${u.name}: now level ${b.perk[k]}. That one stays with every flower you grow.`;
  return true;
}

export function unlockKind(id) {
  const b = bank(), k = KINDS[id];
  if (!b || !k?.seeds || b.kinds.includes(id) || b.seeds < k.seeds) return false;
  b.seeds -= k.seeds; b.kinds = [...b.kinds, id];
  dirty = true; flush();
  return true;
}

/** Plant a new flower. `keep` is the heirloom traits chosen from the flower just pressed. */
export function plant(kind, name, keep = []) {
  const now = Date.now(), old = S.husk;
  const b = old?.up;
  if (KINDS[kind]?.seeds && !b?.kinds.includes(kind)) return;
  const { from, slots } = heirlooms();
  const mut = from ? keep.filter(id => from.mut.includes(id)).slice(0, slots) : [];
  const perk = b?.perk || {};
  // Replanting doesn't break a watering streak.
  const streak = old?.day === today() ? old.streak : old?.day === yesterday() ? old.streak + 1 : 1;
  S.me = cleanPlot(S.uid, {
    kind, name, keeper: S.profile.username, g: THUMB_HOURS * (perk.thumb || 0), t: now, w: now, day: today(), streak,
    petals: 5 + PURSE_PETALS * (perk.purse || 0), born: now, ar: S.meAr,
    up: { mut, seeds: b?.seeds, herb: b?.herb, perk, kinds: b?.kinds, joy: 0, joyAt: now }
  });
  S.me.up.joy = joyMax(S.me);      // a new flower starts happy
  S.husk = null; S.pressed = null;
  dirty = true; flush();
  const kept = mut.length ? ` It carries ${mut.map(id => TRAITS[id].name).join(' and ')} from ${from.name}.` : '';
  S.say = `You plant ${S.me.name} and give it its first water.${kept} Flowers take their time: water it every day and it blooms in about a week.`;
}

export function rename(name) {
  if (!S.me || !name) return;
  S.me.name = name.slice(0, 20);
  dirty = true; flush();
  S.say = `${S.me.name} likes its name.`;
}

export async function sendLove(to) {
  if (!S.uid || sentLove(to)) return;
  const entry = { to, from: S.uid, day: today() };
  S.loves = [...S.loves, entry];
  try { await S.backend.sendLove(S.uid, to, entry.day); }
  catch (e) {
    console.error(e);
    S.loves = S.loves.filter(l => l !== entry);
    S.banner = "Couldn't send love just now. Try again in a moment.";
  }
}

/* ---------- logging in ---------- */
const AUTH_ERR = {
  'auth/invalid-credential': 'Wrong username or password.',
  'auth/wrong-password': 'Wrong username or password.',
  'auth/user-not-found': 'Wrong username or password.',
  'auth/invalid-email': `Usernames are ${USERNAME_HINT}.`,
  'auth/email-already-in-use': 'That username is taken. Try another one.',
  'auth/weak-password': 'Use at least 6 characters for the password.',
  'auth/too-many-requests': 'Too many tries. Wait a minute and try again.',
  'auth/network-request-failed': "Can't reach the garden. Check your connection.",
  'auth/user-disabled': 'This login has been switched off.',
  'auth/operation-not-allowed': 'Username login is not switched on in Firebase yet (Email/Password sign-in).',
  'permission-denied': 'Sign-up is closed right now. Ask the garden keeper for an account.'
};
export const authMessage = e => AUTH_ERR[e?.code] || (e?.code ? `Something went wrong (${e.code}).` : e?.message) || 'Something went wrong.';

function checkUsername(u) {
  if (!isValidUsername(u)) throw new Error(`Usernames are ${USERNAME_HINT}.`);
  return normalizeUsername(u);
}
export async function login(username, password) {
  await S.backend.signIn(checkUsername(username), password);
}
export async function register(username, password) {
  const u = checkUsername(username);
  if (String(password).length < 6) throw new Error('Use at least 6 characters for the password.');
  S.creating = true;
  try { await S.backend.signUp(u, password); }
  finally { S.creating = false; }
}
export async function logout() {
  await flush();
  if (S.uid && S.backend.setPresence) await S.backend.setPresence(S.uid, 0).catch(() => {});
  if (location.hash === '#/admin') location.hash = '#/';
  await S.backend.signOut();
}

/* ---------- garden keeper (admin) ---------- */
function plotFor(uid) {
  if (uid === S.uid) return S.me ? cleanPlot(uid, plotBody(S.me)) : null;
  return S.plots[uid] ? cleanPlot(uid, plotBody(S.plots[uid])) : null;
}

export async function adminEditPlot(uid, patch) {
  const p = plotFor(uid);
  if (!p) return;
  const now = Date.now();
  p.g = growthAt(p, now, lovesFor(uid));
  p.t = now;
  Object.assign(p, patch);
  p.ar += 1;
  if (uid === S.uid) await flush();
  await S.backend.admin.savePlot(uid, plotBody(p));
}
export const adminWater = uid => adminEditPlot(uid, { w: Date.now(), day: today() });
export const adminClearPlot = uid => adminEditPlot(uid, { gone: true });

export async function adminCreateUser(username, password, role) {
  const u = checkUsername(username);
  if (String(password).length < 6) throw new Error('Use at least 6 characters for the password.');
  await S.backend.admin.createUser(u, password, role === 'admin' ? 'admin' : 'player');
}
export const adminSetUser = (uid, patch) => S.backend.admin.setUser(uid, patch);
export const adminSetSignup = open => S.backend.admin.setConfig({ signupOpen: !!open });
export const adminRemoveUser = uid => S.backend.admin.removeUser(uid);
/** Start an event for everyone in the garden, right now. */
export function adminStartEvent(type) {
  const now = Date.now();
  return S.backend.admin.setConfig({ event: { type, start: now, end: now + KEEPER_EVENT_MIN * 60e3 } });
}
export const adminStopEvent = () => S.backend.admin.setConfig({ event: null });
