-- M0: profiles ---------------------------------------------------------------
-- One row per auth user, created automatically by trigger.
-- coins / totals / streaks are NEVER writable by clients; only privileged
-- server code (service role) may touch them, and only via validation against
-- sessions (arrives in M1).

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  handle text not null unique check (handle ~ '^[a-z0-9_]{3,20}$'),
  display_name text not null default '' check (char_length(display_name) <= 40),
  avatar_config jsonb not null default '{}'::jsonb,
  coins integer not null default 0 check (coins >= 0),
  total_focus_seconds integer not null default 0 check (total_focus_seconds >= 0),
  streak_days integer not null default 0 check (streak_days >= 0),
  last_session_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Signed-in users can see everyone (needed to render other players in rooms).
create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (true);

-- Users may update their own row, but column grants below restrict WHICH
-- columns: display_name and avatar_config only.
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- No insert/delete policies: rows are created by the auth trigger below and
-- removed by the FK cascade when the auth user is deleted.

-- Column-level write protection: clients can only change these two columns.
revoke insert, update, delete on table public.profiles from authenticated, anon;
grant update (display_name, avatar_config) on table public.profiles to authenticated;

-- Keep updated_at honest.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Auto-create a profile (with a readable, unique handle) for new auth users.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  base text;
  candidate text;
begin
  base := lower(regexp_replace(split_part(coalesce(new.email, ''), '@', 1), '[^a-z0-9_]', '', 'g'));
  if base is null or char_length(base) < 3 then
    base := 'friend';
  end if;
  base := left(base, 14);

  loop
    candidate := base || '_' || lpad(floor(random() * 10000)::int::text, 4, '0');
    exit when not exists (select 1 from public.profiles where handle = candidate);
  end loop;

  insert into public.profiles (id, handle, display_name)
  values (
    new.id,
    candidate,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      initcap(replace(base, '_', ' '))
    )
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
