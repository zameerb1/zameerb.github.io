# Decisions

One line per non-obvious choice, newest last. (M numbers = milestones.)

- **M0:** Realtime transport = Cloudflare Durable Objects (one DO per room), not Supabase Realtime — rooms are stateful actors; DO gives per-room authority, native WebSockets + hibernation on the free plan. Supabase stays the durable truth (sessions, coins).
- **M0:** Coins move only through privileged server code validated against `sessions`; enforced in the DB via column-level grants (clients may update only `display_name`, `avatar_config`).
- **M0:** Design system "lamplight at dusk": linen/parchment surfaces, espresso ink, honey accent, moss progress, clay reserved for destructive. Type = Baloo 2 (display) + Karla (body) + Spline Sans Mono (timer digits). Signature mark = mug-from-above whose crema ring is the timer dial.
- **M0:** Hand-rolled shadcn-style primitives (button/input/card on cva) instead of the shadcn generator — avoids the default look and unused Radix weight; Radix pieces get added when a real dialog/popover need appears.
- **M0:** `src/proxy.ts` (Next 16 rename of middleware) refreshes Supabase session cookies + optimistic redirects; real auth checks live in layouts and RLS.
- **M0:** App must boot with zero env config (setup guidance instead of crash) so `pnpm build` and CI never depend on secrets.
- **M0:** Handles are auto-generated (`emailprefix_1234`) by a DB trigger at signup; a "pick your handle" flow is deferred to M7 onboarding.
- **M0:** Coin formula locked with product owner: 1 coin per completed minute, +10 bonus at ≥50 min, +25 at ≥90 min; abandoned sessions pay 0.
