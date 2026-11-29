import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Download, Plus, Printer, Settings as SettingsIcon } from 'lucide-react';

import Toast from 'components/ui/Toast';
import useToast from 'hooks/useToast';
import useAnimatedNumber from 'hooks/useAnimatedNumber';
import useKeyboardShortcut from 'hooks/useKeyboardShortcut';
import { FEATURES } from 'config/features';
import { IS_DEMO } from 'config/env';

import InvoiceEditor from 'features/invoices/components/InvoiceEditor';
import InvoicePreview from 'features/invoices/components/InvoicePreview';
import InvoicesPage from 'features/invoices/components/InvoicesPage';
import ClientManager from 'features/clients/components/ClientManager';
import SettingsPanel from 'features/settings/components/SettingsPanel';
import ScanSlip from 'features/scan/components/ScanSlip';
import DropOverlay from 'features/scan/components/DropOverlay';
import useImageDrop from 'features/scan/hooks/useImageDrop';
import DemoBanner from 'features/demo/components/DemoBanner';
import { calcTotals } from 'features/invoices/lib/invoice';
import { buildSuggestions, computeStats } from 'features/invoices/lib/insights';
import { downloadInvoiceHTML, printInvoice } from 'features/invoices/lib/exportInvoice';

import TopBar from './layout/TopBar';
import TabBar from './layout/TabBar';
import MoreSheet from './layout/MoreSheet';
import useAppData from './hooks/useAppData';
import useInvoiceActions from './hooks/useInvoiceActions';
import './App.css';

function App() {
  const data = useAppData();
  const { invoice, setInvoice, invoices, settings, clients, setClients, itemTemplates, cloud, store } = data;

  // ---- navigation & overlays ----------------------------------------------
  const [page, setPage] = useState('editor'); // editor | invoices
  const [mobileView, setMobileView] = useState('edit'); // edit | preview (phones)
  const [modal, setModal] = useState(null); // clients | settings | null
  const [settingsTab, setSettingsTab] = useState('business');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [scanFiles, setScanFiles] = useState(null); // null = closed
  const [toast, notify] = useToast();
  const previewRef = useRef(null);

  const goToEditor = useCallback(() => {
    setPage('editor');
    setMobileView('edit');
  }, []);
  const openSettings = (tab = 'business') => {
    setSettingsTab(tab);
    setModal('settings');
  };

  const actions = useInvoiceActions(data, { goToEditor, notify });
  useKeyboardShortcut('s', actions.saveInvoice);

  // ---- derived values -----------------------------------------------------
  const total = useAnimatedNumber(calcTotals(invoice).total);
  const stats = useMemo(() => computeStats(invoices), [invoices]);
  const suggestions = useMemo(
    () =>
      buildSuggestions({
        invoices,
        currentItems: invoice.items,
        itemTemplates,
        defaultTruckNo: settings.defaultTruckNo,
      }),
    [invoices, invoice.items, itemTemplates, settings.defaultTruckNo]
  );

  // ---- print / export -----------------------------------------------------
  const title = `Invoice ${invoice.invoiceNumber} - ${invoice.clientName || invoice.companyName}`;
  const fileName = `invoice-${(invoice.invoiceNumber || 'draft').replace(/[\\/:*?"<>|\s]+/g, '-')}.html`;
  const doPrint = () => printInvoice(previewRef.current, title);
  const doExport = () => downloadInvoiceHTML(previewRef.current, title, fileName);

  // ---- photo scanning (feature flag) --------------------------------------
  const openScan = useCallback((files = []) => setScanFiles(files), []);
  const dragging = useImageDrop({ enabled: FEATURES.scan, paused: Boolean(scanFiles || modal), onImages: openScan });

  // ---- phone navigation ---------------------------------------------------
  const tabView = page === 'invoices' ? 'invoices' : mobileView;
  const onTabChange = (view) => {
    if (view === 'invoices') {
      setPage('invoices');
    } else {
      setPage('editor');
      setMobileView(view);
    }
  };
  const moreActions = [
    { icon: Plus, label: 'New invoice', onClick: actions.newInvoice },
    { icon: Printer, label: 'Print / Save as PDF', onClick: doPrint },
    { icon: Download, label: 'Export HTML file', onClick: doExport },
    { icon: SettingsIcon, label: 'Settings', onClick: () => openSettings() },
  ];

  return (
    <div className={`app view-${mobileView}`}>
      {IS_DEMO && <DemoBanner />}

      <TopBar
        invoice={invoice}
        total={total}
        stats={stats}
        isSaved={actions.isSaved}
        isDirty={actions.isDirty}
        page={page}
        invoiceCount={invoices.length}
        cloud={cloud}
        sync={store.sync}
        showScan={FEATURES.scan}
        onNavigate={setPage}
        onOpenClients={() => setModal('clients')}
        onOpenSettings={() => openSettings()}
        onScan={() => openScan()}
        onPrint={doPrint}
        onExport={doExport}
        onNew={actions.newInvoice}
        onSave={actions.saveInvoice}
      />

      {page === 'invoices' && (
        <main className="page-area">
          <InvoicesPage
            invoices={invoices}
            currentId={invoice.id}
            onEdit={actions.openInvoice}
            onDuplicate={actions.duplicateInvoice}
            onDelete={actions.deleteInvoice}
            onTogglePaid={actions.togglePaid}
            onNew={actions.newInvoice}
            cloud={cloud}
            sync={store.sync}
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
            isDirty={actions.isDirty}
            isSaved={actions.isSaved}
            onSave={actions.saveInvoice}
            onManageClients={() => setModal('clients')}
            onSaveClient={actions.saveClientFromInvoice}
            onSaveTemplate={actions.saveTemplateFromItem}
            onOpenSettings={openSettings}
            onOpenScan={FEATURES.scan ? () => openScan() : null}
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

      <TabBar
        view={tabView}
        invoiceCount={invoices.length}
        onChange={onTabChange}
        onOpenClients={() => setModal('clients')}
        onOpenMore={() => setSheetOpen(true)}
      />
      {sheetOpen && <MoreSheet actions={moreActions} onClose={() => setSheetOpen(false)} />}

      {modal === 'clients' && (
        <ClientManager
          clients={clients}
          setClients={setClients}
          onUseClient={actions.applyClient}
          locations={settings.locations}
          onClose={() => setModal(null)}
        />
      )}
      {modal === 'settings' && (
        <SettingsPanel
          settings={settings}
          itemTemplates={itemTemplates}
          initialTab={settingsTab}
          onSave={actions.saveSettings}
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
          onAdd={({ items, clientId }) => {
            actions.addItems(items, clientId);
            goToEditor();
          }}
          onClose={() => setScanFiles(null)}
        />
      )}
      {dragging && <DropOverlay />}

      <Toast message={toast} />
    </div>
  );
}

export default App;
