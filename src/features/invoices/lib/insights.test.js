import { buildSuggestions, computeStats, filterInvoices, topValues } from './insights';

const inv = (date, status, price) => ({ invoiceDate: date, status, items: [{ quantity: 1, price }] });

describe('insights', () => {
  it('computes totals for all, this month and unpaid', () => {
    const stats = computeStats(
      [inv('2026-11-02', 'paid', 100), inv('2026-11-20', 'unpaid', 50), inv('2026-10-01', 'unpaid', 25)],
      '2026-11'
    );
    expect(stats).toEqual({
      allTotal: 175,
      allCount: 3,
      monthTotal: 150,
      monthCount: 2,
      unpaidTotal: 75,
      unpaidCount: 2,
    });
  });

  it('orders values by how often they are used', () => {
    expect(topValues(['Vapi', 'Udhna', 'Vapi', '', null, ' Udhna ', 'Vapi'])).toEqual(['Vapi', 'Udhna']);
  });

  it('builds autocomplete lists', () => {
    const s = buildSuggestions({
      invoices: [
        { items: [{ title: 'Transport', fromLocation: 'Ichchapore', toLocation: 'Vapi', truckNo: 'GJ21T5475' }] },
      ],
      itemTemplates: [{ title: 'Weighing Bill' }],
      defaultTruckNo: 'GJ21T5475',
    });
    expect(s.places).toEqual(['Ichchapore', 'Vapi']);
    expect(s.trucks).toEqual(['GJ21T5475']);
    expect(s.titles).toEqual(expect.arrayContaining(['Transport', 'Weighing Bill']));
  });
});

describe('filterInvoices', () => {
  const row = (n, date, clientName, status, truckNo) => ({
    inv: { invoiceNumber: n, invoiceDate: date, clientName, status, items: [{ title: 'Transport', truckNo }] },
    total: 1,
  });
  const rows = [
    row('INV-1', '2026-11-01', 'Saturn', 'paid', 'GJ21T5475'),
    row('INV-2', '2026-11-05', 'Metro', 'unpaid', 'MH04CD5678'),
  ];

  it('sorts newest first', () => {
    expect(filterInvoices(rows).map((r) => r.inv.invoiceNumber)).toEqual(['INV-2', 'INV-1']);
  });

  it('filters by status, client and search text (incl. truck number)', () => {
    expect(filterInvoices(rows, { status: 'unpaid' })).toHaveLength(1);
    expect(filterInvoices(rows, { client: 'Saturn' })[0].inv.invoiceNumber).toBe('INV-1');
    expect(filterInvoices(rows, { query: 'mh04' })[0].inv.invoiceNumber).toBe('INV-2');
  });
});
