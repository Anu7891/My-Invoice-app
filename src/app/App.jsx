import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './App.css';
import InvoiceEditor from 'features/invoices/components/InvoiceEditor';
import InvoicePreview from 'features/invoices/components/InvoicePreview';
import ClientManager from 'features/clients/components/ClientManager';
import SettingsPanel from 'features/settings/components/SettingsPanel';
import InvoicesPage from 'features/invoices/components/InvoicesPage';
import { useCloudUser, useInvoiceStore, useMetaSync } from 'services/firebase/useCloud';
import ScanSlip from 'features/scan/components/ScanSlip';
import useAnimatedNumber from 'hooks/useAnimatedNumber';
import { FEATURES } from 'config/features';
import {
  Check,
  Cloud,
  CloudOff,
  Download,
  Eye,
  FileText,
  FolderOpen,
  MoreHorizontal,
  PencilLine,
  Plus,
  Printer,
  Save,
  Settings as SettingsIcon,
  Users,
  X,
} from 'lucide-react';
import usePersistentState from 'hooks/usePersistentState';
import { STORAGE_KEYS } from 'services/storage';
import { downloadInvoiceHTML, printInvoice } from 'features/invoices/lib/exportInvoice';
import {
  DEFAULT_CLIENTS,
  DEFAULT_ITEM_TEMPLATES,
  DEFAULT_SETTINGS,
  createInvoice,
  formatInvoiceNumber,
  formatCurrency,
  calcTotals,
  itemFromTemplate,
  newId,
  parseInvoiceSeq,
  todayISO,
  addDaysISO,
  applyClientToInvoice,
  migrateClients,
} from 'features/invoices/lib/invoice';

// Fields compared to decide whether the open invoice has unsaved changes.
const stripMeta = ({ savedAt, status, updatedAt, createdAt, total, ...rest }) => rest;

/** Most-used values first, for autocomplete. */
const topValues = (values) => {
  const counts = new Map();
  values.forEach((v) => {
    const s = String(v || '').trim();
    if (s) counts.set(s, (counts.get(s) || 0) + 1);
  });
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([v]) => v)
    .slice(0, 50);
};

function App() {
  // ---- persisted data ----------------------------------------------------
  const [rawSettings, setSettings] = usePersistentState(STORAGE_KEYS.settings, DEFAULT_SETTINGS);
  // Merge with defaults so new settings added in future versions always exist.
  const settings = useMemo(
    () => ({
      ...DEFAULT_SETTINGS,
      ...rawSettings,
      business: { ...DEFAULT_SETTINGS.business, ...(rawSettings.business || {}) },
      bank: { ...DEFAULT_SETTINGS.bank, ...(rawSettings.bank || {}) },
    }),
    [rawSettings]
  );
  const [clients, setClients] = usePersistentState(STORAGE_KEYS.clients, DEFAULT_CLIENTS);
  // Upgrade clients saved before "Default From location" existed
  useEffect(() => {
    const upgraded = migrateClients(clients);
    if (upgraded.some((c, i) => c !== clients[i])) setClients(upgraded);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [itemTemplates, setItemTemplates] = usePersistentState(STORAGE_KEYS.itemTemplates, DEFAULT_ITEM_TEMPLATES);
  // Invoices: free cloud database (Firebase) when signed in, otherwise this browser
  const cloudUser = useCloudUser();
  const { invoices, save: storeSave, patch: storePatch, remove: storeRemove, sync } = useInvoiceStore(cloudUser.user);

  // Clients & settings follow you to every device too (when signed in)
  useMetaSync(
    cloudUser.user,
    'clients',
    clients,
    (d) => Array.isArray(d.list) && setClients(d.list),
    (v) => ({ list: v })
  );
  const settingsBundle = useMemo(() => ({ settings: rawSettings, itemTemplates }), [rawSettings, itemTemplates]);
  useMetaSync(
    cloudUser.user,
    'settings',
    settingsBundle,
    (d) => {
      if (d.settings) setSettings(d.settings);
      if (Array.isArray(d.itemTemplates)) setItemTemplates(d.itemTemplates);
    },
    (v) => v
  );
  const [invoice, setInvoice] = usePersistentState(STORAGE_KEYS.draft, () => {
    // First run: a fresh invoice with the first client and the quick-add items.
    const inv = createInvoice(settings, clients[0]);
    inv.items = itemTemplates.map((t) => itemFromTemplate(t, settings));
    return inv;
  });

  // Items with an empty "From" pick up the selected client's default (e.g. Abhishek → Ichchapore)
  useEffect(() => {
    const client = migrateClients(clients).find((c) => c.id === invoice.clientId);
    if (!client || !client.defaultFrom) return;
    if (invoice.items.some((it) => !it.fromLocation)) {
      setInvoice((prev) => ({
        ...prev,
        items: prev.items.map((it) => (it.fromLocation ? it : { ...it, fromLocation: client.defaultFrom })),
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [modal, setModal] = useState(null); // 'clients' | 'settings' | 'history'
  const [settingsTab, setSettingsTab] = useState('business');
  const [toast, setToast] = useState('');
  const [scanFiles, setScanFiles] = useState(null); // null = scanner closed, [] = open
  const [mobileView, setMobileView] = useState('edit');
  const [globalDrag, setGlobalDrag] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [page, setPage] = useState('editor'); // editor | invoices
  const previewRef = useRef(null);

  const showToast = useCallback((msg) => {
    setToast(msg);
    window.clearTimeout(showToast.t);
    showToast.t = window.setTimeout(() => setToast(''), 2500);
  }, []);

  // ---- derived -----------------------------------------------------------
  const savedVersion = invoice.id ? invoices.find((i) => i.id === invoice.id) : null;
  const isDirty = !savedVersion || JSON.stringify(stripMeta(savedVersion)) !== JSON.stringify(stripMeta(invoice));
  const hasContent = invoice.items.length > 0 || invoice.clientName.trim();

  const { total: currentTotal } = calcTotals(invoice);
  const animatedTotal = useAnimatedNumber(currentTotal);
  const stats = useMemo(() => {
    const month = todayISO().slice(0, 7);
    const thisMonth = invoices.filter((i) => (i.invoiceDate || '').startsWith(month));
    const unpaid = invoices.filter((i) => i.status !== 'paid');
    return {
      monthTotal: thisMonth.reduce((s, i) => s + calcTotals(i).total, 0),
      monthCount: thisMonth.length,
      unpaidTotal: unpaid.reduce((s, i) => s + calcTotals(i).total, 0),
      unpaidCount: unpaid.length,
    };
  }, [invoices]);

  const suggestions = useMemo(() => {
    const allItems = [...invoices.flatMap((i) => i.items), ...invoice.items];
    return {
      titles: topValues([...itemTemplates.map((t) => t.title), ...allItems.map((i) => i.title)]),
      places: topValues(allItems.flatMap((i) => [i.fromLocation, i.toLocation])),
      deliveredTo: topValues(allItems.map((i) => i.deliveredTo)),
      trucks: topValues([settings.defaultTruckNo, ...allItems.map((i) => i.truckNo)]),
      extraLabels: topValues(allItems.flatMap((i) => (i.extraDetails || []).map((d) => d.label))),
    };
  }, [invoices, invoice.items, itemTemplates, settings.defaultTruckNo]);

  // ---- invoice actions ---------------------------------------------------
  const confirmDiscard = () =>
    !isDirty || !hasContent || window.confirm('This invoice has unsaved changes. Continue without saving?');

  const newInvoice = () => {
    if (!confirmDiscard()) return;
    const client = clients.find((c) => c.id === invoice.clientId) || clients[0];
    setInvoice(createInvoice(settings, client));
    setPage('editor');
    setMobileView('edit');
    showToast(`New invoice ${formatInvoiceNumber(settings)}`);
  };

  const saveInvoice = useCallback(() => {
    if (!invoice.invoiceNumber.trim()) {
      alert('Please enter an invoice number before saving.');
      return;
    }
    const clash = invoices.find(
      (i) => i.id !== invoice.id && i.invoiceNumber.trim().toLowerCase() === invoice.invoiceNumber.trim().toLowerCase()
    );
    if (
      clash &&
      !window.confirm(`Invoice number ${invoice.invoiceNumber} is already used by another saved invoice. Save anyway?`)
    ) {
      return;
    }

    const isNew = !invoice.id;
    const saved = {
      ...invoice,
      id: invoice.id || newId(),
      status: savedVersion ? savedVersion.status : 'unpaid',
      savedAt: new Date().toISOString(),
    };
    storeSave(saved);
    setInvoice(saved);

    // Auto-increment the invoice counter
    const seq = parseInvoiceSeq(saved.invoiceNumber);
    if (seq !== null && seq >= settings.nextInvoiceNumber) {
      setSettings((s) => ({ ...s, nextInvoiceNumber: seq + 1 }));
    }
    showToast(isNew ? `Saved ${saved.invoiceNumber}` : `Updated ${saved.invoiceNumber}`);
  }, [invoice, invoices, savedVersion, settings.nextInvoiceNumber, storeSave, setInvoice, setSettings, showToast]);

  const openInvoice = (inv) => {
    if (inv.id !== invoice.id && !confirmDiscard()) return;
    const { total, ...data } = inv;
    setInvoice({ ...data });
    setPage('editor');
    setMobileView('edit');
  };

  const duplicateInvoice = (inv) => {
    if (!confirmDiscard()) return;
    const date = todayISO();
    setInvoice({
      ...inv,
      id: null,
      status: 'draft',
      savedAt: undefined,
      invoiceNumber: formatInvoiceNumber(settings),
      invoiceDate: date,
      dueDate: addDaysISO(date, settings.dueDays),
      signatureDate: date,
      items: inv.items.map((it) => ({ ...it, id: newId() })),
    });
    setPage('editor');
    setMobileView('edit');
    showToast('Copied — edit and Save as a new invoice');
  };

  const deleteInvoice = (inv) => {
    storeRemove(inv.id);
    showToast(`Deleted ${inv.invoiceNumber}`);
    if (inv.id === invoice.id) setInvoice((cur) => ({ ...cur, id: null, status: 'draft' }));
  };

  const togglePaid = (inv) => {
    const status = inv.status === 'paid' ? 'unpaid' : 'paid';
    storePatch(inv.id, { status });
    if (inv.id === invoice.id) setInvoice((cur) => ({ ...cur, status }));
  };

  // ---- clients / templates / settings ------------------------------------
  const applyClient = (c) => setInvoice((prev) => applyClientToInvoice(prev, c, clients));

  const saveClientFromInvoice = (updateExisting) => {
    const data = {
      name: invoice.clientName.trim(),
      address: invoice.clientAddress,
      gstNumber: invoice.gstNumber,
      phone: invoice.clientPhone,
      email: invoice.clientEmail,
    };
    if (updateExisting && invoice.clientId) {
      setClients((list) => list.map((c) => (c.id === invoice.clientId ? { ...c, ...data } : c)));
      showToast(`Updated client ${data.name}`);
    } else {
      const id = newId();
      setClients((list) => [...list, { id, ...data }]);
      setInvoice((prev) => ({ ...prev, clientId: id }));
      showToast(`Added ${data.name} to clients`);
    }
  };

  const saveTemplateFromItem = (item) => {
    setItemTemplates((list) => [
      ...list,
      {
        id: newId(),
        title: item.title.trim(),
        price: item.price,
        quantity: item.qtyFromWeight ? '' : item.quantity,
        isFixedPrice: !!item.isFixedPrice,
        qtyFromWeight: !!item.qtyFromWeight,
      },
    ]);
    showToast(`"${item.title.trim()}" added to quick-add buttons`);
  };

  const saveSettings = (newSettings, newTemplates) => {
    setSettings(newSettings);
    setItemTemplates(newTemplates);
    // An invoice that hasn't been saved yet picks up the new details straight away.
    if (!invoice.id) {
      setInvoice((prev) => ({
        ...prev,
        ...newSettings.business,
        ...newSettings.bank,
        signatureName: newSettings.signatureName,
        invoiceNumber:
          prev.invoiceNumber === formatInvoiceNumber(settings) ? formatInvoiceNumber(newSettings) : prev.invoiceNumber,
      }));
    }
    showToast('Settings saved');
  };

  const openSettings = (tab = 'business') => {
    setSettingsTab(tab);
    setModal('settings');
  };

  // ---- photo scan --------------------------------------------------------
  const openScan = (files = []) => setScanFiles(files);

  const addScannedItems = ({ items, clientId }) => {
    const client = clientId ? clients.find((c) => c.id === clientId) : null;
    setInvoice((prev) => ({ ...prev, items: [...prev.items, ...items] }));
    if (client) applyClient(client);
    setMobileView('edit');
    showToast(
      `Added ${items.length} item${items.length === 1 ? '' : 's'} from photo${client ? ` · Bill to ${client.name}` : ''}`
    );
  };

  // Drop or paste an image anywhere on the page to scan it
  useEffect(() => {
    if (!FEATURES.scan) return undefined;
    let depth = 0;
    const hasFiles = (e) => Array.from(e.dataTransfer?.types || []).includes('Files');
    const onEnter = (e) => {
      if (!hasFiles(e) || scanFiles) return;
      depth += 1;
      setGlobalDrag(true);
    };
    const onLeave = (e) => {
      if (!hasFiles(e)) return;
      depth = Math.max(0, depth - 1);
      if (!depth) setGlobalDrag(false);
    };
    const onOver = (e) => hasFiles(e) && e.preventDefault();
    const onDrop = (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth = 0;
      setGlobalDrag(false);
      if (scanFiles) return; // the scanner handles its own drops
      const imgs = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith('image/'));
      if (imgs.length) setScanFiles(imgs);
    };
    const onPaste = (e) => {
      if (scanFiles || modal) return;
      const imgs = Array.from(e.clipboardData?.files || []).filter((f) => f.type.startsWith('image/'));
      if (imgs.length) {
        e.preventDefault();
        setScanFiles(imgs);
      }
    };
    window.addEventListener('dragenter', onEnter);
    window.addEventListener('dragleave', onLeave);
    window.addEventListener('dragover', onOver);
    window.addEventListener('drop', onDrop);
    window.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('dragenter', onEnter);
      window.removeEventListener('dragleave', onLeave);
      window.removeEventListener('dragover', onOver);
      window.removeEventListener('drop', onDrop);
      window.removeEventListener('paste', onPaste);
    };
  }, [scanFiles, modal]);

  // ---- export ------------------------------------------------------------
  const title = `Invoice ${invoice.invoiceNumber} - ${invoice.clientName || invoice.companyName}`;
  const fileName = `invoice-${(invoice.invoiceNumber || 'draft').replace(/[\\/:*?"<>|\s]+/g, '-')}.html`;

  // Ctrl/Cmd + S saves
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveInvoice();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [saveInvoice]);

  const doExport = () => downloadInvoiceHTML(previewRef.current, title, fileName);
  const doPrint = () => printInvoice(previewRef.current, title);

  const statusPill = invoice.id ? (
    isDirty ? (
      <span className="pill pill-warning">
        <span className="dot" />
        Unsaved changes
      </span>
    ) : (
      <span className="pill pill-success">
        <Check size={12} strokeWidth={3} />
        Saved
      </span>
    )
  ) : (
    <span className="pill pill-neutral">
      <span className="dot" />
      Draft
    </span>
  );

  return (
    <div className={`app view-${mobileView}`}>
      {/* ---------------- Top bar ---------------- */}
      <header className="topbar">
        <div className="topbar-left">
          <div className="logo" aria-hidden="true">
            <FileText size={18} strokeWidth={2.2} />
          </div>
          <div className="doc-title">
            <div className="doc-title-row">
              <h1>{invoice.invoiceNumber || 'Untitled invoice'}</h1>
              {statusPill}
            </div>
            <div className="doc-sub">
              {invoice.clientName || 'No client selected'}
              <span className="sep">·</span>
              <span className="tnum">{formatCurrency(animatedTotal)}</span>
            </div>
          </div>
        </div>

        <div className="topbar-stats">
          <div className="stat">
            <span>This month</span>
            <strong className="tnum">{formatCurrency(stats.monthTotal)}</strong>
          </div>
          <div className="stat">
            <span>Unpaid ({stats.unpaidCount})</span>
            <strong className="tnum">{formatCurrency(stats.unpaidTotal)}</strong>
          </div>
        </div>

        <nav className="topbar-actions">
          <div className="nav-tabs hide-mobile" role="tablist">
            <button className={page === 'editor' ? 'active' : ''} onClick={() => setPage('editor')}>
              <PencilLine />
              Editor
            </button>
            <button className={page === 'invoices' ? 'active' : ''} onClick={() => setPage('invoices')}>
              <FolderOpen />
              Invoices{invoices.length > 0 && <span className="count">{invoices.length}</span>}
            </button>
          </div>
          <span
            className={`sync-dot hide-mobile sync-${cloudUser.user ? sync : 'local'}`}
            title={cloudUser.user ? `Cloud: ${sync}` : 'Saved on this device only'}
            onClick={() => setPage('invoices')}
          >
            {cloudUser.user && sync !== 'error' ? <Cloud size={16} /> : <CloudOff size={16} />}
          </span>
          <button className="btn btn-ghost hide-mobile" onClick={() => setModal('clients')}>
            <Users />
            Clients
          </button>
          <button
            className="btn btn-ghost btn-icon hide-mobile"
            onClick={() => openSettings('business')}
            title="Settings"
            aria-label="Settings"
          >
            <SettingsIcon />
          </button>
          <span className="divider hide-mobile" />
          {FEATURES.scan && (
            <button className="btn btn-light hide-mobile" onClick={() => openScan()}>
              📷 Scan
            </button>
          )}
          <button className="btn btn-light hide-mobile" onClick={doPrint} title="Print, or choose 'Save as PDF'">
            <Printer />
            Print
          </button>
          <button className="btn btn-light hide-mobile" onClick={doExport} title="Download as an HTML file">
            <Download />
            Export
          </button>
          <button
            className="btn btn-light btn-icon-mobile"
            onClick={newInvoice}
            title="New invoice"
            aria-label="New invoice"
          >
            <Plus />
            <span className="hide-mobile">New</span>
          </button>
          <button className="btn hide-mobile" onClick={saveInvoice} title="Save (Ctrl+S)">
            <Save />
            Save<span className="kbd">Ctrl S</span>
          </button>
        </nav>
      </header>

      {/* ---------------- Workspace ---------------- */}
      {page === 'invoices' && (
        <main className="page-area">
          <InvoicesPage
            invoices={invoices}
            currentId={invoice.id}
            onEdit={openInvoice}
            onDuplicate={duplicateInvoice}
            onDelete={deleteInvoice}
            onTogglePaid={togglePaid}
            onNew={newInvoice}
            cloud={cloudUser}
            sync={sync}
          />
        </main>
      )}

      <main className="workspace" hidden={page !== 'editor'}>
        <section className="pane pane-editor" aria-label="Editor">
          <InvoiceEditor
            invoice={invoice}
            setInvoice={setInvoice}
            settings={settings}
            clients={clients}
            itemTemplates={itemTemplates}
            suggestions={suggestions}
            onManageClients={() => setModal('clients')}
            onSaveClient={saveClientFromInvoice}
            onSaveTemplate={saveTemplateFromItem}
            onOpenSettings={openSettings}
            onOpenScan={FEATURES.scan ? () => openScan() : null}
            onSave={saveInvoice}
            isDirty={isDirty}
            isSaved={!!invoice.id}
          />
        </section>
        <section className="pane pane-preview" aria-label="Preview">
          <InvoicePreview
            ref={previewRef}
            invoiceData={invoice}
            settings={settings}
            onPrint={doPrint}
            onExport={doExport}
          />
        </section>
      </main>

      {/* ---------------- Mobile tab bar ---------------- */}
      <nav className="tabbar" aria-label="Main">
        <button
          className={page === 'editor' && mobileView === 'edit' ? 'active' : ''}
          onClick={() => {
            setPage('editor');
            setMobileView('edit');
          }}
        >
          <PencilLine />
          <span>Edit</span>
        </button>
        <button
          className={page === 'editor' && mobileView === 'preview' ? 'active' : ''}
          onClick={() => {
            setPage('editor');
            setMobileView('preview');
          }}
        >
          <Eye />
          <span>Preview</span>
        </button>
        <button className={page === 'invoices' ? 'active' : ''} onClick={() => setPage('invoices')}>
          <FolderOpen />
          <span>Invoices</span>
          {invoices.length > 0 && <i className="tab-badge">{invoices.length}</i>}
        </button>
        <button onClick={() => setModal('clients')}>
          <Users />
          <span>Clients</span>
        </button>
        <button onClick={() => setSheet(true)}>
          <MoreHorizontal />
          <span>More</span>
        </button>
      </nav>

      {/* "More" action sheet (mobile) */}
      {sheet && (
        <div className="sheet-backdrop" onClick={() => setSheet(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()} role="menu">
            <div className="sheet-handle" />
            <button
              className="sheet-item"
              onClick={() => {
                setSheet(false);
                newInvoice();
              }}
            >
              <Plus />
              New invoice
            </button>
            <button
              className="sheet-item"
              onClick={() => {
                setSheet(false);
                doPrint();
              }}
            >
              <Printer />
              Print / Save as PDF
            </button>
            <button
              className="sheet-item"
              onClick={() => {
                setSheet(false);
                doExport();
              }}
            >
              <Download />
              Export HTML file
            </button>
            <button
              className="sheet-item"
              onClick={() => {
                setSheet(false);
                openSettings('business');
              }}
            >
              <SettingsIcon />
              Settings
            </button>
            <button className="sheet-item muted-item" onClick={() => setSheet(false)}>
              <X />
              Close
            </button>
          </div>
        </div>
      )}

      {modal === 'clients' && (
        <ClientManager
          clients={clients}
          setClients={setClients}
          onUseClient={applyClient}
          locations={settings.locations}
          onClose={() => setModal(null)}
        />
      )}
      {modal === 'settings' && (
        <SettingsPanel
          settings={settings}
          itemTemplates={itemTemplates}
          initialTab={settingsTab}
          onSave={saveSettings}
          onClose={() => setModal(null)}
        />
      )}

      {FEATURES.scan && scanFiles && (
        <ScanSlip
          initialFiles={scanFiles}
          clients={clients}
          settings={settings}
          itemTemplates={itemTemplates}
          suggestions={suggestions}
          currentClientId={invoice.clientId}
          lastItem={invoice.items[invoice.items.length - 1]}
          onAdd={addScannedItems}
          onClose={() => setScanFiles(null)}
        />
      )}

      {globalDrag && (
        <div className="global-drop">
          <div>Drop the photo to read it</div>
        </div>
      )}

      {toast && (
        <div className="toast" key={toast} role="status">
          <span className="toast-icon">
            <Check size={14} strokeWidth={3} />
          </span>
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
