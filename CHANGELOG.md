# Changelog

## 2.0.0 — 2026-11-29

### Added

- Invoices page: search, client & paid/unpaid filters, totals, edit / duplicate / delete
- Cloud database (Firebase Firestore + Google sign-in) with offline support and sync across devices
- Demo mode (`?demo`) with fictional sample data
- Client default "From" location; From/To place dropdowns; rate dropdown ₹300–₹900 + custom
- Redesigned UI with live A4 preview, mobile tab bar and sheets
- Photo scanning of weighbridge slips (feature flag, off by default)
- CI (GitHub Actions), ESLint, Prettier, unit tests, Vercel configuration

### Changed

- Feature-based project structure with absolute imports; App and editor split into small components and hooks

## 1.0.0

- Initial invoice editor with preview, HTML export and print
