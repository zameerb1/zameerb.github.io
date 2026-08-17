# Deepwell

A cozy, multiplayer focus timer in your browser. Take a seat in a warm
low-poly room full of real people who are also working, start a timer, name
your task, and let the quiet company keep you in the chair.

**Stack:** Next.js (App Router) · TypeScript strict · React Three Fiber ·
Supabase (Postgres + Auth) · Cloudflare Durable Objects (realtime rooms) ·
Tailwind CSS v4.

## Setup

Requires Node 22+ and pnpm 10+.

```bash
pnpm install
cp .env.example .env.local
```

### 1. Supabase (auth + database)

1. Create a free project at [supabase.com/dashboard](https://supabase.com/dashboard).
2. In **Project Settings → API**, copy the project URL and anon key into
   `.env.local` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
   Copy the service role key into `SUPABASE_SERVICE_ROLE_KEY` (server-only —
   never expose or commit it).
3. Apply the migrations in `supabase/migrations/` in filename order — see
   [`supabase/README.md`](supabase/README.md) for the two ways to do that.
4. **Auth → URL Configuration**: set the site URL to `http://localhost:3000`
   (add your production URL later).
5. Optional — Google sign-in: **Auth → Providers → Google**, add OAuth
   credentials from Google Cloud Console. Magic-link email works without
   this.

### 2. Run it

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000), sign in with your
email, click the link, and you're at your desk. Without `.env.local` the
app still boots and shows setup guidance instead of crashing.

## Scripts

| Command             | What it does                   |
| ------------------- | ------------------------------ |
| `pnpm dev`          | Dev server                     |
| `pnpm build`        | Production build               |
| `pnpm typecheck`    | Route typegen + `tsc --noEmit` |
| `pnpm lint`         | ESLint                         |
| `pnpm test`         | Unit tests (Vitest)            |
| `pnpm e2e`          | End-to-end tests (Playwright)  |
| `pnpm format`       | Prettier write                 |
| `pnpm format:check` | Prettier check (CI)            |

## Project notes

- [`DECISIONS.md`](DECISIONS.md) — one line per non-obvious choice.
- [`ASSETS.md`](ASSETS.md) — provenance + license for every 3D/audio asset.
- Timers are **server-authoritative**: the client asks to start a session;
  only the server decides completion and coin payout. See
  `supabase/migrations/` for the rules encoded in the database.
