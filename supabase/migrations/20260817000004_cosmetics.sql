-- M5: cosmetics + unlocks + server-validated purchases ------------------------
-- Coins leave a profile in exactly one way: purchase_cosmetic(), which is
-- security definer and locks the profile row. A trigger keeps avatar_config
-- honest — you can only equip what you own.

create table public.cosmetics (
  id text primary key check (id ~ '^[a-z0-9_]{3,40}$'),
  slot text not null check (slot in ('hat', 'hair', 'top', 'desk')),
  name text not null,
  price_coins integer not null check (price_coins between 0 and 100000),
  rarity text not null default 'common' check (rarity in ('common', 'nice', 'rare')),
  mesh_key text not null,
  sort integer not null default 0
);

alter table public.cosmetics enable row level security;

create policy "cosmetics_select_all"
  on public.cosmetics for select
  to authenticated
  using (true);

revoke insert, update, delete on table public.cosmetics from authenticated, anon;

create table public.unlocks (
  user_id uuid not null references public.profiles (id) on delete cascade,
  cosmetic_id text not null references public.cosmetics (id) on delete cascade,
  acquired_at timestamptz not null default now(),
  primary key (user_id, cosmetic_id)
);

alter table public.unlocks enable row level security;

create policy "unlocks_select_own"
  on public.unlocks for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Writes only through purchase_cosmetic().
revoke insert, update, delete on table public.unlocks from authenticated, anon;

-- The catalog. Prices 40–400 as agreed with the product owner.
insert into public.cosmetics (id, slot, name, price_coins, rarity, mesh_key, sort) values
  ('hat_beanie_moss', 'hat',  'Moss beanie',      60, 'common', 'beanie',    10),
  ('hat_cap_honey',   'hat',  'Honey cap',        80, 'common', 'cap',       20),
  ('hat_beret_clay',  'hat',  'Clay beret',      120, 'nice',   'beret',     30),
  ('hat_crown',       'hat',  'A tiny crown',    400, 'rare',   'crown',     40),
  ('hair_bun',        'hair', 'Top bun',          50, 'common', 'bun',       10),
  ('hair_long',       'hair', 'Long hair',        50, 'common', 'long',      20),
  ('hair_curls',      'hair', 'Curls',            90, 'nice',   'curls',     30),
  ('top_honey',       'top',  'Honey sweater',    40, 'common', 'top',       10),
  ('top_plum',        'top',  'Plum sweater',     40, 'common', 'top',       20),
  ('top_sky',         'top',  'Sky sweater',      40, 'common', 'top',       30),
  ('desk_mug_moss',   'desk', 'Moss mug',         40, 'common', 'mug',       10),
  ('desk_succulent',  'desk', 'Desk succulent',   70, 'nice',   'succulent', 20),
  ('desk_mug_gold',   'desk', 'Golden mug',      150, 'rare',   'mug_gold',  30);

-- Equip guard: every non-null slot in avatar_config must name an owned
-- cosmetic of that slot. Runs as the updating user; RLS on unlocks means
-- they can only see (and thus equip) their own unlocks.
create or replace function public.validate_avatar_config()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  slot_key text;
  slug text;
begin
  if new.avatar_config = old.avatar_config then
    return new;
  end if;
  if jsonb_typeof(new.avatar_config) <> 'object' then
    raise exception 'bad_avatar_config';
  end if;
  for slot_key, slug in
    select key, value #>> '{}' from jsonb_each(new.avatar_config)
  loop
    if slot_key not in ('hat', 'hair', 'top', 'desk') then
      raise exception 'bad_avatar_slot';
    end if;
    if slug is null then
      continue;
    end if;
    if not exists (
      select 1
        from public.cosmetics c
        join public.unlocks u
          on u.cosmetic_id = c.id and u.user_id = new.id
       where c.id = slug and c.slot = slot_key
    ) then
      raise exception 'cosmetic_not_owned';
    end if;
  end loop;
  return new;
end;
$$;

create trigger profiles_validate_avatar_config
  before update of avatar_config on public.profiles
  for each row execute function public.validate_avatar_config();

-- Buy a cosmetic. Locks the profile row; buying something you own is a
-- friendly no-op rather than an error (idempotent under double-click).
create or replace function public.purchase_cosmetic(p_cosmetic_id text)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  c public.cosmetics;
  p public.profiles;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;

  select * into c from public.cosmetics where id = p_cosmetic_id;
  if not found then
    raise exception 'cosmetic_not_found';
  end if;

  select * into p from public.profiles where id = uid for update;

  if exists (
    select 1 from public.unlocks
     where user_id = uid and cosmetic_id = c.id
  ) then
    return p;
  end if;

  if p.coins < c.price_coins then
    raise exception 'not_enough_coins';
  end if;

  insert into public.unlocks (user_id, cosmetic_id) values (uid, c.id);

  update public.profiles
     set coins = coins - c.price_coins
   where id = uid
   returning * into p;

  return p;
end;
$$;

revoke execute on function public.purchase_cosmetic(text) from public, anon;
grant execute on function public.purchase_cosmetic(text) to authenticated;
