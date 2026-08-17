-- DEV-ONLY seed -----------------------------------------------------------
-- Fills a local/dev Supabase instance with demo players and a believable
-- session history so the dashboard, stats, and friends pages have life.
-- NEVER run against production: it inserts directly into auth.users.
-- Usage (local stack):  supabase db reset   (runs migrations + this file)
-- or paste into the SQL editor of a throwaway project.

-- Three demo players. Password for all: "deepwell-demo" (bcrypt below).
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data)
values
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'maple@example.com',  crypt('deepwell-demo', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Maple"}'),
  ('00000000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'juniper@example.com', crypt('deepwell-demo', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Juniper"}'),
  ('00000000-0000-4000-8000-000000000003', '00000000-0000-4000-0000-000000000000', 'authenticated', 'authenticated', 'rowan@example.com',   crypt('deepwell-demo', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Rowan"}')
on conflict (id) do nothing;
-- (profiles are created by the on_auth_user_created trigger)

-- A week of finished sessions for Maple.
insert into public.sessions (user_id, started_at, planned_seconds, ended_at, completed, coins_awarded, task_label)
select
  '00000000-0000-4000-8000-000000000001',
  now() - (d || ' days')::interval - interval '3 hours',
  s.planned,
  now() - (d || ' days')::interval - interval '3 hours' + make_interval(secs => s.planned),
  true,
  public.coins_for(s.planned),
  s.label
from generate_series(0, 6) as d
cross join lateral (
  select (array[1500, 3000, 5400])[1 + (d % 3)] as planned,
         (array['reading', 'writing chapter 3', 'problem set'])[1 + (d % 3)] as label
) s;

-- Reconcile Maple's profile with that history.
update public.profiles p
   set coins = t.coins,
       total_focus_seconds = t.secs,
       streak_days = 7,
       last_session_date = (now() at time zone 'utc')::date
  from (
    select sum(coins_awarded) as coins, sum(planned_seconds) as secs
      from public.sessions
     where user_id = '00000000-0000-4000-8000-000000000001'
  ) t
 where p.id = '00000000-0000-4000-8000-000000000001';

-- Friendships: Maple ↔ Juniper accepted, Rowan → Maple pending.
insert into public.friendships (user_id, friend_id, status) values
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002', 'accepted'),
  ('00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001', 'pending')
on conflict do nothing;

-- Give Maple a hat to wear.
insert into public.unlocks (user_id, cosmetic_id) values
  ('00000000-0000-4000-8000-000000000001', 'hat_beanie_moss')
on conflict do nothing;
update public.profiles
   set avatar_config = '{"hat": "hat_beanie_moss"}'::jsonb
 where id = '00000000-0000-4000-8000-000000000001';
