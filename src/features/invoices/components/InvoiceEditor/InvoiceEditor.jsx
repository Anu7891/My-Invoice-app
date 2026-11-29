import React from 'react';
import { addDaysISO, applyClientToInvoice, calcTotals } from 'features/invoices/lib/invoice';
import InvoiceDetailsSection from './sections/InvoiceDetailsSection';
import BillToSection from './sections/BillToSection';
import ItemsSection from './sections/ItemsSection';
import NotesSection from './sections/NotesSection';
import BusinessSection from './sections/BusinessSection';
import SuggestionLists from './SuggestionLists';
import SummaryBar from './SummaryBar';
import './InvoiceEditor.css';

/** The invoice form. Holds no data of its own — everything flows through `invoice` / `setInvoice`. */
const InvoiceEditor = ({
  invoice,
  setInvoice,
  settings,
  clients,
  itemTemplates,
  suggestions,
  isDirty,
  isSaved,
  onSave,
  onManageClients,
  onSaveClient,
  onSaveTemplate,
  onOpenSettings,
  onOpenScan,
}) => {
  const update = (field, value) => setInvoice((prev) => ({ ...prev, [field]: value }));
  const bind = (field) => ({ value: invoice[field] ?? '', onChange: (e) => update(field, e.target.value) });
  const setItems = (fn) => setInvoice((prev) => ({ ...prev, items: fn(prev.items) }));

  const changeInvoiceDate = (value) =>
    setInvoice((prev) => ({
      ...prev,
      invoiceDate: value,
      dueDate: value ? addDaysISO(value, settings.dueDays) : prev.dueDate,
      signatureDate: value || prev.signatureDate,
    }));

  const selectClient = (id) =>
    setInvoice((prev) =>
      applyClientToInvoice(
        prev,
        clients.find((c) => c.id === id),
        clients
      )
    );

  const currentClient = clients.find((c) => c.id === invoice.clientId);

  return (
    <div className="editor">
      <SuggestionLists suggestions={suggestions} />

      <InvoiceDetailsSection
        invoice={invoice}
        bind={bind}
        settings={settings}
        onInvoiceDateChange={changeInvoiceDate}
      />
      <BillToSection
        invoice={invoice}
        bind={bind}
        clients={clients}
        onSelectClient={selectClient}
        onManageClients={onManageClients}
        onSaveClient={onSaveClient}
      />
      <ItemsSection
        items={invoice.items}
        setItems={setItems}
        settings={settings}
        itemTemplates={itemTemplates}
        defaultFrom={currentClient?.defaultFrom || ''}
        onSaveTemplate={onSaveTemplate}
        onOpenSettings={onOpenSettings}
        onOpenScan={onOpenScan}
      />
      <NotesSection bind={bind} hasNotes={Boolean(invoice.notes)} />
      <BusinessSection bind={bind} onOpenSettings={onOpenSettings} />

      <SummaryBar
        totals={calcTotals(invoice)}
        taxLabel={settings.taxLabel}
        isSaved={isSaved}
        isDirty={isDirty}
        onSave={onSave}
      />
    </div>
  );
};

export default InvoiceEditor;
