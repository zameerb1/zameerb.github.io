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
- **M1:** All session writes go through `security definer` RPCs (start/complete/abandon/get_active); a partial unique index enforces one open session per user; `FOR UPDATE` + idempotent settle means double-complete can never double-pay.
- **M1:** Completion window = planned end −5s (clock skew) … +15 min (tab sleep/offline grace); later than that settles as abandoned, 0 coins.
- **M1:** Bonuses stack: a 90-min session pays 90+10+25=125.
- **M1:** Breaks are client-side only (they pay nothing, so they need no server authority); starting a new session auto-abandons any lingering open one.
- **M1:** Streak days are UTC dates — simple and consistent; per-user timezones revisited at M7 if it stings.
- **M1:** Client mirrors economy/streak rules in `src/lib/economy.ts` for optimistic UI + tests; SQL remains the authority.
- **M2:** Café is fully procedural (no GLB downloads): four instanced primitive pools (box/cylinder/cone/blob) with per-instance color render the whole room in a handful of draw calls, keep the 3D chunk tiny, and keep every asset original. Pivot to CC0 kits only if a later room needs silhouettes primitives can't give.
- **M2:** Room layout is pure data (`cafe-geometry.ts` + `SEATS` in `palette.ts`) — M3's server assigns players to the same stable seat ids.
- **M2:** Avatars are procedural beans with code-driven breath/typing bob — no skeletal animation system, per the brief; disabled under `prefers-reduced-motion`.
- **M2:** Nameplates are drei `<Html>` DOM chips (crisp text, reuses design tokens) — fine at ≤20 players per room.
- **M2:** Room routes live outside the `(app)` chrome (full-bleed canvas); 3D bundle loads via `next/dynamic` `ssr:false` only on `/room/*`.
- **M3:** Room server auth asks Supabase itself (`/auth/v1/user` + PostgREST with the user's own token) instead of verifying JWTs locally — one round-trip per join, immune to signing-key drift, RLS stays authoritative.
- **M3:** Broadcasts are event-driven (join/leave/timer change), not 4Hz streaming — seats ARE positions, and remote countdowns tick locally from `startedAt`, so idle rooms cost nothing (hibernation) and never desync.
- **M3:** Relayed timer state is cosmetic by design; a hostile client can only fake what bystanders see — coins are still settled exclusively by Supabase RPCs.
- **M3:** Ghost cleanup = client pings every 20s updating `lastSeen` + a 60s DO alarm closing sockets silent >90s; a second tab closes and replaces the first (one presence per player).
- **M3:** `DEV_ALLOW_ANON` lets `dev:<handle>` tokens join in local dev so multiplayer is testable with zero Supabase config; the flag is never set in production.
- **M3:** One public café room (`cafe:main`, capacity 10) with a friendly "room full" state; sharding + private rooms arrive in M6 with the rooms table.
- **M4:** Ambience is synthesized live in Web Audio (noise shaping + generative chord pad + scheduled crackles) instead of looping files — seamless by construction, zero assets, tiny bundle; noise buffers additionally bake an equal-power crossfade into the loop point.
- **M4:** Audio opt-in does not persist across visits (only the mix does) — autoplay policies require a gesture anyway, and surprise sound is hostile.
- **M4:** Tasks are a plain RLS table (no definer RPCs) because they carry no economy; checklist counts ride the presence wire as cosmetic `tasksDone/tasksTotal`.
- **M4:** Mini mode = Document PiP window (React portal) where supported, with an always-on tab-title + drawn-favicon countdown as the universal fallback.
- **M5:** Coins are spent in exactly one place: `purchase_cosmetic()` (definer, row-locked, idempotent under double-click); a DB trigger rejects equipping unowned items, so `avatar_config` stays honest even against hostile clients.
- **M5:** Cosmetics are procedural mesh variants keyed by slug (no assets); the shop previews them as a 2D SVG bean — cheaper than a 3D viewport and cuter.
- **M5:** Cross-tab look updates: the room tab refetches `avatar_config` on visibilitychange and rebroadcasts it over the wire; relayed looks are cosmetic-trust like timers (DB remains authoritative).
- **M5:** Catalog is seeded in the migration and mirrored in `cosmetics-catalog.ts` for the dev harness; prices at purchase always come from the DB.
