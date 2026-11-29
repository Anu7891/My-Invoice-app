# Contributing

## Workflow

1. Branch from `master`: `feat/<short-name>`, `fix/<short-name>` or `chore/<short-name>`.
2. Make the change. Keep components small and put business rules in `features/<feature>/lib/` with tests.
3. Run **`npm run verify`** (lint → format check → tests → build). CI runs the same.
4. Push and open a pull request into `master`. Vercel posts a **preview URL** on the PR — check it on desktop and phone.
5. Merge when CI is green. `master` deploys to production automatically.

## Commit messages

[Conventional Commits](https://www.conventionalcommits.org/): `feat: …`, `fix: …`, `refactor: …`, `docs: …`,
`chore: …`, `test: …`. One logical change per commit.

## Code style

- Prettier formats everything (`npm run format`); ESLint must report zero warnings.
- Absolute imports from `src/` (`components/ui/Card`); relative imports only inside the same folder.
- Component folders: `PascalCase/Component.jsx` + `Component.css` + `index.js`.
- `components/ui` must not import from `features/`.
- Prefer small pure functions in `lib/` over logic inside components; add a `*.test.js` next to them.

## Data & privacy

Never commit real customer data or credentials. Use demo mode (`?demo`) for screenshots — its data is fictional.
