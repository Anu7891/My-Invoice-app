import {
  amountInWords,
  applyClientToInvoice,
  calcTotals,
  formatCurrency,
  formatInvoiceNumber,
  itemAmount,
  parseInvoiceSeq,
  priceOptions,
  weightToTons,
} from './invoice';

describe('invoice calculations', () => {
  it('multiplies quantity × rate, or uses the fixed price', () => {
    expect(itemAmount({ quantity: '29.065', price: '600' })).toBeCloseTo(17439);
    expect(itemAmount({ quantity: 5, price: 130, isFixedPrice: true })).toBe(130);
    expect(itemAmount({ quantity: '', price: 'abc' })).toBe(0);
  });

  it('adds tax on top of the subtotal', () => {
    const totals = calcTotals({
      taxRate: 18,
      items: [
        { quantity: 29.065, price: 150 },
        { quantity: 1, price: 130 },
      ],
    });
    expect(totals.subtotal).toBeCloseTo(4489.75);
    expect(totals.tax).toBeCloseTo(808.16);
    expect(totals.total).toBeCloseTo(5297.91);
  });

  it('converts weights to tons', () => {
    expect(weightToTons('29065kg')).toBe(29.065);
    expect(weightToTons('29,065 kg')).toBe(29.065);
    expect(weightToTons('12.2 MT')).toBe(12.2);
    expect(weightToTons('n/a')).toBeNull();
  });
});

describe('formatting', () => {
  it('formats rupees in the Indian style', () => {
    expect(formatCurrency(1234567.5)).toBe('₹12,34,567.50');
  });

  it('writes amounts in words (lakh / crore)', () => {
    expect(amountInWords(17569)).toBe('Rupees Seventeen Thousand Five Hundred Sixty Nine Only');
    expect(amountInWords(125000.5)).toBe('Rupees One Lakh Twenty Five Thousand and Fifty Paise Only');
  });
});

describe('invoice numbering', () => {
  it('pads the counter with the prefix', () => {
    expect(formatInvoiceNumber({ invoicePrefix: 'INV-', numberPadding: 3, nextInvoiceNumber: 7 })).toBe('INV-007');
  });

  it('reads the counter back from a number', () => {
    expect(parseInvoiceSeq('KS/25-26/012')).toBe(12);
    expect(parseInvoiceSeq('DRAFT')).toBeNull();
  });
});

describe('price list', () => {
  it('builds ₹300 → ₹900 in steps of ₹50', () => {
    const list = priceOptions({ priceMin: 300, priceMax: 900, priceStep: 50 });
    expect(list[0]).toBe(300);
    expect(list[list.length - 1]).toBe(900);
    expect(list).toHaveLength(13);
  });
});

describe('client defaults', () => {
  const clients = [
    { id: 'abhishek', name: 'Abhishek Ispat', defaultFrom: 'Ichchapore' },
    { id: 'saturn', name: 'Saturn Industries' },
  ];

  it("fills the client's default From location on empty items only", () => {
    const inv = {
      clientId: '',
      items: [
        { id: 1, fromLocation: '' },
        { id: 2, fromLocation: 'Hazira' },
      ],
    };
    const next = applyClientToInvoice(inv, clients[0], clients);
    expect(next.clientName).toBe('Abhishek Ispat');
    expect(next.items.map((i) => i.fromLocation)).toEqual(['Ichchapore', 'Hazira']);
  });

  it('clears the automatic From when switching to another client', () => {
    const inv = { clientId: 'abhishek', items: [{ id: 1, fromLocation: 'Ichchapore' }] };
    expect(applyClientToInvoice(inv, clients[1], clients).items[0].fromLocation).toBe('');
  });
});
