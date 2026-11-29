import { calcTotals, todayISO } from './invoice';

/** Totals for the dashboard: everything, this month, and unpaid. */
export function computeStats(invoices, month = todayISO().slice(0, 7)) {
  const sum = (list) => list.reduce((s, inv) => s + calcTotals(inv).total, 0);
  const thisMonth = invoices.filter((i) => (i.invoiceDate || '').startsWith(month));
  const unpaid = invoices.filter((i) => i.status !== 'paid');
  return {
    allTotal: sum(invoices),
    allCount: invoices.length,
    monthTotal: sum(thisMonth),
    monthCount: thisMonth.length,
    unpaidTotal: sum(unpaid),
    unpaidCount: unpaid.length,
  };
}

/** Distinct non-empty values, most used first (max 50). */
export function topValues(values) {
  const counts = new Map();
  values.forEach((v) => {
    const s = String(v || '').trim();
    if (s) counts.set(s, (counts.get(s) || 0) + 1);
  });
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([v]) => v)
    .slice(0, 50);
}

/** Autocomplete lists learned from saved invoices, the open invoice and the item templates. */
export function buildSuggestions({ invoices, currentItems = [], itemTemplates = [], defaultTruckNo = '' }) {
  const allItems = [...invoices.flatMap((i) => i.items || []), ...currentItems];
  return {
    titles: topValues([...itemTemplates.map((t) => t.title), ...allItems.map((i) => i.title)]),
    places: topValues(allItems.flatMap((i) => [i.fromLocation, i.toLocation])),
    deliveredTo: topValues(allItems.map((i) => i.deliveredTo)),
    trucks: topValues([defaultTruckNo, ...allItems.map((i) => i.truckNo)]),
    extraLabels: topValues(allItems.flatMap((i) => (i.extraDetails || []).map((d) => d.label))),
  };
}

/**
 * Search + filter + sort for the invoices list.
 * `rows` are `{ inv, total }`; `status` is 'all' | 'paid' | 'unpaid'. Newest first.
 */
export function filterInvoices(rows, { query = '', client = '', status = 'all' } = {}) {
  const needle = query.trim().toLowerCase();
  const matches = ({ inv }) =>
    !needle ||
    [
      inv.invoiceNumber,
      inv.clientName,
      ...(inv.items || []).map((i) => `${i.title} ${i.truckNo} ${i.fromLocation} ${i.toLocation}`),
    ]
      .join(' ')
      .toLowerCase()
      .includes(needle);
  return rows
    .filter(({ inv }) => !client || inv.clientName === client)
    .filter(({ inv }) => status === 'all' || (status === 'paid' ? inv.status === 'paid' : inv.status !== 'paid'))
    .filter(matches)
    .sort(
      (a, b) =>
        (b.inv.invoiceDate || '').localeCompare(a.inv.invoiceDate || '') ||
        (b.inv.invoiceNumber || '').localeCompare(a.inv.invoiceNumber || '')
    );
}
