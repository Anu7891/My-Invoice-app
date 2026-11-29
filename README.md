# Invoice Editor React App

A modern React-based invoice editor that allows you to create professional invoices with a live preview.

## Features

- **Live Preview**: Real-time preview of your invoice as you type
- **No code changes needed** – everything is managed inside the app and saved in your browser:
  - **Settings**: business details, bank, signature name & image, agreement text, tax, default truck no.
  - **Clients**: add / edit / delete clients, or save a new client straight from the Bill To form
  - **Quick-add item templates**: one-click buttons like "+ Transport" or "+ Weighing Bill" with their default price
  - **Saved invoices**: save, reopen, duplicate, mark paid/unpaid, search and filter by client
- **📷 Scan slips from photos (free & offline)** — *currently switched off; set `scan: true` in `src/features.js` to enable*: upload, drag-drop, paste (Ctrl+V) or take a photo of a
  weighbridge slip / challan. The app reads the truck no., date and net weight (gross − tare) and adds the items,
  and switches "Bill To" when it recognises the client. Uses open-source Tesseract OCR inside the browser —
  no account, no API key, no internet needed; photos never leave your device.
- **Price dropdown**: ₹300 → ₹900 in steps of ₹50, plus "Custom…" to type any value (range editable in Settings)
- **Interactive UI**: live totals, this-month / unpaid summary, drag items to reorder, smooth animations
- **Mobile friendly**: Edit / Preview switch, floating 📷 button that opens the phone camera, large tap targets
- **Auto invoice numbering**: prefix + counter (e.g. `INV-001`), goes up automatically on every save
- **Smart items**: quantity filled from weight (29065kg → 29.065), delivery details copied from the previous item,
  duplicate / collapse items, autocomplete for locations, trucks and delivered-to, custom detail lines (e.g. Challan No)
- **Optional tax line** (GST %) and amount in words
- **Backup / restore** all data to a JSON file (Settings → Backup)
- **Export Options**: standalone HTML file (signature embedded) and Print / Save as PDF
- **Keyboard**: `Ctrl + S` saves the current invoice
- **Responsive Design**: Works on desktop and mobile devices
- **Same Layout**: Maintains the exact visual design of the original invoice

> Without the cloud database, data is stored in the browser. Use **Settings → Backup** to move it, or set up the free cloud database below.

## Invoices list & cloud database (free)

The **Invoices** page lists every saved invoice with search, client / paid filters, totals, and
**Edit · Duplicate · Mark paid · Delete**. Edit opens the invoice in the editor; **Save** updates it.

Invoices, clients and settings can be stored in **Google Firebase (Firestore)** — free forever for
this kind of use (the free plan allows 20,000 writes and 50,000 reads *per day*), it never pauses,
and the same data shows up on your phone and computer. Each user's data is private
(Google sign-in + `firestore.rules`). It also works offline and syncs when back online.

### One-time setup (≈10 minutes)

1. Go to <https://console.firebase.google.com> → **Add project** (any name, Analytics not needed).
   It stays on the free **Spark** plan — no card required.
2. **Build → Firestore Database → Create database** → *Production mode* → location **asia-south1 (Mumbai)**.
3. **Build → Authentication → Get started → Sign-in method → Google → Enable**.
4. **Project settings (⚙) → Your apps → Web `</>`** → register the app → copy the `firebaseConfig` values.
5. In this folder copy `.env.example` to `.env` and paste the values. Restart `npm start`.
6. Open **Invoices → Sign in with Google**. Invoices you already saved on this device are uploaded automatically.

### Put the app online (free hosting, works on any phone)

```bash
npx firebase-tools login          # once
npx firebase-tools use --add      # once, pick your project
npm run deploy                    # builds + uploads the app and the security rules
```

Open `https://<your-project>.web.app` on your phone and sign in with the same Google account.

### Data layout

```
users/{uid}/invoices/{invoiceId}   one document per invoice
users/{uid}/meta/clients           { list: [...] }
users/{uid}/meta/settings          { settings, itemTemplates }
```

Code: `src/cloud/firebase.js` (Firestore CRUD), `src/hooks/useCloud.js` (sync logic, tested in
`useCloud.test.js`), `src/components/InvoicesPage.js` (list UI).

## Getting Started

### Prerequisites

- Node.js (version 14 or higher)
- npm or yarn

### Installation

1. Navigate to the project directory:
   ```bash
   cd "E:\My Projects\My-Invoice-app"
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm start
   ```

4. Open your browser and go to `http://localhost:3000`

### Using it on your phone

1. Run `npm start` on your computer.
2. Connect the phone to the **same Wi-Fi**, then open `http://<your-computer-IP>:3000` in the phone's browser
   (find the IP with `ipconfig` on Windows, e.g. `http://192.168.1.5:3000`).

> Each browser keeps its own data — use Settings → Backup to move clients/invoices between computer and phone.

### Building for Production

To create a production build:

```bash
npm run build
```

This will create a `build` folder with the production-ready files.

## Usage

1. **First time**: open **Settings** and check your business, bank and signature details, and invoice number prefix
2. **New**: starts a fresh invoice with the next number and today's date
3. **Bill To**: pick a client, or type a new one and click "Save … to client list"
4. **Items**: use the quick-add buttons; type the weight and the quantity fills itself
5. **Save** (or `Ctrl + S`): stores the invoice under **Invoices** and bumps the invoice number
6. **Export HTML** or **Print / PDF**

## Project Structure

```
invoice-react-app/
├── public/
│   ├── index.html
│   └── images/
│       └── sign.png
├── src/
│   ├── components/
│   │   ├── InvoiceEditor.js / .css    # the form
│   │   ├── InvoicePreview.js / .css   # the live invoice
│   │   ├── ClientManager.js           # add / edit clients
│   │   ├── SettingsPanel.js           # business, bank, numbering, templates, backup
│   │   ├── InvoiceHistory.js          # saved invoices
│   │   └── Modal.js / .css
│   ├── hooks/usePersistentState.js    # state that is saved in the browser
│   ├── utils/
│   │   ├── invoice.js                 # default data, calculations, formatting
│   │   ├── storage.js                 # localStorage + backup
│   │   └── exportInvoice.js           # HTML export & print
│   ├── App.js
│   ├── App.css
│   ├── index.js
│   └── index.css
├── package.json
└── README.md
```

## Components

- **App.js**: Main application component – invoice actions (new, save, open, duplicate) and toolbar
- **InvoiceEditor.js**: Form-based editor for invoice data
- **InvoicePreview.js**: Live preview of the invoice (also the source for export/print)
- **utils/invoice.js**: The starting data used the very first time the app opens

## Technologies Used

- React 18
- JavaScript (ES6+)
- CSS3
- HTML5

## License

This project is open source and available under the MIT License.
