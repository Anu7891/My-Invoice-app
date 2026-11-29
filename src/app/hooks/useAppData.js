import { useEffect, useMemo } from 'react';
import usePersistentState from 'hooks/usePersistentState';
import { STORAGE_KEYS } from 'services/storage';
import { useCloudUser, useInvoiceStore, useMetaSync } from 'services/firebase/useCloud';
import { IS_DEMO } from 'config/env';
import { DEMO_CLIENTS, DEMO_INVOICES, DEMO_SETTINGS, DEMO_TEMPLATES, createDemoDraft } from 'features/demo/demoData';
import {
  DEFAULT_CLIENTS,
  DEFAULT_ITEM_TEMPLATES,
  DEFAULT_SETTINGS,
  createInvoice,
  itemFromTemplate,
  migrateClients,
} from 'features/invoices/lib/invoice';

const SEED = IS_DEMO
  ? { settings: DEMO_SETTINGS, clients: DEMO_CLIENTS, templates: DEMO_TEMPLATES, invoices: DEMO_INVOICES }
  : { settings: DEFAULT_SETTINGS, clients: DEFAULT_CLIENTS, templates: DEFAULT_ITEM_TEMPLATES, invoices: [] };

/** Cloud status shown in demo mode (the cloud is never used there). */
const DEMO_CLOUD = { configured: false, demo: true, user: null, ready: true, error: '', signIn() {}, signOut() {} };

/**
 * All persistent app data in one place:
 * settings, clients, item templates, saved invoices (cloud or browser) and the open draft.
 */
export default function useAppData() {
  // ---- settings, clients, templates (browser storage, synced to the cloud when signed in)
  const [rawSettings, setSettings] = usePersistentState(STORAGE_KEYS.settings, SEED.settings);
  const settings = useMemo(
    () => ({
      ...DEFAULT_SETTINGS,
      ...rawSettings,
      business: { ...DEFAULT_SETTINGS.business, ...(rawSettings.business || {}) },
      bank: { ...DEFAULT_SETTINGS.bank, ...(rawSettings.bank || {}) },
    }),
    [rawSettings]
  );
  const [clients, setClients] = usePersistentState(STORAGE_KEYS.clients, SEED.clients);
  const [itemTemplates, setItemTemplates] = usePersistentState(STORAGE_KEYS.itemTemplates, SEED.templates);

  // ---- saved invoices
  const cloudUser = useCloudUser();
  const cloud = IS_DEMO ? DEMO_CLOUD : cloudUser;
  const store = useInvoiceStore(cloud.user, SEED.invoices);

  useMetaSync(
    cloud.user,
    'clients',
    clients,
    (d) => Array.isArray(d.list) && setClients(d.list),
    (v) => ({ list: v })
  );
  const settingsBundle = useMemo(() => ({ settings: rawSettings, itemTemplates }), [rawSettings, itemTemplates]);
  useMetaSync(
    cloud.user,
    'settings',
    settingsBundle,
    (d) => {
      if (d.settings) setSettings(d.settings);
      if (Array.isArray(d.itemTemplates)) setItemTemplates(d.itemTemplates);
    },
    (v) => v
  );

  // ---- the invoice open in the editor
  const [invoice, setInvoice] = usePersistentState(STORAGE_KEYS.draft, () => {
    if (IS_DEMO) return createDemoDraft();
    const inv = createInvoice(settings, clients[0]);
    inv.items = itemTemplates.map((t) => itemFromTemplate(t, settings));
    return inv;
  });

  // ---- one-time upgrades of data saved by older versions
  useEffect(() => {
    const upgraded = migrateClients(clients);
    if (upgraded.some((c, i) => c !== clients[i])) setClients(upgraded);

    // Items with an empty "From" pick up the client's default (e.g. Abhishek Ispat → Ichchapore)
    const client = upgraded.find((c) => c.id === invoice.clientId);
    if (client && client.defaultFrom && invoice.items.some((it) => !it.fromLocation)) {
      setInvoice((prev) => ({
        ...prev,
        items: prev.items.map((it) => (it.fromLocation ? it : { ...it, fromLocation: client.defaultFrom })),
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    settings,
    setSettings,
    clients,
    setClients,
    itemTemplates,
    setItemTemplates,
    invoice,
    setInvoice,
    invoices: store.invoices,
    store,
    cloud,
  };
}
