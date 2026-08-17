# Deepwell — working brief

A cozy, multiplayer focus timer for the browser. Core loop: pick a cozy
low-poly 3D room (café/library), sit next to real people, run a focus
timer, earn coins, spend on cosmetics. Full product brief lives with the
product owner; this file is the standing engineering contract.

## Hard rules

- **Server-authoritative timers.** Clients never claim earnings. The server
  stamps session start and alone decides completion + payout. Assume every
  client is hostile.
- **No copied assets or names.** Original or CC0 only (Kenney, Poly Pizza,
  Quaternius); log everything in `ASSETS.md`. The product is Deepwell — no
  competitor names in user-facing copy, metadata, or commit messages.
- **No secrets in the repo.** `.env.example` only. No paid services without
  asking the product owner.
- `pnpm install && pnpm dev` must work on a fresh machine after the
  documented `.env` setup, or the milestone isn't done.
- Milestone exit bar: tests green, `pnpm build` + `pnpm typecheck` clean,
  commit at the milestone boundary, 3-line summary of what changed.

## Stack (locked)

Next.js App Router + TS strict · R3F/drei · Zustand · Tailwind v4 +
hand-rolled cva primitives (restyled, never default-looking) · Supabase
(Postgres/Auth, RLS on everything) · Cloudflare Durable Objects for rooms
(one DO per room) · Web Audio for gapless ambient loops · Vitest +
Playwright · Deploy: Vercel + Cloudflare Workers.

## Quality bar

- Cozy is the product: warm palette ("lamplight at dusk" tokens in
  `globals.css`), soft shadows, spring easing, generous spacing.
- Performance: ≤1.5MB first-load JS on the room route (code-split 3D),
  ≤60k tris, ≤20 draw calls (instancing), no memory growth over 90 min.
- Accessibility: full keyboard timer control, `prefers-reduced-motion`
  respected, audio opt-in only, sane screen-reader labels.
- Resilience: timer survives refresh, tab sleep, network loss; reconcile
  against server time on every visibility change.

## Working agreements

- Milestones M0–M7 tracked in the session task list; commit per milestone.
- Never leave stub logic silently — mark `// TODO(mN): …` and surface it in
  the milestone summary.
- Ask before: schema changes after M3, dependencies >~50kb, anything
  costing money, coin-economy changes.
- Record every non-obvious choice as one line in `DECISIONS.md`.
- Two failed fixes for the same bug → write a failing test before trying a
  third time.
