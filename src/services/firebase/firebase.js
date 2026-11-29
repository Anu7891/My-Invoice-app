// ============================================================================
// Free cloud database: Google Firebase (Firestore + Google sign-in).
//
// Data layout (only the signed-in user can read/write their own data —
// see firestore.rules):
//   users/{uid}/invoices/{invoiceId}   one document per invoice
//   users/{uid}/meta/clients           { list: [...] }
//   users/{uid}/meta/settings          { settings: {...}, itemTemplates: [...] }
//
// Project config lives in ./firebaseConfig.js (or REACT_APP_FIREBASE_* in a .env file).
// If it is empty the app keeps working on this device only.
// Firebase is loaded lazily, so it costs nothing when not configured.
// ============================================================================

import defaults from './config';

const env = process.env;
const config = {
  apiKey: env.REACT_APP_FIREBASE_API_KEY || defaults.apiKey,
  authDomain: env.REACT_APP_FIREBASE_AUTH_DOMAIN || defaults.authDomain,
  projectId: env.REACT_APP_FIREBASE_PROJECT_ID || defaults.projectId,
  storageBucket: env.REACT_APP_FIREBASE_STORAGE_BUCKET || defaults.storageBucket,
  messagingSenderId: env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID || defaults.messagingSenderId,
  appId: env.REACT_APP_FIREBASE_APP_ID || defaults.appId,
};

export const cloudConfigured = Boolean(config.apiKey && config.projectId && config.appId);

let ctxPromise = null;

/** Loads Firebase once and returns { auth, db, fa (auth fns), fs (firestore fns) }. */
function ctx() {
  if (!cloudConfigured) return Promise.reject(new Error('Cloud database is not configured.'));
  if (!ctxPromise) {
    ctxPromise = (async () => {
      const [{ initializeApp }, fa, fs] = await Promise.all([
        import('firebase/app'),
        import('firebase/auth'),
        import('firebase/firestore'),
      ]);
      const app = initializeApp(config);
      const auth = fa.getAuth(app);
      let db;
      try {
        // Offline support: reads come from a local cache, writes queue up and
        // sync automatically when the internet is back.
        db = fs.initializeFirestore(app, {
          ignoreUndefinedProperties: true,
          localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }),
        });
      } catch (e) {
        db = fs.initializeFirestore(app, { ignoreUndefinedProperties: true });
      }
      // Local testing with the Firebase emulators: REACT_APP_FIREBASE_EMULATOR=1
      if (process.env.REACT_APP_FIREBASE_EMULATOR === '1') {
        fa.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
        fs.connectFirestoreEmulator(db, '127.0.0.1', 8080);
      }
      return { auth, db, fa, fs };
    })();
  }
  return ctxPromise;
}

// ---------------------------------------------------------------- auth
export async function watchUser(callback) {
  const { auth, fa } = await ctx();
  // Finish a redirect sign-in (used on phones) if one is in progress
  fa.getRedirectResult(auth).catch(() => {});
  return fa.onAuthStateChanged(auth, (u) =>
    callback(u ? { uid: u.uid, name: u.displayName, email: u.email, photo: u.photoURL } : null)
  );
}

export async function signIn() {
  const { auth, fa } = await ctx();
  const provider = new fa.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    await fa.signInWithPopup(auth, provider);
  } catch (e) {
    // Pop-ups are often blocked on phones — fall back to a full-page redirect
    if (
      [
        'auth/popup-blocked',
        'auth/operation-not-supported-in-this-environment',
        'auth/cancelled-popup-request',
      ].includes(e.code)
    ) {
      await fa.signInWithRedirect(auth, provider);
      return;
    }
    if (e.code === 'auth/popup-closed-by-user') return;
    throw e;
  }
}

export async function signOut() {
  const { auth, fa } = await ctx();
  await fa.signOut(auth);
}

// ---------------------------------------------------------------- invoices (CRUD)
const invoicesCol = (c, uid) => c.fs.collection(c.db, 'users', uid, 'invoices');
const invoiceDoc = (c, uid, id) => c.fs.doc(c.db, 'users', uid, 'invoices', id);

/** Live list of invoices. Calls onData(list, { fromCache }) on every change. Returns unsubscribe. */
export async function subscribeInvoices(uid, onData, onError) {
  const c = await ctx();
  return c.fs.onSnapshot(
    invoicesCol(c, uid),
    { includeMetadataChanges: true },
    (snap) =>
      onData(
        snap.docs.map((d) => ({ ...d.data(), id: d.id })),
        { fromCache: snap.metadata.fromCache, pending: snap.metadata.hasPendingWrites }
      ),
    onError
  );
}

/** Create or update (upsert). */
export async function saveInvoice(uid, invoice) {
  const c = await ctx();
  const { total, ...data } = invoice;
  await c.fs.setDoc(invoiceDoc(c, uid, invoice.id), { ...data, updatedAt: new Date().toISOString() });
}

export async function updateInvoice(uid, id, changes) {
  const c = await ctx();
  await c.fs.updateDoc(invoiceDoc(c, uid, id), { ...changes, updatedAt: new Date().toISOString() });
}

export async function deleteInvoice(uid, id) {
  const c = await ctx();
  await c.fs.deleteDoc(invoiceDoc(c, uid, id));
}

export async function saveManyInvoices(uid, invoices) {
  const c = await ctx();
  const batch = c.fs.writeBatch(c.db);
  invoices.forEach((inv) => {
    const { total, ...data } = inv;
    batch.set(invoiceDoc(c, uid, inv.id), { ...data, updatedAt: data.updatedAt || new Date().toISOString() });
  });
  await batch.commit();
}

// ---------------------------------------------------------------- clients & settings
const metaDoc = (c, uid, key) => c.fs.doc(c.db, 'users', uid, 'meta', key);

export async function subscribeMeta(uid, key, onData, onError) {
  const c = await ctx();
  return c.fs.onSnapshot(metaDoc(c, uid, key), (snap) => onData(snap.exists() ? snap.data() : null), onError);
}

export async function saveMeta(uid, key, value) {
  const c = await ctx();
  await c.fs.setDoc(metaDoc(c, uid, key), { ...value, updatedAt: new Date().toISOString() });
}
