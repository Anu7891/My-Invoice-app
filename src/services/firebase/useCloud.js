import { useCallback, useEffect, useRef, useState } from 'react';
import * as cloud from './firebase';
import usePersistentState from 'hooks/usePersistentState';
import { STORAGE_KEYS } from 'services/storage';

/** Signed-in Google user (or null). */
export function useCloudUser() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!cloud.cloudConfigured);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!cloud.cloudConfigured) return undefined;
    let unsub = () => {};
    let alive = true;
    cloud
      .watchUser((u) => {
        if (!alive) return;
        setUser(u);
        setReady(true);
      })
      .then((fn) => {
        unsub = fn;
      })
      .catch((e) => {
        setError(e.message);
        setReady(true);
      });
    return () => {
      alive = false;
      unsub();
    };
  }, []);

  const signIn = useCallback(async () => {
    setError('');
    try {
      await cloud.signIn();
    } catch (e) {
      setError(
        e.code === 'auth/unauthorized-domain'
          ? 'This web address is not allowed yet. In Firebase → Authentication → Settings → Authorized domains, add it.'
          : e.message
      );
    }
  }, []);

  const signOut = useCallback(() => cloud.signOut().catch((e) => setError(e.message)), []);

  return { configured: cloud.cloudConfigured, user, ready, error, signIn, signOut };
}

/**
 * Invoices CRUD. Signed in → Firestore (live, works offline, syncs across devices).
 * Not signed in → saved in this browser only.
 * The browser copy is kept up to date either way, so the app opens instantly.
 */
export function useInvoiceStore(user, initialInvoices = []) {
  const [invoices, setInvoices] = usePersistentState(STORAGE_KEYS.invoices, initialInvoices);
  const [sync, setSync] = useState(user ? 'connecting' : 'local'); // local | connecting | synced | pending | offline | error
  const localRef = useRef(invoices);
  localRef.current = invoices;
  const uid = user && user.uid;

  useEffect(() => {
    if (!uid) {
      setSync('local');
      return undefined;
    }
    setSync('connecting');
    let unsub = () => {};
    let first = true;
    cloud
      .subscribeInvoices(
        uid,
        async (list, meta) => {
          // First time this account connects: upload invoices made on this device before signing in
          if (first && !meta.fromCache) {
            first = false;
            const flag = `invoiceApp.uploaded.${uid}`;
            const cloudIds = new Set(list.map((i) => i.id));
            const localOnly = localRef.current.filter((i) => i.id && !cloudIds.has(i.id));
            if (!window.localStorage.getItem(flag) && localOnly.length) {
              await cloud.saveManyInvoices(uid, localOnly).catch(() => {});
              window.localStorage.setItem(flag, '1');
              return; // the snapshot listener fires again with everything
            }
            window.localStorage.setItem(flag, '1');
          }
          setInvoices(list);
          setSync(meta.pending ? 'pending' : meta.fromCache ? 'offline' : 'synced');
        },
        (e) => {
          console.error(e);
          setSync('error');
        }
      )
      .then((fn) => {
        unsub = fn;
      })
      .catch(() => setSync('error'));
    return () => unsub();
  }, [uid, setInvoices]);

  // ---- CRUD -------------------------------------------------------------
  const save = useCallback(
    (inv) => {
      const stamped = { ...inv, updatedAt: new Date().toISOString() };
      setInvoices((list) =>
        list.some((i) => i.id === inv.id) ? list.map((i) => (i.id === inv.id ? stamped : i)) : [...list, stamped]
      );
      if (uid) cloud.saveInvoice(uid, stamped).catch(() => setSync('error'));
    },
    [uid, setInvoices]
  );

  const patch = useCallback(
    (id, changes) => {
      setInvoices((list) => list.map((i) => (i.id === id ? { ...i, ...changes } : i)));
      if (uid) cloud.updateInvoice(uid, id, changes).catch(() => setSync('error'));
    },
    [uid, setInvoices]
  );

  const remove = useCallback(
    (id) => {
      setInvoices((list) => list.filter((i) => i.id !== id));
      if (uid) cloud.deleteInvoice(uid, id).catch(() => setSync('error'));
    },
    [uid, setInvoices]
  );

  return { invoices, save, patch, remove, sync };
}

/**
 * Keeps one piece of app data (clients, settings) in sync with the cloud:
 * cloud value wins when you sign in; afterwards local changes are uploaded.
 */
export function useMetaSync(user, key, value, applyFromCloud, toCloud) {
  const uid = user && user.uid;
  const lastRef = useRef(null); // JSON of the last value seen from / sent to the cloud
  const loadedRef = useRef(false);
  const applyRef = useRef(applyFromCloud);
  applyRef.current = applyFromCloud;
  const valueRef = useRef(value);
  valueRef.current = value;
  const toCloudRef = useRef(toCloud);
  toCloudRef.current = toCloud;

  useEffect(() => {
    loadedRef.current = false;
    lastRef.current = null;
    if (!uid) return undefined;
    let unsub = () => {};
    cloud
      .subscribeMeta(uid, key, (data) => {
        if (data) {
          const { updatedAt, ...rest } = data;
          const json = JSON.stringify(rest);
          if (json !== lastRef.current) {
            lastRef.current = json;
            applyRef.current(rest);
          }
        } else if (!loadedRef.current) {
          // nothing in the cloud yet — upload what this device has
          const payload = toCloudRef.current(valueRef.current);
          lastRef.current = JSON.stringify(payload);
          cloud.saveMeta(uid, key, payload).catch(() => {});
        }
        loadedRef.current = true;
      })
      .then((fn) => {
        unsub = fn;
      })
      .catch(() => {});
    return () => unsub();
  }, [uid, key]);

  // Upload local changes (debounced)
  useEffect(() => {
    if (!uid || !loadedRef.current) return undefined;
    const payload = toCloud(value);
    const json = JSON.stringify(payload);
    if (json === lastRef.current) return undefined;
    const t = setTimeout(() => {
      lastRef.current = json;
      cloud.saveMeta(uid, key, payload).catch(() => {});
    }, 800);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, key, value]);
}
