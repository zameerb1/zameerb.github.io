-- M7: friend-request rate limits ---------------------------------------------
-- Same request_friend contract, now with abuse guards: at most 20 open
-- outgoing requests, at most 10 requests started in the last hour.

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

  if exists (
    select 1 from public.friendships
     where user_id = target and friend_id = uid and status = 'pending'
  ) then
    update public.friendships
       set status = 'accepted'
     where user_id = target and friend_id = uid;
    return 'accepted';
  end if;

  if (select count(*) from public.friendships
       where user_id = uid and status = 'pending') >= 20 then
    raise exception 'too_many_pending';
  end if;
  if (select count(*) from public.friendships
       where user_id = uid and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'slow_down';
  end if;

  insert into public.friendships (user_id, friend_id)
  values (uid, target)
  on conflict (user_id, friend_id) do nothing;
  return 'requested';
end;
$$;
