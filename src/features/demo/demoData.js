// Fictional sample data for demo mode (`?demo`). No real people, accounts or numbers.
import {
  DEFAULT_ITEM_TEMPLATES,
  DEFAULT_SETTINGS,
  addDaysISO,
  createInvoice,
  itemFromTemplate,
  newId,
  todayISO,
} from 'features/invoices/lib/invoice';

/** A hand-drawn-looking demo signature (inline SVG, so nothing real is shown). */
const DEMO_SIGNATURE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="80" viewBox="0 0 240 80">
      <path d="M10 55 C 30 10, 45 70, 60 35 S 85 60, 100 30 S 125 65, 140 38 C 150 25, 165 60, 180 40 S 215 45, 230 30"
        fill="none" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/>
    </svg>`
  );

export const DEMO_SETTINGS = {
  ...DEFAULT_SETTINGS,
  business: {
    companyName: 'SHREE GANESH TRANSPORT',
    companyAddress: 'Shop 12, Transport Nagar\nSachin GIDC\nSurat 394230',
    panNumber: 'ABCDE1234F',
    phoneNumber: '98765 43210',
    email: 'accounts@example.com',
  },
  bank: {
    bankName: 'DEMO BANK (SURAT BRANCH)',
    accountNumber: '000012345678',
    ifscCode: 'DEMO0000123',
  },
  signatureName: 'R. SHARMA',
  signatureImage: DEMO_SIGNATURE,
  invoicePrefix: 'SGT/',
  nextInvoiceNumber: 105,
  defaultTruckNo: 'GJ05AB1234',
  defaultTaxRate: 0,
};

export const DEMO_CLIENTS = [
  {
    id: 'demo-sunrise',
    name: 'Sunrise Steel Pvt. Ltd.',
    address: 'Plot 45, GIDC Ichchapore\nHazira Road, Surat\nGujarat',
    gstNumber: 'GSTIN: 24AAAAA0000A1Z5',
    phone: '98250 00001',
    email: 'purchase@example.com',
    defaultFrom: 'Ichchapore',
  },
  {
    id: 'demo-metro',
    name: 'Metro Pipes & Tubes',
    address: 'Survey 210, Palsana Highway\nSurat, Gujarat',
    gstNumber: 'GSTIN: 24BBBBB1111B1Z4',
    phone: '',
    email: 'accounts@example.org',
  },
  {
    id: 'demo-coastal',
    name: 'Coastal Minerals Co.',
    address: 'Port Road, Hazira\nSurat, Gujarat',
    gstNumber: 'GSTIN: 24CCCCC2222C1Z3',
    phone: '',
    email: '',
  },
];

export const DEMO_TEMPLATES = DEFAULT_ITEM_TEMPLATES.map((t) => (t.qtyFromWeight ? { ...t, price: 600 } : t));

const trip = (overrides) => ({
  id: newId(),
  title: 'Transport',
  deliveredTo: '',
  deliveryDate: todayISO(),
  fromLocation: 'Ichchapore',
  toLocation: 'Vapi',
  truckNo: 'GJ05AB1234',
  weight: '',
  quantity: '',
  price: 600,
  isFixedPrice: false,
  qtyFromWeight: true,
  extraDetails: [],
  ...overrides,
});

const weighing = (date) =>
  trip({ title: 'Weighing Bill', price: 130, quantity: 1, qtyFromWeight: false, deliveryDate: date });

const invoiceFor = (client, number, daysAgo, items, status) => {
  const date = addDaysISO(todayISO(), -daysAgo);
  const base = createInvoice({ ...DEMO_SETTINGS, nextInvoiceNumber: number }, client);
  return {
    ...base,
    id: `demo-${number}`,
    status,
    invoiceDate: date,
    dueDate: addDaysISO(date, DEMO_SETTINGS.dueDays),
    signatureDate: date,
    items: items(date),
  };
};

export const DEMO_INVOICES = [
  invoiceFor(
    DEMO_CLIENTS[0],
    101,
    24,
    (d) => [trip({ deliveryDate: d, deliveredTo: 'Sunrise Godown', weight: '28450kg', quantity: 28.45 }), weighing(d)],
    'paid'
  ),
  invoiceFor(
    DEMO_CLIENTS[1],
    102,
    15,
    (d) => [
      trip({
        deliveryDate: d,
        fromLocation: 'Sachin',
        toLocation: 'Silvassa',
        weight: '24100kg',
        quantity: 24.1,
        price: 750,
      }),
    ],
    'paid'
  ),
  invoiceFor(
    DEMO_CLIENTS[0],
    103,
    6,
    (d) => [
      trip({ deliveryDate: d, toLocation: 'Valsad', weight: '29065kg', quantity: 29.065, price: 650 }),
      trip({
        deliveryDate: d,
        toLocation: 'Navsari',
        weight: '18200kg',
        quantity: 18.2,
        price: 500,
        truckNo: 'GJ21T5475',
      }),
      weighing(d),
    ],
    'unpaid'
  ),
  invoiceFor(
    DEMO_CLIENTS[2],
    104,
    2,
    (d) => [
      trip({
        deliveryDate: d,
        fromLocation: 'Hazira',
        toLocation: 'Udhna',
        weight: '31000kg',
        quantity: 31,
        price: 550,
        extraDetails: [{ id: newId(), label: 'Challan No', value: 'CM-2291' }],
      }),
    ],
    'unpaid'
  ),
];

/** The invoice open in the editor when the demo starts. */
export const createDemoDraft = () => {
  const inv = createInvoice(DEMO_SETTINGS, DEMO_CLIENTS[0]);
  const [transport, weigh] = DEMO_TEMPLATES;
  const first = {
    ...itemFromTemplate(transport, DEMO_SETTINGS),
    fromLocation: 'Ichchapore',
    toLocation: 'Vapi',
    deliveredTo: 'Sunrise Godown',
    weight: '29065kg',
    quantity: 29.065,
  };
  const second = { ...itemFromTemplate(weigh, DEMO_SETTINGS, first) };
  return { ...inv, items: [first, second] };
};
