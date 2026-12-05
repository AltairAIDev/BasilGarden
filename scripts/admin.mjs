#!/usr/bin/env node
// Basil Garden admin tool: seeding and account jobs that need full access to Firebase.
// Needs a service account key saved as service-account.json in the project folder (see README).
//
//   npm run seed -- --admin <username> --password <password> [--samples] [--closed]
//   npm run admin -- create-user <username> <password> [--keeper]
//   npm run admin -- reset-password <username> <new-password>
//   npm run admin -- set-role <username> keeper|player
//   npm run admin -- pause <username>      /  unpause <username>
//   npm run admin -- delete-user <username>
//   npm run admin -- signup open|closed
//   npm run admin -- list

import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { toEmail, normalizeUsername, isValidUsername, USERNAME_HINT } from '../src/lib/username.js';

const HOUR = 36e5, DAY = 864e5;

function fail(msg) { console.error(`\n  ${msg}\n`); process.exit(1); }

// ---------- arguments ----------
const argv = process.argv.slice(2);
const flags = {}, pos = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a.startsWith('--')) {
    const key = a.slice(2), next = argv[i + 1];
    if (next !== undefined && !next.startsWith('--')) { flags[key] = next; i++; } else flags[key] = true;
  } else pos.push(a);
}
const cmd = pos.shift();

const HELP = `
Basil Garden admin tool

  npm run seed -- --admin <username> --password <password> [--samples] [--closed]
      Sets up the garden: the settings document, your keeper (admin) account,
      and with --samples a few sample players with flowers. --closed starts with sign-up closed.

  npm run admin -- create-user <username> <password> [--keeper]
  npm run admin -- reset-password <username> <new-password>
  npm run admin -- set-role <username> keeper|player
  npm run admin -- pause <username>
  npm run admin -- unpause <username>
  npm run admin -- delete-user <username>      (removes the login, flower and love)
  npm run admin -- signup open|closed
  npm run admin -- list
`;
if (!cmd || cmd === 'help' || flags.help) { console.log(HELP); process.exit(0); }

// ---------- connect ----------
const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS || fileURLToPath(new URL('../service-account.json', import.meta.url));
if (!existsSync(keyPath)) {
  fail(`No service account key found at ${keyPath}.
  In the Firebase console open Project settings > Service accounts > Generate new private key,
  and save the file as service-account.json in the project folder. Never share or upload it.`);
}
initializeApp({ credential: cert(JSON.parse(readFileSync(keyPath, 'utf8'))) });
const auth = getAuth();
const db = getFirestore();

// ---------- helpers ----------
function checkName(u) {
  const name = normalizeUsername(u);
  if (!isValidUsername(name)) fail(`"${u}" isn't a valid username. Usernames are ${USERNAME_HINT}.`);
  return name;
}
function checkPassword(p) {
  if (!p || String(p).length < 6) fail('Passwords need at least 6 characters.');
  return String(p);
}
async function findUser(username) {
  try { return await auth.getUserByEmail(toEmail(username)); }
  catch (e) { if (e.code === 'auth/user-not-found') return null; throw e; }
}
async function needUser(username) {
  const u = await findUser(username);
  if (!u) fail(`There's no account called "${username}".`);
  return u;
}
async function upsertAccount(username, password, role) {
  let u = await findUser(username);
  if (u) {
    await auth.updateUser(u.uid, { password, displayName: username });
    console.log(`  Updated the password of "${username}".`);
  } else {
    u = await auth.createUser({ email: toEmail(username), password, displayName: username });
    console.log(`  Created the login "${username}".`);
  }
  const ref = db.collection('users').doc(u.uid);
  const snap = await ref.get();
  await ref.set({ username, role, blocked: false, created: snap.exists ? snap.data().created : Date.now() });
  console.log(`  "${username}" is a ${role === 'admin' ? 'keeper (admin)' : 'player'}.`);
  return u.uid;
}
const randomPassword = () => Math.random().toString(36).slice(2, 8) + Math.random().toString(36).slice(2, 6);
const dayOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// ---------- commands ----------
async function seed() {
  if (!flags.admin || !flags.password) fail('Usage: npm run seed -- --admin <username> --password <password> [--samples] [--closed]');
  const name = checkName(flags.admin), pw = checkPassword(flags.password);
  console.log('\nSeeding the garden…');

  await db.collection('config').doc('app').set({ signupOpen: !flags.closed }, { merge: true });
  console.log(`  Sign-up is ${flags.closed ? 'closed' : 'open'}.`);

  await upsertAccount(name, pw, 'admin');

  if (flags.samples) {
    const now = Date.now(), today = dayOf(new Date());
    const samples = [
      ['mika', 'sunflower', 'Butter', 175, 5, true, 9, { sun: 1 }],
      ['ren', 'lily', 'Moth', 95, 20, false, 6, {}],
      ['ana', 'forget', 'Blue', 330, 2, true, 14, { sun: 3 }],
      ['jo', 'tulip', 'Lantern', 40, 40, false, 3, {}]
    ];
    console.log('\n  Sample players (write these down; remove them later with delete-user):');
    for (const [user, kind, flower, g, wAgo, watered, born, up] of samples) {
      const pw2 = randomPassword();
      const uid = await upsertAccount(user, pw2, 'player');
      await db.collection('plots').doc(uid).set({
        kind, name: flower, keeper: user, g, t: now, w: now - wAgo * HOUR, day: watered ? today : '',
        streak: watered ? 4 : 0, petals: 30, taps: 200, up: { can: 0, sun: 0, song: 0, ...up },
        born: now - born * DAY, ar: 0, gone: false
      });
      console.log(`    ${user.padEnd(6)} password: ${pw2}`);
    }
  }
  console.log(`\nDone. Log in to the site as "${name}" and open the Keeper page.\n`);
}

async function deleteUser(username) {
  const u = await needUser(checkName(username));
  const [to, from] = await Promise.all([
    db.collection('love').where('to', '==', u.uid).get(),
    db.collection('love').where('from', '==', u.uid).get()
  ]);
  const batch = db.batch();
  [...to.docs, ...from.docs].forEach(d => batch.delete(d.ref));
  batch.delete(db.collection('plots').doc(u.uid));
  batch.delete(db.collection('users').doc(u.uid));
  await batch.commit();
  await auth.deleteUser(u.uid);
  console.log(`\n  Deleted "${username}": login, flower and love.\n`);
}

async function list() {
  const [users, plots] = await Promise.all([db.collection('users').get(), db.collection('plots').get()]);
  const flowers = Object.fromEntries(plots.docs.map(d => [d.id, d.data()]));
  console.log('');
  if (users.empty) console.log('  No accounts yet. Run the seed command first.');
  users.docs
    .map(d => ({ id: d.id, ...d.data() }))
    .sort((a, b) => String(a.username).localeCompare(String(b.username)))
    .forEach(u => {
      const f = flowers[u.id];
      const flower = f && !f.gone ? `${f.name} (${f.kind}, ${Math.floor(f.g)} hours of growth when last saved)` : 'no flower';
      console.log(`  ${String(u.username).padEnd(17)} ${u.role === 'admin' ? 'keeper' : 'player'}${u.blocked ? ', paused' : ''}  ${flower}`);
    });
  console.log('');
}

async function setUserDoc(username, patch, msg) {
  const u = await needUser(checkName(username));
  const ref = db.collection('users').doc(u.uid);
  if (!(await ref.get()).exists) fail(`"${username}" has a login but no garden record. Run create-user to rebuild it.`);
  await ref.update(patch);
  console.log(`\n  ${msg}\n`);
}

try {
  switch (cmd) {
    case 'seed': await seed(); break;
    case 'create-user': {
      const name = checkName(pos[0]);
      await upsertAccount(name, checkPassword(pos[1]), flags.keeper || flags.admin ? 'admin' : 'player');
      break;
    }
    case 'reset-password': {
      const name = checkName(pos[0]);
      const u = await needUser(name);
      await auth.updateUser(u.uid, { password: checkPassword(pos[1]) });
      console.log(`\n  New password set for "${name}".\n`);
      break;
    }
    case 'set-role': {
      const role = pos[1] === 'keeper' || pos[1] === 'admin' ? 'admin' : pos[1] === 'player' ? 'player' : null;
      if (!role) fail('Usage: npm run admin -- set-role <username> keeper|player');
      await setUserDoc(pos[0], { role }, `"${pos[0]}" is now a ${role === 'admin' ? 'keeper' : 'player'}.`);
      break;
    }
    case 'pause': await setUserDoc(pos[0], { blocked: true }, `"${pos[0]}" is paused.`); break;
    case 'unpause': await setUserDoc(pos[0], { blocked: false }, `"${pos[0]}" can play again.`); break;
    case 'delete-user': await deleteUser(pos[0]); break;
    case 'signup': {
      if (!['open', 'closed'].includes(pos[0])) fail('Usage: npm run admin -- signup open|closed');
      await db.collection('config').doc('app').set({ signupOpen: pos[0] === 'open' }, { merge: true });
      console.log(`\n  Sign-up is ${pos[0]}.\n`);
      break;
    }
    case 'list': await list(); break;
    default: console.log(HELP); process.exit(1);
  }
  process.exit(0);
} catch (e) {
  fail(`${e.code ? `${e.code}: ` : ''}${e.message}`);
}
