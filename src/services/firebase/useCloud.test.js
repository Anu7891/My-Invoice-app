/* Tests the cloud sync logic against an in-memory fake of our Firebase wrapper. */
import { act, renderHook, waitFor } from '@testing-library/react';

// ---- fake cloud ------------------------------------------------------------
const fake = { docs: {}, meta: {}, subs: [], metaSubs: [], authCb: null };
const emit = (uid) =>
  fake.subs
    .filter((s) => s.uid === uid)
    .forEach((s) => s.cb(Object.values(fake.docs[uid] || {}), { fromCache: false, pending: false }));
jest.mock('./firebase', () => ({
  cloudConfigured: true,
  watchUser: async (cb) => {
    fake.authCb = cb;
    cb(null);
    return () => {};
  },
  signIn: async () => fake.authCb({ uid: 'u1', email: 'a@b.c' }),
  signOut: async () => fake.authCb(null),
  subscribeInvoices: async (uid, cb) => {
    const s = { uid, cb };
    fake.subs.push(s);
    setTimeout(() => emit(uid), 0);
    return () => {
      fake.subs = fake.subs.filter((x) => x !== s);
    };
  },
  saveInvoice: async (uid, inv) => {
    (fake.docs[uid] = fake.docs[uid] || {})[inv.id] = inv;
    emit(uid);
  },
  updateInvoice: async (uid, id, ch) => {
    fake.docs[uid][id] = { ...fake.docs[uid][id], ...ch };
    emit(uid);
  },
  deleteInvoice: async (uid, id) => {
    delete fake.docs[uid][id];
    emit(uid);
  },
  saveManyInvoices: async (uid, list) => {
    fake.docs[uid] = fake.docs[uid] || {};
    list.forEach((i) => {
      fake.docs[uid][i.id] = i;
    });
    emit(uid);
  },
  subscribeMeta: async (uid, key, cb) => {
    const s = { uid, key, cb };
    fake.metaSubs.push(s);
    setTimeout(() => cb(fake.meta[`${uid}/${key}`] || null), 0);
    return () => {
      fake.metaSubs = fake.metaSubs.filter((x) => x !== s);
    };
  },
  saveMeta: async (uid, key, value) => {
    fake.meta[`${uid}/${key}`] = value;
    fake.metaSubs.filter((s) => s.uid === uid && s.key === key).forEach((s) => s.cb(value));
  },
}));

const { useCloudUser, useInvoiceStore, useMetaSync } = require('./useCloud');
const inv = (id, n) => ({ id, invoiceNumber: n, items: [], status: 'unpaid' });

beforeEach(() => {
  window.localStorage.clear();
  Object.assign(fake, { docs: {}, meta: {}, subs: [], metaSubs: [] });
});

test('works on this device only when signed out', async () => {
  const { result } = renderHook(() => useInvoiceStore(null));
  act(() => result.current.save(inv('a', 'INV-001')));
  expect(result.current.invoices).toHaveLength(1);
  expect(result.current.sync).toBe('local');
  expect(JSON.parse(window.localStorage.getItem('invoiceApp.invoices'))).toHaveLength(1);
});

test('sign in uploads invoices made before signing in, then CRUD goes to the cloud', async () => {
  window.localStorage.setItem('invoiceApp.invoices', JSON.stringify([inv('a', 'INV-001'), inv('b', 'INV-002')]));
  const { result: auth } = renderHook(() => useCloudUser());
  await act(async () => {
    await auth.current.signIn();
  });
  expect(auth.current.user.uid).toBe('u1');

  const { result } = renderHook(() => useInvoiceStore({ uid: 'u1' }));
  await waitFor(() => expect(Object.keys(fake.docs.u1 || {})).toHaveLength(2)); // uploaded
  await waitFor(() => expect(result.current.sync).toBe('synced'));

  // create
  await act(async () => {
    result.current.save(inv('c', 'INV-003'));
  });
  await waitFor(() => expect(fake.docs.u1.c.invoiceNumber).toBe('INV-003'));
  // update (edit)
  await act(async () => {
    result.current.save({ ...inv('a', 'INV-001'), notes: 'edited' });
  });
  await waitFor(() => expect(fake.docs.u1.a.notes).toBe('edited'));
  // patch (mark paid)
  await act(async () => {
    result.current.patch('b', { status: 'paid' });
  });
  await waitFor(() => expect(fake.docs.u1.b.status).toBe('paid'));
  // delete
  await act(async () => {
    result.current.remove('c');
  });
  await waitFor(() => expect(fake.docs.u1.c).toBeUndefined());
  expect(result.current.invoices.map((i) => i.id).sort()).toEqual(['a', 'b']);
});

test('a second device sees the same invoices and changes live', async () => {
  fake.docs.u1 = { x: inv('x', 'INV-010') };
  const { result: phone } = renderHook(() => useInvoiceStore({ uid: 'u1' }));
  const { result: pc } = renderHook(() => useInvoiceStore({ uid: 'u1' }));
  await waitFor(() => expect(phone.current.invoices).toHaveLength(1));
  await act(async () => {
    pc.current.save(inv('y', 'INV-011'));
  });
  await waitFor(() =>
    expect(phone.current.invoices.map((i) => i.invoiceNumber).sort()).toEqual(['INV-010', 'INV-011'])
  );
});

test('clients sync: cloud wins on sign in, local edits are uploaded', async () => {
  jest.useFakeTimers();
  fake.meta['u1/clients'] = { list: [{ id: 'c1', name: 'Cloud Client' }] };
  let clients = [{ id: 'l1', name: 'Local Client' }];
  const apply = jest.fn((d) => {
    clients = d.list;
  });
  const { rerender } = renderHook(({ v }) => useMetaSync({ uid: 'u1' }, 'clients', v, apply, (x) => ({ list: x })), {
    initialProps: { v: clients },
  });
  await act(async () => {
    jest.advanceTimersByTime(10);
  });
  expect(apply).toHaveBeenCalledWith({ list: [{ id: 'c1', name: 'Cloud Client' }] });
  rerender({ v: [...clients, { id: 'c2', name: 'New' }] });
  await act(async () => {
    jest.advanceTimersByTime(1000);
  });
  expect(fake.meta['u1/clients'].list).toHaveLength(2);
  jest.useRealTimers();
});
