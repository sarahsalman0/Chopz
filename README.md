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

## Supabase

The database schema lives in `supabase/migrations/` and is applied with the Supabase CLI. Use the CLI for schema changes, not the SQL Editor, so the repo and the database stay in sync. Running the same migration both ways fails because the tables already exist.

### One-time setup

1. Install the CLI. On macOS: `brew install supabase/tap/supabase`. On Windows: `scoop bucket add supabase https://github.com/supabase/scoop-bucket.git` then `scoop install supabase`. Or run any command through npx, for example `npx supabase --version`.
2. Sign in: `supabase login` (opens the browser).
3. Link this folder to your project: `supabase link --project-ref <project-ref>`. The ref is the part before `.supabase.co` in your project URL, also under Project Settings > General. It asks for the database password.
4. Copy `.env.example` to `.env.local` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from Project Settings > API. `.env.local` is gitignored.

### Apply migrations

```bash
supabase db push --dry-run   # show which migrations would run
supabase db push             # apply them to the linked project
```

Run `supabase db push` again whenever a new file lands in `supabase/migrations/`. It only applies the ones not yet run.

### Add a migration

```bash
supabase migration new <name>   # creates supabase/migrations/<timestamp>_<name>.sql
```

### Current schema

- `public.profiles`: one row per user, keyed to `auth.users(id)`. Created empty by a trigger on sign-up and filled in by onboarding. Row level security lets each user read and update only their own row.

## Deployment

The app is hosted on [Vercel](https://vercel.com) (free Hobby plan) over HTTPS, which the camera and WebRTC features need. `vercel.json` holds the config: Vite build, a fallback to `index.html` so client-side routes load, long caching for hashed assets, and a `Permissions-Policy` header that lets the app itself use the camera and microphone.

- Every push to `main` deploys to production.
- Every pull request gets its own preview URL, posted on the PR by the Vercel bot.

Environment variables are set in Vercel under Project Settings > Environment Variables, not in the repo: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (same values as `.env.local`). Vite bakes them in at build time, so redeploy after changing them.

The production URL must also be listed in Supabase under Authentication > URL Configuration (Site URL and Redirect URLs), or sign-up confirmation emails link to the wrong place.

Sign-up, log in and log out use Supabase Auth with email and password (`src/stores/useAuthStore.ts`). In Supabase under Authentication > URL Configuration, set Site URL to `https://chopz.vercel.app` and add `https://chopz.vercel.app/**` and `http://localhost:5173/**` to Redirect URLs. If Authentication > Sign In / Providers > Email has "Confirm email" on, new users must click the emailed link before they can log in; the app tells them so.

## Colours

Colour design tokens live in `src/styles/tokens.css`, in two layers:

- **Palette**: the brand swatches (Gotham, Lip Gloss, Blowing Kisses, Ballerina, Tussie-Mussie, Mega Metal Mecha, Rosy Brown, Pale Violet Red) plus two darker shades added for text (Espresso, Smoky Mauve).
- **Semantic tokens**: what a colour is for. Components use only these, as Tailwind classes such as `bg-bg`, `bg-surface`, `text-text`, `text-text-muted`, `bg-accent text-on-accent`, `bg-accent-alt text-on-accent-alt`, `border-border`. The accents are fills for buttons and highlights, not text colours, because they are too light to read on the pinks.

To change the colours, edit the hex values in the palette, or point a semantic token at another palette colour. `src/styles/tokens.test.ts` fails if text, muted text, or the text on an accent drops below WCAG AA contrast (4.5:1) on any background.

## Folder structure

```
src/
  components/   shared UI components
  features/     one folder per feature (onboarding, tutorial, coach, ...)
  stores/       Zustand stores
  lib/          helpers and API clients
  test/         test setup
supabase/
  config.jsonc  Supabase CLI config
  migrations/   SQL migrations, applied with `supabase db push`
```

Tests live next to the code they test as `*.test.ts(x)`.

## Notes

TypeScript is pinned to 6.0 because typescript-eslint does not support TypeScript 7 yet.
