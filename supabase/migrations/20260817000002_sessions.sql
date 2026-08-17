-- M1: sessions + server-authoritative timer ----------------------------------
-- The client only ever asks: start / complete / abandon / what's active.
-- The server stamps all times, decides completion, and pays coins exactly
-- once. Clients cannot write sessions or coins directly at all.

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  room_id uuid, -- rooms arrive in M3 (FK added there)
  started_at timestamptz not null default now(),
  planned_seconds integer not null check (planned_seconds between 60 and 14400),
  ended_at timestamptz,
  completed boolean not null default false,
  coins_awarded integer not null default 0 check (coins_awarded >= 0),
  task_label text not null default '' check (char_length(task_label) <= 80),
  created_at timestamptz not null default now()
);

create index sessions_user_started_idx
  on public.sessions (user_id, started_at desc);

-- Hard guarantee: at most one open session per user.
create unique index sessions_one_active_per_user
  on public.sessions (user_id)
  where ended_at is null;

alter table public.sessions enable row level security;

create policy "sessions_select_own"
  on public.sessions for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- All writes go through the definer functions below.
revoke insert, update, delete on table public.sessions from authenticated, anon;

-- Payout: 1 coin per planned minute, +10 at >=50 min, +25 more at >=90 min.
-- Mirrored in src/lib/economy.ts — change both together.
create or replace function public.coins_for(planned_seconds integer)
returns integer
language sql
immutable
as $$
  select (planned_seconds / 60)
       + case when planned_seconds >= 50 * 60 then 10 else 0 end
       + case when planned_seconds >= 90 * 60 then 25 else 0 end;
$$;

-- Start a session. Any lingering open session is abandoned first (pays 0).
create or replace function public.start_session(
  p_planned_seconds integer,
  p_task_label text default ''
)
returns public.sessions
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  s public.sessions;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  if p_planned_seconds is null
     or p_planned_seconds < 60
     or p_planned_seconds > 14400 then
    raise exception 'planned_seconds_out_of_range';
  end if;

  update public.sessions
     set ended_at = now(), completed = false
   where user_id = uid and ended_at is null;

  insert into public.sessions (user_id, planned_seconds, task_label)
  values (uid, p_planned_seconds, left(trim(coalesce(p_task_label, '')), 80))
  returning * into s;

  return s;
end;
$$;

-- Complete a session. Idempotent: a settled session is returned as-is and
-- never pays twice (the FOR UPDATE lock serializes concurrent calls).
-- Timing rules (server clock only):
--   * earliest: planned end minus 5s (clock-skew grace)
--   * latest:   planned end plus 15 min (tab slept / network died); after
--     that the session is settled as abandoned and pays 0.
create or replace function public.complete_session(p_session_id uuid)
returns public.sessions
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  s public.sessions;
  payout integer;
  today date := (now() at time zone 'utc')::date;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;

  select * into s
    from public.sessions
   where id = p_session_id and user_id = uid
   for update;

  if not found then
    raise exception 'session_not_found';
  end if;

  if s.ended_at is not null then
    return s;
  end if;

  if now() < s.started_at + make_interval(secs => s.planned_seconds) - interval '5 seconds' then
    raise exception 'too_early';
  end if;

  if now() > s.started_at + make_interval(secs => s.planned_seconds) + interval '15 minutes' then
    update public.sessions
       set ended_at = now(), completed = false
     where id = s.id
     returning * into s;
    return s;
  end if;

  payout := public.coins_for(s.planned_seconds);

  update public.sessions
     set ended_at = now(), completed = true, coins_awarded = payout
   where id = s.id
   returning * into s;

  update public.profiles
     set coins = coins + payout,
         total_focus_seconds = total_focus_seconds + s.planned_seconds,
         streak_days = case
           when last_session_date = today then streak_days
           when last_session_date = today - 1 then streak_days + 1
           else 1
         end,
         last_session_date = today
   where id = uid;

  return s;
end;
$$;

-- Give up early. Pays nothing. Idempotent like complete_session.
create or replace function public.abandon_session(p_session_id uuid)
returns public.sessions
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  s public.sessions;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;

  select * into s
    from public.sessions
   where id = p_session_id and user_id = uid
   for update;

  if not found then
    raise exception 'session_not_found';
  end if;

  if s.ended_at is not null then
    return s;
  end if;

  update public.sessions
     set ended_at = now(), completed = false
   where id = s.id
   returning * into s;

  return s;
end;
$$;

-- Refresh recovery: the client asks "what's live?" and reconciles its clock
-- from server_now. Open sessions past the late-grace window are settled as
-- abandoned here so they can't linger forever.
create or replace function public.get_active_session()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  s public.sessions;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;

  update public.sessions
     set ended_at = now(), completed = false
   where user_id = uid
     and ended_at is null
     and now() > started_at + make_interval(secs => planned_seconds) + interval '15 minutes';

  select * into s
    from public.sessions
   where user_id = uid and ended_at is null
   limit 1;

  return jsonb_build_object(
    'server_now', now(),
    'session', case when s.id is null then null else to_jsonb(s) end
  );
end;
$$;

revoke execute on function public.start_session(integer, text) from public, anon;
revoke execute on function public.complete_session(uuid) from public, anon;
revoke execute on function public.abandon_session(uuid) from public, anon;
revoke execute on function public.get_active_session() from public, anon;

grant execute on function public.start_session(integer, text) to authenticated;
grant execute on function public.complete_session(uuid) to authenticated;
grant execute on function public.abandon_session(uuid) to authenticated;
grant execute on function public.get_active_session() to authenticated;
