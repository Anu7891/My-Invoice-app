import { useCallback } from 'react';
import {
  addDaysISO,
  applyClientToInvoice,
  createInvoice,
  formatInvoiceNumber,
  newId,
  parseInvoiceSeq,
  todayISO,
} from 'features/invoices/lib/invoice';

// Fields ignored when deciding whether the open invoice has unsaved changes.
const stripMeta = ({ savedAt, status, updatedAt, createdAt, total, ...rest }) => rest;

/**
 * Everything the user can do with invoices, clients and settings.
 * `ui.goToEditor()` switches to the editor, `ui.notify(text)` shows a toast.
 */
export default function useInvoiceActions(data, ui) {
  const { invoice, setInvoice, invoices, store, settings, setSettings, clients, setClients, setItemTemplates } = data;
  const { goToEditor, notify } = ui;

  const savedVersion = invoice.id ? invoices.find((i) => i.id === invoice.id) : null;
  const isDirty = !savedVersion || JSON.stringify(stripMeta(savedVersion)) !== JSON.stringify(stripMeta(invoice));
  const hasContent = invoice.items.length > 0 || invoice.clientName.trim();

  const confirmDiscard = () =>
    !isDirty || !hasContent || window.confirm('This invoice has unsaved changes. Continue without saving?');

  // ---- invoices ----------------------------------------------------------
  const newInvoice = () => {
    if (!confirmDiscard()) return;
    const client = clients.find((c) => c.id === invoice.clientId) || clients[0];
    setInvoice(createInvoice(settings, client));
    goToEditor();
    notify(`New invoice ${formatInvoiceNumber(settings)}`);
  };

  const saveInvoice = useCallback(() => {
    const number = invoice.invoiceNumber.trim();
    if (!number) {
      window.alert('Please enter an invoice number before saving.');
      return;
    }
    const clash = invoices.find(
      (i) => i.id !== invoice.id && i.invoiceNumber.trim().toLowerCase() === number.toLowerCase()
    );
    if (clash && !window.confirm(`Invoice number ${number} is already used by another saved invoice. Save anyway?`)) {
      return;
    }

    const isNew = !invoice.id;
    const saved = {
      ...invoice,
      id: invoice.id || newId(),
      status: savedVersion ? savedVersion.status : 'unpaid',
      savedAt: new Date().toISOString(),
    };
    store.save(saved);
    setInvoice(saved);

    // Keep the invoice counter ahead of the highest number used
    const seq = parseInvoiceSeq(saved.invoiceNumber);
    if (seq !== null && seq >= settings.nextInvoiceNumber) {
      setSettings((s) => ({ ...s, nextInvoiceNumber: seq + 1 }));
    }
    notify(isNew ? `Saved ${saved.invoiceNumber}` : `Updated ${saved.invoiceNumber}`);
  }, [invoice, invoices, savedVersion, settings.nextInvoiceNumber, store, setInvoice, setSettings, notify]);

  const openInvoice = (inv) => {
    if (inv.id !== invoice.id && !confirmDiscard()) return;
    const { total, ...rest } = inv;
    setInvoice({ ...rest });
    goToEditor();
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
    goToEditor();
    notify('Copied — edit and Save as a new invoice');
  };

  const deleteInvoice = (inv) => {
    store.remove(inv.id);
    notify(`Deleted ${inv.invoiceNumber}`);
    if (inv.id === invoice.id) setInvoice((cur) => ({ ...cur, id: null, status: 'draft' }));
  };

  const togglePaid = (inv) => {
    const status = inv.status === 'paid' ? 'unpaid' : 'paid';
    store.patch(inv.id, { status });
    if (inv.id === invoice.id) setInvoice((cur) => ({ ...cur, status }));
  };

  // ---- clients -----------------------------------------------------------
  const applyClient = (client) => setInvoice((prev) => applyClientToInvoice(prev, client, clients));

  const saveClientFromInvoice = (updateExisting) => {
    const fields = {
      name: invoice.clientName.trim(),
      address: invoice.clientAddress,
      gstNumber: invoice.gstNumber,
      phone: invoice.clientPhone,
      email: invoice.clientEmail,
    };
    if (updateExisting && invoice.clientId) {
      setClients((list) => list.map((c) => (c.id === invoice.clientId ? { ...c, ...fields } : c)));
      notify(`Updated client ${fields.name}`);
    } else {
      const id = newId();
      setClients((list) => [...list, { id, ...fields }]);
      setInvoice((prev) => ({ ...prev, clientId: id }));
      notify(`Added ${fields.name} to clients`);
    }
  };

  // ---- templates & settings ----------------------------------------------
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
    notify(`"${item.title.trim()}" added to quick-add buttons`);
  };

  const saveSettings = (newSettings, newTemplates) => {
    setSettings(newSettings);
    setItemTemplates(newTemplates);
    // A not-yet-saved invoice picks up the new business details straight away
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
    notify('Settings saved');
  };

  const addItems = (items, clientId) => {
    const client = clientId ? clients.find((c) => c.id === clientId) : null;
    setInvoice((prev) => ({ ...prev, items: [...prev.items, ...items] }));
    if (client) applyClient(client);
    notify(`Added ${items.length} item${items.length === 1 ? '' : 's'}${client ? ` · Bill to ${client.name}` : ''}`);
  };

  return {
    isDirty,
    isSaved: !!invoice.id,
    newInvoice,
    saveInvoice,
    openInvoice,
    duplicateInvoice,
    deleteInvoice,
    togglePaid,
    applyClient,
    saveClientFromInvoice,
    saveTemplateFromItem,
    saveSettings,
    addItems,
  };
}
