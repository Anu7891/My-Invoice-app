<div align="center">

# 🧾 Invoice App

**Fast, mobile-friendly invoicing for transport & logistics businesses.**
Trips, weights, rates and GST in, a clean printable A4 invoice out.

[![CI](https://github.com/Anu7891/My-Invoice-app/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/Anu7891/My-Invoice-app/actions/workflows/ci.yml)
[![Deployed on Vercel](https://img.shields.io/badge/deployed%20on-Vercel-000?logo=vercel)](https://invoice-react-app-three.vercel.app)
![React 18](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Firestore-ffca28?logo=firebase&logoColor=black)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

### [▶ Try the live demo](https://invoice-react-app-three.vercel.app/?demo) · [Open the app](https://invoice-react-app-three.vercel.app)

<sub>The demo loads sample data for a fictional company — no sign-up, nothing is saved to the cloud.</sub>

<img src="docs/screenshots/demo.gif" alt="Editing an invoice, saving it and managing invoices" width="900" />

</div>

---

## Screenshots

| Editor with live A4 preview                    | Invoices list                                      |
| ---------------------------------------------- | -------------------------------------------------- |
| ![Editor](docs/screenshots/desktop-editor.png) | ![Invoices](docs/screenshots/desktop-invoices.png) |

**On a phone** — edit, preview the exact A4 page, and manage invoices from the bottom tab bar:

![Mobile screens](docs/screenshots/mobile.png)

## Features

- **Live A4 preview** that matches the printed page exactly; **Print / Save as PDF** and standalone **HTML export**
- **Trips made quick** — quick-add templates, route & truck carried over from the previous trip,
  quantity calculated from weight (29065 kg → 29.065 t), rate dropdown (₹300–₹900 or custom)
- **Clients** with saved details and a default "From" place (e.g. Abhishek Ispat → Ichchapore)
- **Invoices list** — search by number, client, truck or place; filter paid/unpaid; edit, duplicate, delete
- **Totals at a glance** — this month, unpaid, all-time; GST and amount in words
- **Auto numbering** (`INV-001`, `KS/25-26/012`, …) that keeps itself ahead of the highest number used
- **Cloud sync** with Google sign-in — same data on phone and computer, works offline
- **Responsive** — two-pane desktop layout, native-feeling mobile tab bar and sheets
- Photo scanning of weighbridge slips (free, offline OCR) behind a feature flag

## Tech stack

| Area    | Choice                                                                                 |
| ------- | -------------------------------------------------------------------------------------- |
| UI      | React 18 (Create React App), plain CSS with design tokens, `lucide-react` icons, Inter |
| Data    | Firebase Firestore + Google sign-in (free Spark plan), browser storage when signed out |
| Hosting | Vercel (Git integration) — production from `master`, previews for every branch / PR    |
| Quality | ESLint (zero warnings), Prettier, Jest + Testing Library, GitHub Actions CI            |

## Getting started

Requires **Node 20+** (`.nvmrc` pins 22).

```bash
git clone https://github.com/Anu7891/My-Invoice-app.git
cd My-Invoice-app
npm install
npm start                 # http://localhost:3000  ·  add ?demo for sample data
```

| Command                | What it does                                                             |
| ---------------------- | ------------------------------------------------------------------------ |
| `npm start`            | Dev server with hot reload                                               |
| `npm run build`        | Production build into `build/`                                           |
| `npm test`             | Unit tests in watch mode (`-- --watchAll=false` for a single run)        |
| `npm run lint`         | ESLint — fails on any warning (`lint:fix` to auto-fix)                   |
| `npm run format`       | Prettier (`format:check` in CI)                                          |
| `npm run verify`       | **Everything CI runs**: lint → format check → tests → build              |
| `npm run deploy:rules` | Publish `firestore.rules` to Firebase (after `npx firebase-tools login`) |

## Project structure

Feature-based layout with absolute imports from `src/` (`import Card from 'components/ui/Card'`).
See **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** for the data flow and design decisions.

```
src/
├── app/                         App shell
│   ├── App.jsx                  composes pages, overlays and navigation (no business logic)
│   ├── hooks/                   useAppData (all persistent data) · useInvoiceActions (save, open, duplicate…)
│   └── layout/                  TopBar · TabBar (phones) · MoreSheet
├── components/ui/               Reusable, feature-agnostic UI: Card, Field, Modal, Toast, SelectOrCustom, ZoomImage
├── features/                    One folder per business feature
│   ├── invoices/
│   │   ├── components/          InvoiceEditor (+ sections/), InvoicePreview, InvoicesPage
│   │   └── lib/                 Pure logic + tests: invoice.js, items.js, insights.js, exportInvoice.js
│   ├── clients/                 ClientManager
│   ├── settings/                SettingsPanel
│   ├── cloud/                   CloudCard (sign-in & sync status)
│   ├── demo/                    Demo mode data & banner
│   └── scan/                    Photo/OCR scanning (feature flag)
├── services/
│   ├── firebase/                Firestore/Auth wrapper, config, sync hooks (+ tests)
│   └── storage.js               Browser storage, backup & restore
├── hooks/                       Generic hooks: usePersistentState, useToast, useKeyboardShortcut, useAnimatedNumber
├── lib/                         Tiny shared helpers
├── config/                      env.js (demo flag) · features.js (feature flags)
└── styles/global.css            Design tokens, base elements, utilities
```

**Conventions**

- Each component lives in a `PascalCase/` folder: `Component.jsx` + `Component.css` + `index.js`.
- `components/ui` never imports from `features/`. Features use `components`, `services`, `hooks`, `lib`.
- Business rules are **pure functions in `lib/`** with unit tests next to them; components stay thin.
- Keep component files small (≈250 lines max) — split into sections or hooks instead.

## Deployment

| Push to               | Result                                                              |
| --------------------- | ------------------------------------------------------------------- |
| `master`              | **Production** → <https://invoice-react-app-three.vercel.app>       |
| any other branch / PR | **Preview** deployment with its own URL, linked on the pull request |

CI (`.github/workflows/ci.yml`) runs lint, format check, tests and build on every push and PR.
`vercel.json` holds build settings, SPA rewrites, caching and security headers.

**Firebase:** project `my-invoice-app-287f5` (Firestore in Mumbai, Google sign-in). The web config in
`src/services/firebase/config.js` only identifies the project; access is protected by `firestore.rules`
(each user can read/write only `users/{uid}/…`). A new domain must be added under Firebase → Authentication →
Settings → **Authorized domains** before Google sign-in works there.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) — branch, `npm run verify`, open a PR, check the Vercel preview, merge.

## License

[MIT](LICENSE) © Anubhav Singh
