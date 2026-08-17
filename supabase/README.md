# Database migrations

SQL migrations for the Deepwell Supabase project, in filename order.

## Applying them

**Option A — Supabase dashboard (no CLI):**
Open your project → SQL Editor → paste each file from `migrations/` in
filename order → Run.

**Option B — Supabase CLI:**

```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

## Rules encoded here

- `profiles.coins`, `total_focus_seconds`, `streak_days` are **not writable
  by clients** — column-level grants only allow `display_name` and
  `avatar_config`. Coins move exclusively through privileged server code
  that validates against `sessions`.
- Profiles are created by a trigger on `auth.users` — the app never inserts
  them.
- Every table ships with RLS enabled from its first migration.
