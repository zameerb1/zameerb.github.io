-- M6: friendships + private rooms ---------------------------------------------
-- Friendships are a single row per pair: (user_id → friend_id, status).
-- A pending row means user_id asked friend_id; accepted means they're
-- friends (direction no longer matters). All mutations go through RPCs so
-- edge cases (reverse requests, duplicates) live in one place.

create table public.friendships (
  user_id uuid not null references public.profiles (id) on delete cascade,
  friend_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);

create index friendships_friend_idx on public.friendships (friend_id);

alter table public.friendships enable row level security;

create policy "friendships_select_involved"
  on public.friendships for select
  to authenticated
  using ((select auth.uid()) in (user_id, friend_id));

revoke insert, update, delete on table public.friendships from authenticated, anon;

-- Ask someone by handle. If they already asked you, that's an accept.
create or replace function public.request_friend(p_handle text)
returns text -- 'requested' | 'accepted'
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  target uuid;
begin
  if uid is null then raise exception 'not_authenticated'; end if;

  select id into target from public.profiles where handle = lower(trim(p_handle));
  if not found then raise exception 'no_such_handle'; end if;
  if target = uid then raise exception 'thats_you'; end if;

  if exists (
    select 1 from public.friendships
     where ((user_id = uid and friend_id = target)
         or (user_id = target and friend_id = uid))
       and status = 'accepted'
  ) then
    raise exception 'already_friends';
  end if;

  -- They already asked us: accept their request.
  if exists (
    select 1 from public.friendships
     where user_id = target and friend_id = uid and status = 'pending'
  ) then
    update public.friendships
       set status = 'accepted'
     where user_id = target and friend_id = uid;
    return 'accepted';
  end if;

  insert into public.friendships (user_id, friend_id)
  values (uid, target)
  on conflict (user_id, friend_id) do nothing;
  return 'requested';
end;
$$;

create or replace function public.respond_friend(p_user_id uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if p_accept then
    update public.friendships
       set status = 'accepted'
     where user_id = p_user_id and friend_id = uid and status = 'pending';
  else
    delete from public.friendships
     where user_id = p_user_id and friend_id = uid and status = 'pending';
  end if;
end;
$$;

create or replace function public.remove_friend(p_other uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  delete from public.friendships
   where (user_id = uid and friend_id = p_other)
      or (user_id = p_other and friend_id = uid);
end;
$$;

-- Everything the friends page needs in one call: accepted friends (with a
-- live "focusing now" flag from open sessions), plus both request queues.
create or replace function public.friends_overview()
returns jsonb
language sql
security definer
set search_path = ''
stable
as $$
  select jsonb_build_object(
    'friends', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id,
        'handle', p.handle,
        'display_name', p.display_name,
        'streak_days', p.streak_days,
        'focusing', exists (
          select 1 from public.sessions s
           where s.user_id = p.id and s.ended_at is null
        )
      ) order by p.handle)
      from public.friendships f
      join public.profiles p
        on p.id = case when f.user_id = auth.uid() then f.friend_id else f.user_id end
      where auth.uid() in (f.user_id, f.friend_id)
        and f.status = 'accepted'
    ), '[]'::jsonb),
    'incoming', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id, 'handle', p.handle, 'display_name', p.display_name
      ) order by f.created_at desc)
      from public.friendships f
      join public.profiles p on p.id = f.user_id
      where f.friend_id = auth.uid() and f.status = 'pending'
    ), '[]'::jsonb),
    'outgoing', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id, 'handle', p.handle, 'display_name', p.display_name
      ) order by f.created_at desc)
      from public.friendships f
      join public.profiles p on p.id = f.friend_id
      where f.user_id = auth.uid() and f.status = 'pending'
    ), '[]'::jsonb)
  );
$$;

revoke execute on function public.request_friend(text) from public, anon;
revoke execute on function public.respond_friend(uuid, boolean) from public, anon;
revoke execute on function public.remove_friend(uuid) from public, anon;
revoke execute on function public.friends_overview() from public, anon;
grant execute on function public.request_friend(text) to authenticated;
grant execute on function public.respond_friend(uuid, boolean) to authenticated;
grant execute on function public.remove_friend(uuid) to authenticated;
grant execute on function public.friends_overview() to authenticated;

-- Rooms: the public café is implicit; this table backs PRIVATE rooms whose
-- unguessable id doubles as the invite secret. No table-level select for
-- privates — you either know the id (get_room) or you don't.

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('cafe', 'library')),
  visibility text not null default 'private' check (visibility in ('public', 'private')),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  capacity integer not null default 10 check (capacity between 2 and 10),
  created_at timestamptz not null default now()
);

alter table public.rooms enable row level security;

create policy "rooms_select_own"
  on public.rooms for select
  to authenticated
  using ((select auth.uid()) = owner_id);

revoke insert, update, delete on table public.rooms from authenticated, anon;

create or replace function public.create_private_room(p_kind text)
returns public.rooms
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  r public.rooms;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if p_kind not in ('cafe', 'library') then raise exception 'bad_kind'; end if;

  -- Keep it tidy: one private room per owner per kind; reuse if it exists.
  select * into r from public.rooms
   where owner_id = uid and kind = p_kind and visibility = 'private'
   limit 1;
  if found then return r; end if;

  insert into public.rooms (kind, owner_id)
  values (p_kind, uid)
  returning * into r;
  return r;
end;
$$;

-- Fetch a room by id — knowing a private room's id IS the invite.
create or replace function public.get_room(p_room_id uuid)
returns public.rooms
language sql
security definer
set search_path = ''
stable
as $$
  select * from public.rooms where id = p_room_id;
$$;

revoke execute on function public.create_private_room(text) from public, anon;
revoke execute on function public.get_room(uuid) from public, anon;
grant execute on function public.create_private_room(text) to authenticated;
grant execute on function public.get_room(uuid) to authenticated;

-- Sessions now reference rooms (added here rather than M3, when rooms
-- didn't exist yet).
alter table public.sessions
  add constraint sessions_room_fk
  foreign key (room_id) references public.rooms (id) on delete set null;
