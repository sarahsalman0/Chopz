# Chopz

AI Hair-Cutting Coach: a web app that teaches beginners to cut hair, step by step.

## Stack

React 19, TypeScript, Vite, Tailwind CSS v4, Zustand. ESLint + Prettier for code style, Vitest + Testing Library for tests, GitHub Actions for CI.

## Setup

Needs Node 22 or newer (see `.nvmrc`).

```bash
npm install
npm run dev        # start the dev server at http://localhost:5173
```

## Scripts

| Command                | What it does                    |
| ---------------------- | ------------------------------- |
| `npm run dev`          | Dev server with hot reload      |
| `npm run build`        | Typecheck and production build  |
| `npm run preview`      | Serve the production build      |
| `npm run lint`         | ESLint                          |
| `npm run typecheck`    | TypeScript project check        |
| `npm test`             | Run tests once                  |
| `npm run test:watch`   | Run tests in watch mode         |
| `npm run format`       | Format everything with Prettier |
| `npm run format:check` | Check formatting (CI runs this) |

CI runs lint, format check, typecheck, tests and build on every pull request and on pushes to `main`.

## Folder structure

```
src/
  components/   shared UI components
  features/     one folder per feature (onboarding, tutorial, coach, ...)
  stores/       Zustand stores
  lib/          helpers and API clients
  test/         test setup
```

Tests live next to the code they test as `*.test.ts(x)`.

## Notes

TypeScript is pinned to 6.0 because typescript-eslint does not support TypeScript 7 yet.
