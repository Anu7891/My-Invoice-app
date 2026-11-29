# Architecture

## Overview

```mermaid
flowchart LR
  subgraph Browser
    UI["React UI<br/>app/ · features/*/components"]
    Hooks["App hooks<br/>useAppData · useInvoiceActions"]
    Lib["Pure logic<br/>features/*/lib"]
    Store["Browser storage<br/>services/storage"]
    Sync["Cloud sync<br/>services/firebase"]
  end
  Firestore[("Firestore<br/>users/{uid}/…")]
  Auth["Google sign-in"]

  UI --> Hooks
  Hooks --> Lib
  Hooks --> Store
  Hooks --> Sync
  Sync <--> Firestore
  Sync --> Auth
```

- **UI components** render props and call callbacks. They hold only view state (open/closed, filters).
- **`app/hooks/useAppData`** owns all persistent data: settings, clients, item templates, saved invoices and the
  invoice being edited. **`useInvoiceActions`** turns user intent (save, open, duplicate, mark paid…) into state changes.
- **`features/*/lib`** contains pure functions — totals, numbering, item operations, search/filter, export. They have
  no React or storage dependencies and are unit-tested.
- **`services/`** is the only place that talks to the outside world (localStorage, Firebase).

## Data & sync

| Data                         | Signed out      | Signed in (Google)                                  |
| ---------------------------- | --------------- | --------------------------------------------------- |
| Saved invoices               | browser storage | `users/{uid}/invoices/{id}` — live, offline-capable |
| Clients                      | browser storage | `users/{uid}/meta/clients`                          |
| Settings & item templates    | browser storage | `users/{uid}/meta/settings`                         |
| Invoice being edited (draft) | browser storage | browser storage (per device)                        |

- On first sign-in, invoices created on that device are uploaded; afterwards the cloud is the source of truth.
- Firestore's persistent cache keeps the app usable offline; writes sync automatically when back online.
- Security rules (`firestore.rules`) allow each user to access only their own `users/{uid}/…` documents.
- **Demo mode** (`?demo`) uses a separate storage prefix (`invoiceApp.demo.`), fictional data and no cloud.

## Printing & export

`InvoicePreview` renders an A4 sheet (794 px wide) scaled to fit the pane. Print and HTML export clone that same
DOM into a standalone document styled by `PRINT_CSS` (`features/invoices/lib/exportInvoice.js`), and the preview
styles are generated from the same rules — so what you see is what prints. Images (signature) are inlined as data
URLs so exported files work offline.

## Feature flags

`src/config/features.js` — e.g. `scan: false` hides photo scanning (Tesseract OCR runs fully in the browser; its
files are copied to `public/ocr` by `scripts/copy-ocr-assets.js` on install/build).

## Decisions

| Decision                            | Why                                                                          |
| ----------------------------------- | ---------------------------------------------------------------------------- |
| Create React App + plain CSS        | Small app, no build config to maintain; design tokens in `styles/global.css` |
| Firebase (Spark plan)               | Free, never pauses, auth + realtime + offline in one SDK, no server to run   |
| Feature folders + `lib/` pure logic | Changes stay local to a feature; business rules are testable without the UI  |
| Absolute imports from `src/`        | Moving files doesn't break deep `../../..` paths                             |
| Vercel Git integration              | Production on `master`, a preview URL for every branch/PR, zero config       |
