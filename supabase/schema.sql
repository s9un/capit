-- CAPIT GAME SCHEMA (Schema terisolasi: `capit`)
-- Prasyarat:
-- 1. Jalankan `sgun-core/supabase/schema_core.sql` terlebih dahulu (untuk `public.profiles`).
-- 2. Di Supabase Dashboard -> Project Settings -> API -> Exposed schemas, tambahkan `capit`.

create schema if not exists capit;

-- 1. Dompet & Progres Pity Khusus CAPIT (CCoin Free/Paid hanya untuk CAPIT)
create table if not exists capit.wallets (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  free_tokens integer not null default 3,
  paid_tokens integer not null default 0,
  pity_counter integer not null default 0,
  pity_bonus_active boolean not null default false,
  last_daily_claim_date date,
  updated_at timestamptz not null default now()
);

-- 2. Tabel Series Hadiah CAPIT
create table if not exists capit.series (
  id text primary key,
  name text not null,
  description text,
  is_active boolean not null default true,
  sort_order integer not null default 1,
  created_at timestamptz not null default now()
);

insert into capit.series (id, name, description, is_active, sort_order)
values
  ('first-edition', 'First Edition', 'Seri perdana 90+ Collectibles ME & huruf CAPIT!', true, 1),
  ('neon-cyber', 'Neon Cyber (Coming Soon)', 'Seri bulan depan — segera hadir!', false, 2)
on conflict (id) do nothing;

-- 3. Tabel Koleksi User CAPIT (termasuk penanda asal: hasil capit vs trade)
create table if not exists capit.user_collectibles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  series_id text not null references capit.series (id) on delete cascade,
  collectible_id text not null,
  tier text not null,
  quantity integer not null default 1,
  capit_quantity integer not null default 0,
  trade_quantity integer not null default 0,
  traded_from_usernames text[] not null default '{}',
  first_obtained_at timestamptz not null default now(),
  last_obtained_at timestamptz not null default now(),
  unique (user_id, series_id, collectible_id)
);

create index if not exists idx_capit_collectibles_user_series
  on capit.user_collectibles (user_id, series_id);

-- 4. Tabel Konfigurasi Game & Drop Rate CAPIT
create table if not exists capit.game_config (
  id text primary key default 'default',
  catch_chance_normal numeric not null default 30,
  catch_chance_pity numeric not null default 90,
  pity_threshold integer not null default 10,
  tier_c_chance numeric not null default 58.9,
  tier_b_chance numeric not null default 25,
  tier_a_chance numeric not null default 15,
  tier_ss_chance numeric not null default 1,
  tier_ssr_chance numeric not null default 0.1,
  daily_free_tokens integer not null default 3,
  capit_redeem_tokens integer not null default 5,
  token_price_idr integer not null default 250,
  updated_at timestamptz not null default now()
);

insert into capit.game_config (id, catch_chance_normal, token_price_idr)
values ('default', 30, 250)
on conflict (id) do update set
  catch_chance_normal = excluded.catch_chance_normal,
  token_price_idr = excluded.token_price_idr;

-- 5. Grant & Row Level Security (RLS) pada schema `capit`
grant usage on schema capit to anon, authenticated, service_role;
grant select on capit.game_config, capit.series to anon, authenticated;
grant select, insert, update on capit.wallets, capit.user_collectibles to authenticated;
grant all on all tables in schema capit to service_role;

alter table capit.wallets enable row level security;
alter table capit.series enable row level security;
alter table capit.user_collectibles enable row level security;
alter table capit.game_config enable row level security;

drop policy if exists "CAPIT config readable by everyone" on capit.game_config;
create policy "CAPIT config readable by everyone"
  on capit.game_config for select
  using (true);

drop policy if exists "CAPIT series readable by everyone" on capit.series;
create policy "CAPIT series readable by everyone"
  on capit.series for select
  using (true);

drop policy if exists "Users can view own CAPIT wallet" on capit.wallets;
create policy "Users can view own CAPIT wallet"
  on capit.wallets for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own CAPIT wallet" on capit.wallets;
create policy "Users can insert own CAPIT wallet"
  on capit.wallets for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own CAPIT wallet" on capit.wallets;
create policy "Users can update own CAPIT wallet"
  on capit.wallets for update
  using (auth.uid() = user_id);

drop policy if exists "Users can view own CAPIT collectibles" on capit.user_collectibles;
create policy "Users can view own CAPIT collectibles"
  on capit.user_collectibles for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own CAPIT collectibles" on capit.user_collectibles;
create policy "Users can insert own CAPIT collectibles"
  on capit.user_collectibles for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own CAPIT collectibles" on capit.user_collectibles;
create policy "Users can update own CAPIT collectibles"
  on capit.user_collectibles for update
  using (auth.uid() = user_id);

-- 6. RPC: Klaim +3 CCoin Free Harian CAPIT (Reset 00:00 AM GMT+7, akumulasi saat login di hari itu)
create or replace function capit.claim_daily_tokens()
returns jsonb
language plpgsql
security definer set search_path = capit, public
as $$
declare
  uid uuid := auth.uid();
  today_wib date := (now() at time zone 'Asia/Jakarta')::date;
  w record;
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  select * into w from capit.wallets where user_id = uid for update;

  if not found then
    insert into capit.wallets (user_id, free_tokens, paid_tokens, last_daily_claim_date)
    values (uid, 3, 0, today_wib)
    returning * into w;

    return jsonb_build_object(
      'claimed', true,
      'free_tokens', w.free_tokens,
      'paid_tokens', w.paid_tokens,
      'last_daily_claim_date', w.last_daily_claim_date
    );
  end if;

  if w.last_daily_claim_date is null or w.last_daily_claim_date < today_wib then
    update capit.wallets
    set
      free_tokens = free_tokens + 3,
      last_daily_claim_date = today_wib,
      updated_at = now()
    where user_id = uid
    returning * into w;

    return jsonb_build_object(
      'claimed', true,
      'free_tokens', w.free_tokens,
      'paid_tokens', w.paid_tokens,
      'last_daily_claim_date', w.last_daily_claim_date
    );
  end if;

  return jsonb_build_object(
    'claimed', false,
    'free_tokens', w.free_tokens,
    'paid_tokens', w.paid_tokens,
    'last_daily_claim_date', w.last_daily_claim_date
  );
end;
$$;

-- 7. RPC: Tukar Koleksi Lengkap C-A-P-I-T menjadi +5 CCoin Free
create or replace function capit.redeem_capit(target_series text default 'first-edition')
returns integer
language plpgsql
security definer set search_path = capit, public
as $$
declare
  uid uuid := auth.uid();
  letters text[] := array['letter-C', 'letter-A', 'letter-P', 'letter-I', 'letter-T'];
  ltr text;
  qty integer;
  new_free integer;
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  foreach ltr in array letters loop
    select quantity into qty
    from capit.user_collectibles
    where user_id = uid and series_id = target_series and collectible_id = ltr
    for update;

    if qty is null or qty < 1 then
      raise exception 'Huruf CAPIT belum lengkap!';
    end if;
  end loop;

  foreach ltr in array letters loop
    update capit.user_collectibles
    set
      quantity = quantity - 1,
      capit_quantity = greatest(0, capit_quantity - 1),
      last_obtained_at = now()
    where user_id = uid and series_id = target_series and collectible_id = ltr;
  end loop;

  update capit.wallets
  set free_tokens = free_tokens + 5, updated_at = now()
  where user_id = uid
  returning free_tokens into new_free;

  return new_free;
end;
$$;

-- 8. RPC: Leaderboard CAPIT (Collectibles ME unik terbuka + tie-breaker tier & waktu)
create or replace function capit.get_leaderboard(target_series text default 'first-edition')
returns table (
  username text,
  unlocked_count bigint,
  ssr_count bigint,
  ss_count bigint,
  a_count bigint,
  b_count bigint,
  last_unlock_at timestamptz
)
language sql
security definer set search_path = capit, public
as $$
  select
    p.username,
    count(uc.collectible_id) as unlocked_count,
    count(*) filter (where uc.tier = 'SSR') as ssr_count,
    count(*) filter (where uc.tier = 'SS') as ss_count,
    count(*) filter (where uc.tier = 'A') as a_count,
    count(*) filter (where uc.tier = 'B') as b_count,
    max(uc.first_obtained_at) as last_unlock_at
  from public.profiles p
  join capit.user_collectibles uc
    on uc.user_id = p.id
   and uc.series_id = target_series
   and uc.quantity > 0
   and uc.collectible_id not like 'letter-%'
  where p.username is not null
  group by p.id, p.username
  order by
    unlocked_count desc,
    ssr_count desc,
    ss_count desc,
    a_count desc,
    b_count desc,
    last_unlock_at asc
  limit 50;
$$;

grant execute on function capit.claim_daily_tokens() to authenticated;
grant execute on function capit.redeem_capit(text) to authenticated;
grant execute on function capit.get_leaderboard(text) to anon, authenticated;
