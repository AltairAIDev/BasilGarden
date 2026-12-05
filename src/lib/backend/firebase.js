// The real backend: Firebase Auth (username + password) and Cloud Firestore.
import { initializeApp, deleteApp } from 'firebase/app';
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signOut, deleteUser
} from 'firebase/auth';
import {
  getFirestore, doc, setDoc, updateDoc, collection, onSnapshot, query, where, getDocs, writeBatch
} from 'firebase/firestore';
import { toEmail, normalizeUsername } from '../username.js';

const toMap = snap => { const m = {}; snap.forEach(d => { m[d.id] = d.data(); }); return m; };

export function createFirebaseBackend(cfg) {
  const app = initializeApp(cfg);
  const auth = getAuth(app);
  const db = getFirestore(app);

  return {
    live: true,

    onAuth: cb => onAuthStateChanged(auth, u => cb(u ? { uid: u.uid } : null)),
    watchProfile: (uid, cb, err) => onSnapshot(doc(db, 'users', uid), s => cb(s.exists() ? s.data() : null), err),
    watchConfig: cb => onSnapshot(doc(db, 'config', 'app'), s => cb(s.exists() ? s.data() : null), () => cb(null)),

    async signIn(username, password) {
      await signInWithEmailAndPassword(auth, toEmail(username), password);
    },
    async signUp(username, password) {
      const u = normalizeUsername(username);
      const cred = await createUserWithEmailAndPassword(auth, toEmail(u), password);
      try {
        await setDoc(doc(db, 'users', cred.user.uid), { username: u, role: 'player', blocked: false, created: Date.now() });
      } catch (e) {
        // Sign-up closed (or rules refused): don't leave a half-made login behind.
        await deleteUser(cred.user).catch(() => signOut(auth));
        throw e;
      }
    },
    signOut: () => signOut(auth),

    watchPlots: (cb, err) => onSnapshot(collection(db, 'plots'), s => cb(toMap(s)), err),
    watchLoves: cb => onSnapshot(collection(db, 'love'), s => cb(s.docs.map(d => d.data())), e => console.error(e)),
    watchUsers: (cb, err) => onSnapshot(collection(db, 'users'), s => cb(toMap(s)), err),

    savePlot: (uid, data) => setDoc(doc(db, 'plots', uid), data),
    sendLove: (from, to, day) => setDoc(doc(db, 'love', `${to}__${from}`), { to, from, day }),
    // Who has the garden open: each page checks in every 45 s (see events.js).
    watchPresence: (cb, err) => onSnapshot(collection(db, 'presence'), s => {
      const m = {}; s.forEach(d => { m[d.id] = d.data().at; }); cb(m);
    }, err),
    setPresence: (uid, at) => setDoc(doc(db, 'presence', uid), { at }),

    admin: {
      // A second, throwaway Firebase app creates the login, so the admin stays signed in.
      async createUser(username, password, role) {
        const u = normalizeUsername(username);
        const helper = initializeApp(cfg, `account-helper-${Date.now()}`);
        try {
          const helperAuth = getAuth(helper);
          const cred = await createUserWithEmailAndPassword(helperAuth, toEmail(u), password);
          await setDoc(doc(db, 'users', cred.user.uid), { username: u, role, blocked: false, created: Date.now() });
          await signOut(helperAuth);
        } finally {
          await deleteApp(helper);
        }
      },
      setUser: (uid, patch) => updateDoc(doc(db, 'users', uid), patch),
      setConfig: patch => setDoc(doc(db, 'config', 'app'), patch, { merge: true }),
      savePlot: (uid, data) => setDoc(doc(db, 'plots', uid), data),
      // Removes their garden record, flower and love. The login itself is removed with the admin script.
      async removeUser(uid) {
        const [to, from] = await Promise.all([
          getDocs(query(collection(db, 'love'), where('to', '==', uid))),
          getDocs(query(collection(db, 'love'), where('from', '==', uid)))
        ]);
        const batch = writeBatch(db);
        [...to.docs, ...from.docs].forEach(d => batch.delete(d.ref));
        batch.delete(doc(db, 'plots', uid));
        batch.delete(doc(db, 'presence', uid));
        batch.delete(doc(db, 'users', uid));
        await batch.commit();
      }
    }
  };
}
