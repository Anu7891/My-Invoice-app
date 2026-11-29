# Invoice App

Invoice maker for transport & logistics billing — trips, weights, rates, GST — with a live A4 preview,
print/PDF/HTML export, a searchable invoice list, and a free cloud database so the same data is
available on phone and computer.

**Production:** <https://invoice-react-app-three.vercel.app> — deployed automatically from `master`.

| Area    | Tech                                                                            |
| ------- | ------------------------------------------------------------------------------- |
| UI      | React 18 (Create React App), plain CSS with design tokens, `lucide-react` icons |
| Data    | Firebase Firestore + Google sign-in (free Spark plan), offline cache            |
| Hosting | Vercel (Git integration) · CI on GitHub Actions                                 |
| Quality | ESLint (zero warnings), Prettier, Jest + Testing Library                        |

---

## Getting started

Prerequisites: **Node 20+** (`.nvmrc` pins 22) and npm.

```bash
git clone https://github.com/Anu7891/My-Invoice-app.git
cd My-Invoice-app
npm install
npm start            # http://localhost:3000
```

### Scripts

| Command                | What it does                                                             |
| ---------------------- | ------------------------------------------------------------------------ |
| `npm start`            | Dev server with hot reload                                               |
| `npm run build`        | Production build into `build/`                                           |
| `npm test`             | Unit tests in watch mode (`-- --watchAll=false` for a single run)        |
| `npm run lint`         | ESLint, fails on any warning                                             |
| `npm run lint:fix`     | Auto-fix lint issues                                                     |
| `npm run format`       | Format everything with Prettier                                          |
| `npm run format:check` | Check formatting (used in CI)                                            |
| `npm run verify`       | Everything CI runs: lint → format check → tests → build                  |
| `npm run deploy:rules` | Publish `firestore.rules` to Firebase (needs `npx firebase-tools login`) |

Run `npm run verify` before pushing — it is exactly what CI checks.

---

## Project structure

Feature-based layout. Imports are absolute from `src/` (configured in `jsconfig.json`), e.g.
`import Modal from 'components/ui/Modal'`. Files inside the same folder import each other relatively.

```
src/
├── app/                     # App shell: layout, navigation, top-level state (App.jsx)
├── components/ui/           # Reusable, feature-agnostic UI (Modal, SelectOrCustom, ZoomImage)
├── features/                # One folder per business feature
│   ├── invoices/
│   │   ├── components/      # InvoiceEditor, InvoicePreview, InvoicesPage
│   │   └── lib/             # Pure logic: totals, numbering, formatting, export/print (+ tests)
│   ├── clients/components/  # ClientManager
│   ├── settings/components/ # SettingsPanel
│   └── scan/                # Photo/OCR scanning (behind a feature flag)
├── services/
│   ├── firebase/            # Firestore/Auth wrapper, config, sync hooks (+ tests)
│   └── storage.js           # localStorage + backup/restore
├── hooks/                   # Generic hooks (usePersistentState, useAnimatedNumber)
├── lib/                     # Tiny shared helpers (number parsing)
├── config/features.js       # Feature flags
├── styles/global.css        # Design tokens & base styles
└── index.js                 # Entry point
```

Conventions:

- **Components** live in `PascalCase/` folders with `Component.jsx`, its CSS, and an `index.js` re-export.
- **`components/ui` never imports from `features/`**; features may import from `components`, `services`, `hooks`, `lib`.
- **Business logic stays in `lib/`** as pure functions with unit tests next to them (`*.test.js`).
- Feature flags live in `src/config/features.js` (e.g. `scan: false` hides photo scanning).

---

## Deployment

Vercel is connected to this GitHub repository:

| Push to               | Result                                                     |
| --------------------- | ---------------------------------------------------------- |
| `master`              | **Production** deploy → invoice-react-app-three.vercel.app |
| any other branch / PR | **Preview** deploy with its own URL (linked on the PR)     |

GitHub Actions (`.github/workflows/ci.yml`) runs lint, format check, tests and build on every push
and pull request. `vercel.json` holds the build settings, SPA rewrites, caching and security headers.

Recommended flow: create a branch → open a PR → check the CI result and the Vercel preview → merge to `master`.

### Cloud database (Firebase)

- Project: `my-invoice-app-287f5` (Firestore in `asia-south1`, Google sign-in).
- Web config: `src/services/firebase/config.js` — these values identify the project and are not secret.
  Override them locally with `REACT_APP_FIREBASE_*` in a `.env` file (see `.env.example`; `.env` is git-ignored).
- Security: `firestore.rules` — each signed-in user can only read/write `users/{uid}/…`.
- New domains (e.g. a custom domain on Vercel) must be added in Firebase → Authentication → Settings →
  **Authorized domains**, otherwise Google sign-in is blocked there.

Data layout:

```
users/{uid}/invoices/{invoiceId}   one document per invoice
users/{uid}/meta/clients           { list: [...] }
users/{uid}/meta/settings          { settings, itemTemplates }
```

Without signing in, everything is stored in the browser (localStorage); Settings → Backup exports it as JSON.

---

## Features

- Editor with live A4 preview; print / save as PDF; standalone HTML export
- Clients with default "From" location (e.g. Abhishek Ispat → Ichchapore)
- Quick-add item templates, rate dropdown (₹300–₹900 + custom), quantity from weight, GST, amount in words
- Auto invoice numbering, duplicate, paid/unpaid tracking, search & filters
- Responsive: desktop two-pane layout, mobile tab bar and full-screen sheets
- Photo scanning of weighbridge slips (free, offline OCR) — disabled by default via feature flag
