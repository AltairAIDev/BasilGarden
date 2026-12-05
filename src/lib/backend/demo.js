// A pretend backend that lives in this browser's localStorage, used when no Firebase keys are set.
// It behaves like the real one (accounts, roles, sign-up switch) so the whole site can be tried offline.
import { normalizeUsername } from '../username.js';
import { today } from '../game.js';

const KEY = 'basilgarden.demo.v3';
const HOUR = 36e5, DAY = 864e5;
const err = code => Object.assign(new Error(code), { code });
const clone = x => JSON.parse(JSON.stringify(x));

function seed() {
  const now = Date.now(), t = today();
  const users = {
    u_admin: { username: 'admin', role: 'admin', blocked: false, created: now - 20 * DAY, pw: 'garden' },
    u_mika: { username: 'mika', role: 'player', blocked: false, created: now - 9 * DAY, pw: 'flower' },
    u_ren: { username: 'ren', role: 'player', blocked: false, created: now - 6 * DAY, pw: 'flower' },
    u_ana: { username: 'ana', role: 'player', blocked: false, created: now - 14 * DAY, pw: 'flower' },
    u_jo: { username: 'jo', role: 'player', blocked: false, created: now - 3 * DAY, pw: 'flower' }
  };
  const plot = (keeper, kind, name, g, wAgo, watered, born, up = {}) =>
    ({ kind, name, keeper, g, t: now, w: now - wAgo * HOUR, day: watered ? t : '', streak: watered ? 4 : 0, petals: 30, taps: 200, up: { can: 0, sun: 0, song: 0, ...up }, born: now - born * DAY, ar: 0, gone: false });
  return {
    session: null,
    config: { signupOpen: true },
    users,
    plots: {
      u_mika: plot('mika', 'sunflower', 'Butter', 175, 5, true, 9, { sun: 1 }),
      u_ren: plot('ren', 'lily', 'Moth', 95, 20, false, 6),
      u_ana: plot('ana', 'forget', 'Blue', 330, 2, true, 14, { sun: 3 }),
      u_jo: plot('jo', 'tulip', 'Lantern', 40, 40, false, 3)
    },
    loves: [{ to: 'u_mika', from: 'u_ana', day: t }, { to: 'u_ana', from: 'u_mika', day: t }, { to: 'u_ana', from: 'u_ren', day: t }]
  };
}

export function createDemoBackend() {
  let st;
  try { st = JSON.parse(localStorage.getItem(KEY)); } catch (e) { st = null; }
  if (!st || !st.users) st = seed();

  const subs = { auth: new Set(), users: new Set(), config: new Set(), plots: new Set(), loves: new Set(), presence: new Set() };
  // In the demo, mika and ana are always "here", so you can see friends' flowers join in on events.
  const presence = () => ({ ...(st.presence || {}), u_mika: Date.now(), u_ana: Date.now() });
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* private mode */ } };
  const emit = (...keys) => { save(); queueMicrotask(() => keys.forEach(k => subs[k].forEach(f => f()))); };
  const sub = (k, f) => { subs[k].add(f); queueMicrotask(f); return () => subs[k].delete(f); };
  const publicUser = u => ({ username: u.username, role: u.role, blocked: u.blocked, created: u.created });
  const byName = name => Object.entries(st.users).find(([, u]) => u.username === name);
  const isAdmin = () => st.session && st.users[st.session]?.role === 'admin';

  function addUser(username, password, role) {
    const u = normalizeUsername(username);
    if (byName(u)) throw err('auth/email-already-in-use');
    if (String(password).length < 6) throw err('auth/weak-password');
    const uid = `u_${u}_${Date.now().toString(36)}`;
    st.users[uid] = { username: u, role, blocked: false, created: Date.now(), pw: password };
    return uid;
  }

  return {
    live: false,
    onAuth: cb => sub('auth', () => cb(st.session ? { uid: st.session } : null)),
    watchProfile: (uid, cb) => sub('users', () => cb(st.users[uid] ? publicUser(st.users[uid]) : null)),
    watchConfig: cb => sub('config', () => cb(clone(st.config))),

    async signIn(username, password) {
      const hit = byName(normalizeUsername(username));
      if (!hit || hit[1].pw !== password) throw err('auth/invalid-credential');
      st.session = hit[0];
      emit('auth');
    },
    async signUp(username, password) {
      if (!st.config.signupOpen) throw err('permission-denied');
      st.session = addUser(username, password, 'player');
      emit('auth', 'users');
    },
    async signOut() { st.session = null; emit('auth'); },

    watchPlots: cb => sub('plots', () => cb(clone(st.plots))),
    watchLoves: cb => sub('loves', () => cb(clone(st.loves))),
    watchUsers: cb => sub('users', () => cb(Object.fromEntries(Object.entries(st.users).map(([id, u]) => [id, publicUser(u)])))),

    async savePlot(uid, data) {
      if (uid !== st.session || st.users[uid]?.blocked) throw err('permission-denied');
      st.plots[uid] = clone(data);
      emit('plots');
    },
    watchPresence: cb => {
      const off = sub('presence', () => cb(presence()));
      const id = setInterval(() => cb(presence()), 30e3);
      return () => { off(); clearInterval(id); };
    },
    async setPresence(uid, at) {
      st.presence = { ...(st.presence || {}), [uid]: at };
      emit('presence');
    },
    async sendLove(from, to, day) {
      st.loves = st.loves.filter(l => !(l.to === to && l.from === from));
      st.loves.push({ to, from, day });
      emit('loves');
    },

    admin: {
      async createUser(username, password, role) {
        if (!isAdmin()) throw err('permission-denied');
        addUser(username, password, role);
        emit('users');
      },
      async setUser(uid, patch) {
        if (!isAdmin() || !st.users[uid]) throw err('permission-denied');
        Object.assign(st.users[uid], patch);
        emit('users');
      },
      async setConfig(patch) {
        if (!isAdmin()) throw err('permission-denied');
        Object.assign(st.config, patch);
        emit('config');
      },
      async savePlot(uid, data) {
        if (!isAdmin()) throw err('permission-denied');
        st.plots[uid] = clone(data);
        emit('plots');
      },
      async removeUser(uid) {
        if (!isAdmin()) throw err('permission-denied');
        delete st.users[uid];
        delete st.plots[uid];
        st.loves = st.loves.filter(l => l.to !== uid && l.from !== uid);
        emit('users', 'plots', 'loves');
      }
    }
  };
}
