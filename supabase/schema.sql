-- CAPIT GAME SCHEMA (Schema terisolasi: `capit`)
-- Prasyarat:
-- 1. Jalankan `sgun-core/supabase/schema_core.sql` terlebih dahulu (untuk `public.profiles`).
-- 2. Di Supabase Dashboard -> Project Settings -> API -> Exposed schemas, tambahkan `capit`.

create schema if not exists capit;

-- 1. Dompet & Progres Pity Khusus CAPIT (CCoin Free/Paid hanya untuk CAPIT)
create table if not exists capit.wallets (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  free_tokens integer not null default 9,
  paid_tokens integer not null default 0,
  pity_counter integer not null default 0,
  pity_bonus_active boolean not null default false,
  ss_pity_counter integer not null default 0,
  ssr_pity_counter integer not null default 0,
  pending_plays integer not null default 0,
  pending_catch boolean not null default false,
  pending_used_pity boolean not null default false,
  last_daily_claim_date date,
  streak_days integer not null default 0,
  last_play_date_wib date,
  daily_mission_date_wib date,
  daily_plays integer not null default 0,
  daily_skill_hits integer not null default 0,
  daily_shares integer not null default 0,
  daily_claimed_plays boolean not null default false,
  daily_claimed_skill boolean not null default false,
  daily_claimed_share boolean not null default false,
  daily_golden_claimed_date date,
  weekly_start_date_wib date,
  weekly_catches integer not null default 0,
  weekly_reward_claimed boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Migrasi aman untuk database live yang sudah ada
alter table capit.wallets add column if not exists streak_days integer not null default 0;
alter table capit.wallets add column if not exists last_play_date_wib date;
alter table capit.wallets add column if not exists daily_mission_date_wib date;
alter table capit.wallets add column if not exists daily_plays integer not null default 0;
alter table capit.wallets add column if not exists daily_skill_hits integer not null default 0;
alter table capit.wallets add column if not exists daily_shares integer not null default 0;
alter table capit.wallets add column if not exists daily_claimed_plays boolean not null default false;
alter table capit.wallets add column if not exists daily_claimed_skill boolean not null default false;
alter table capit.wallets add column if not exists daily_claimed_share boolean not null default false;
alter table capit.wallets add column if not exists daily_golden_claimed_date date;
alter table capit.wallets add column if not exists pending_golden boolean not null default false;
alter table capit.wallets add column if not exists pending_series_id text;
alter table capit.wallets add column if not exists weekly_start_date_wib date;
alter table capit.wallets add column if not exists weekly_catches integer not null default 0;
alter table capit.wallets add column if not exists weekly_reward_claimed boolean not null default false;

alter table capit.wallets drop constraint if exists wallets_free_tokens_nonneg;
alter table capit.wallets add constraint wallets_free_tokens_nonneg check (free_tokens >= 0);
alter table capit.wallets drop constraint if exists wallets_paid_tokens_nonneg;
alter table capit.wallets add constraint wallets_paid_tokens_nonneg check (paid_tokens >= 0);
alter table capit.wallets drop constraint if exists wallets_pity_counter_nonneg;
alter table capit.wallets add constraint wallets_pity_counter_nonneg check (pity_counter >= 0);
alter table capit.wallets drop constraint if exists wallets_pending_plays_nonneg;
alter table capit.wallets add constraint wallets_pending_plays_nonneg check (pending_plays >= 0);

-- 2. Tabel Series Hadiah CAPIT (Single Source of Truth untuk jumlah Medallion tiap seri & jadwal event)
create table if not exists capit.series (
  id text primary key,
  code text not null default 'ARC',
  name text not null,
  description text,
  is_active boolean not null default true,
  is_limited boolean not null default false,
  ssr_count integer not null default 5,
  ss_count integer not null default 10,
  a_count integer not null default 25,
  b_count integer not null default 50,
  starts_at timestamptz,
  ends_at timestamptz,
  sort_order integer not null default 1,
  created_at timestamptz not null default now()
);

-- Migrasi aman untuk database live yang sudah ada
alter table capit.series add column if not exists code text not null default 'ARC';
alter table capit.series add column if not exists is_limited boolean not null default false;
alter table capit.series add column if not exists ssr_count integer not null default 5;
alter table capit.series add column if not exists ss_count integer not null default 10;
alter table capit.series add column if not exists a_count integer not null default 25;
alter table capit.series add column if not exists b_count integer not null default 50;
alter table capit.series add column if not exists starts_at timestamptz;
alter table capit.series add column if not exists ends_at timestamptz;

insert into capit.series (
  id, code, name, description, is_active, is_limited,
  ssr_count, ss_count, a_count, b_count, starts_at, ends_at, sort_order
)
values
  ('global', 'CPT', 'CAPIT Universal', 'Medallion huruf CAPIT lintas semua seri.', false, false, 0, 0, 0, 0, null, null, 0),
  ('archean-genesis', 'ARC', 'Archean Genesis', 'Seri perdana bertema Arkean: 90 Medallion purba & huruf CAPIT!', true, false, 5, 10, 25, 50, null, null, 1),
  ('christmas-2026', 'X26', 'Christmas 2026', 'Event Natal terbatas: 26 Medallion edisi khusus (1 SSR, 3 SS, 8 A, 14 B)!', true, true, 1, 3, 8, 14, '2026-12-20T00:00:00+07:00', '2027-01-10T23:59:59+07:00', 2),
  ('neon-cyber', 'NCY', 'Neon Cyber', 'Seri futuristik siber — segera hadir!', false, false, 5, 10, 25, 50, null, null, 3)
on conflict (id) do update set
  code = excluded.code,
  is_limited = excluded.is_limited,
  ssr_count = excluded.ssr_count,
  ss_count = excluded.ss_count,
  a_count = excluded.a_count,
  b_count = excluded.b_count,
  starts_at = excluded.starts_at,
  ends_at = excluded.ends_at,
  sort_order = excluded.sort_order;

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

alter table capit.user_collectibles drop constraint if exists user_collectibles_qty_nonneg;
alter table capit.user_collectibles add constraint user_collectibles_qty_nonneg check (quantity >= 0);
alter table capit.user_collectibles drop constraint if exists user_collectibles_capit_qty_nonneg;
alter table capit.user_collectibles add constraint user_collectibles_capit_qty_nonneg check (capit_quantity >= 0);
alter table capit.user_collectibles drop constraint if exists user_collectibles_trade_qty_nonneg;
alter table capit.user_collectibles add constraint user_collectibles_trade_qty_nonneg check (trade_quantity >= 0);

-- Pastikan seluruh kolom tersedia pada instalasi lama
alter table capit.wallets add column if not exists free_tokens integer not null default 9;
alter table capit.wallets add column if not exists paid_tokens integer not null default 0;
alter table capit.wallets add column if not exists pity_counter integer not null default 0;
alter table capit.wallets add column if not exists pity_bonus_active boolean not null default false;
alter table capit.wallets add column if not exists ss_pity_counter integer not null default 0;
alter table capit.wallets add column if not exists ssr_pity_counter integer not null default 0;
alter table capit.wallets add column if not exists pending_plays integer not null default 0;
alter table capit.wallets add column if not exists pending_catch boolean not null default false;
alter table capit.wallets add column if not exists pending_used_pity boolean not null default false;
alter table capit.wallets add column if not exists last_daily_claim_date date;
alter table capit.wallets add column if not exists updated_at timestamptz not null default now();

alter table capit.user_collectibles add column if not exists capit_quantity integer not null default 0;
alter table capit.user_collectibles add column if not exists trade_quantity integer not null default 0;
alter table capit.user_collectibles add column if not exists traded_from_usernames text[] not null default '{}';
alter table capit.user_collectibles add column if not exists first_obtained_at timestamptz not null default now();
alter table capit.user_collectibles add column if not exists last_obtained_at timestamptz not null default now();

-- 4. Tabel Konfigurasi Game & Drop Rate CAPIT
create table if not exists capit.game_config (
  id text primary key default 'default',
  catch_chance_normal numeric not null default 30,
  catch_chance_pity numeric not null default 90,
  pity_threshold integer not null default 10,
  ss_pity_threshold integer not null default 25,
  ssr_pity_threshold integer not null default 125,
  tier_c_chance numeric not null default 35,
  tier_b_chance numeric not null default 40,
  tier_a_chance numeric not null default 20,
  tier_ss_chance numeric not null default 4.2,
  tier_ssr_chance numeric not null default 0.8,
  daily_free_tokens integer not null default 9,
  capit_redeem_tokens integer not null default 5,
  token_price_idr integer not null default 250,
  updated_at timestamptz not null default now()
);

-- Pastikan kolom baru tersedia pada instalasi lama `capit.game_config` sebelum insert/update
alter table capit.game_config add column if not exists ss_pity_threshold integer not null default 25;
alter table capit.game_config add column if not exists ssr_pity_threshold integer not null default 125;
alter table capit.game_config add column if not exists daily_free_tokens integer not null default 9;
alter table capit.game_config add column if not exists capit_redeem_tokens integer not null default 5;
alter table capit.game_config add column if not exists token_price_idr integer not null default 250;
alter table capit.game_config add column if not exists updated_at timestamptz not null default now();

insert into capit.game_config (
  id, catch_chance_normal, daily_free_tokens, token_price_idr,
  ss_pity_threshold, ssr_pity_threshold,
  tier_c_chance, tier_b_chance, tier_a_chance, tier_ss_chance, tier_ssr_chance
)
values ('default', 30, 9, 250, 25, 125, 35, 40, 20, 4.2, 0.8)
on conflict (id) do update set
  catch_chance_normal = excluded.catch_chance_normal,
  daily_free_tokens = excluded.daily_free_tokens,
  token_price_idr = excluded.token_price_idr,
  ss_pity_threshold = excluded.ss_pity_threshold,
  ssr_pity_threshold = excluded.ssr_pity_threshold,
  tier_c_chance = excluded.tier_c_chance,
  tier_b_chance = excluded.tier_b_chance,
  tier_a_chance = excluded.tier_a_chance,
  tier_ss_chance = excluded.tier_ss_chance,
  tier_ssr_chance = excluded.tier_ssr_chance,
  updated_at = now();

-- Migrasi otomatis data lama dari schema `public` ke schema `capit` (aman saat dry run baru
-- maupun jika tabel `public.*` lama memiliki kolom yang belum lengkap).
do $$
begin
  perform set_config('capit.trusted_rpc', '1', true);
  if to_regclass('public.series') is not null then
    execute $q$
      insert into capit.series (id, name, description, is_active, sort_order, created_at)
      select
        s.id,
        s.name,
        to_jsonb(s) ->> 'description',
        coalesce((to_jsonb(s) ->> 'is_active')::boolean, true),
        coalesce((to_jsonb(s) ->> 'sort_order')::integer, 1),
        coalesce((to_jsonb(s) ->> 'created_at')::timestamptz, now())
      from public.series s
      on conflict (id) do nothing
    $q$;
  end if;

  if to_regclass('public.wallets') is not null then
    execute $q$
      insert into capit.wallets (
        user_id, free_tokens, paid_tokens, pity_counter, pity_bonus_active, last_daily_claim_date, updated_at
      )
      select
        w.user_id,
        coalesce((to_jsonb(w) ->> 'free_tokens')::integer, 3),
        coalesce((to_jsonb(w) ->> 'paid_tokens')::integer, 0),
        coalesce((to_jsonb(w) ->> 'pity_counter')::integer, 0),
        coalesce((to_jsonb(w) ->> 'pity_bonus_active')::boolean, false),
        (to_jsonb(w) ->> 'last_daily_claim_date')::date,
        coalesce((to_jsonb(w) ->> 'updated_at')::timestamptz, now())
      from public.wallets w
      join public.profiles p on p.id = w.user_id
      on conflict (user_id) do nothing
    $q$;
  end if;

  if to_regclass('public.user_collectibles') is not null then
    execute $q$
      insert into capit.user_collectibles (
        user_id, series_id, collectible_id, tier, quantity,
        capit_quantity, trade_quantity, traded_from_usernames,
        first_obtained_at, last_obtained_at
      )
      select
        uc.user_id,
        uc.series_id,
        uc.collectible_id,
        uc.tier,
        coalesce((to_jsonb(uc) ->> 'quantity')::integer, 1),
        coalesce((to_jsonb(uc) ->> 'capit_quantity')::integer, (to_jsonb(uc) ->> 'quantity')::integer, 1),
        coalesce((to_jsonb(uc) ->> 'trade_quantity')::integer, 0),
        case
          when jsonb_typeof(to_jsonb(uc) -> 'traded_from_usernames') = 'array' then
            coalesce(
              (select array_agg(elem) from jsonb_array_elements_text(to_jsonb(uc) -> 'traded_from_usernames') as elem),
              '{}'::text[]
            )
          else '{}'::text[]
        end,
        coalesce((to_jsonb(uc) ->> 'first_obtained_at')::timestamptz, now()),
        coalesce((to_jsonb(uc) ->> 'last_obtained_at')::timestamptz, now())
      from public.user_collectibles uc
      join public.profiles p on p.id = uc.user_id
      on conflict (user_id, series_id, collectible_id) do nothing
    $q$;
  end if;

  if to_regclass('public.game_config') is not null then
    execute $q$
      insert into capit.game_config (
        id, catch_chance_normal, catch_chance_pity, pity_threshold,
        tier_c_chance, tier_b_chance, tier_a_chance, tier_ss_chance, tier_ssr_chance,
        daily_free_tokens, capit_redeem_tokens, token_price_idr, updated_at
      )
      select
        gc.id,
        coalesce((to_jsonb(gc) ->> 'catch_chance_normal')::numeric, 30),
        coalesce((to_jsonb(gc) ->> 'catch_chance_pity')::numeric, 90),
        coalesce((to_jsonb(gc) ->> 'pity_threshold')::integer, 10),
        coalesce((to_jsonb(gc) ->> 'tier_c_chance')::numeric, 35),
        coalesce((to_jsonb(gc) ->> 'tier_b_chance')::numeric, 40),
        coalesce((to_jsonb(gc) ->> 'tier_a_chance')::numeric, 20),
        coalesce((to_jsonb(gc) ->> 'tier_ss_chance')::numeric, 4.2),
        coalesce((to_jsonb(gc) ->> 'tier_ssr_chance')::numeric, 0.8),
        coalesce((to_jsonb(gc) ->> 'daily_free_tokens')::integer, 9),
        coalesce((to_jsonb(gc) ->> 'capit_redeem_tokens')::integer, 5),
        coalesce((to_jsonb(gc) ->> 'token_price_idr')::integer, 250),
        coalesce((to_jsonb(gc) ->> 'updated_at')::timestamptz, now())
      from public.game_config gc
      on conflict (id) do nothing
    $q$;
  end if;
  perform set_config('capit.trusted_rpc', '0', true);
end;
$$;

-- 5. Grant & Row Level Security (RLS) pada schema `capit`
grant usage on schema capit to anon, authenticated, service_role;
grant select on capit.game_config, capit.series to anon, authenticated;
revoke insert, update, delete on capit.wallets, capit.user_collectibles from authenticated, anon;
grant select on capit.wallets, capit.user_collectibles to authenticated;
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
drop policy if exists "Users can update own CAPIT wallet" on capit.wallets;

drop policy if exists "Users can view own CAPIT collectibles" on capit.user_collectibles;
create policy "Users can view own CAPIT collectibles"
  on capit.user_collectibles for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own CAPIT collectibles" on capit.user_collectibles;
drop policy if exists "Users can update own CAPIT collectibles" on capit.user_collectibles;

-- Proteksi Anti-Cheat: kunci tulis langsung dari client pada `capit.wallets` & `capit.user_collectibles`
drop function if exists capit.guard_client_mutation() cascade;
create or replace function capit.guard_client_mutation()
returns trigger
language plpgsql
security definer set search_path = capit, public, pg_temp
as $$
begin
  if auth.role() = 'service_role'
     or session_user in ('postgres', 'supabase_admin')
     or current_setting('capit.trusted_rpc', true) = '1' then
    return new;
  end if;
  raise exception 'Direct client mutation is forbidden; use CAPIT server RPCs.';
end;
$$;

drop trigger if exists trg_capit_guard_wallets on capit.wallets;
create trigger trg_capit_guard_wallets
  before insert or update on capit.wallets
  for each row execute function capit.guard_client_mutation();

drop trigger if exists trg_capit_guard_collectibles on capit.user_collectibles;
create trigger trg_capit_guard_collectibles
  before insert or update on capit.user_collectibles
  for each row execute function capit.guard_client_mutation();

-- 6. RPC: Klaim +9 CCoin Free Harian CAPIT (Reset 00:00 AM GMT+7, akumulasi saat login di hari itu)
drop function if exists capit.claim_daily_tokens();
create or replace function capit.claim_daily_tokens()
returns jsonb
language plpgsql
security definer set search_path = capit, public, pg_temp
as $$
declare
  uid uuid := auth.uid();
  today_wib date := (now() at time zone 'Asia/Jakarta')::date;
  w record;
  daily_amt integer := 9;
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  select coalesce(daily_free_tokens, 9) into daily_amt
  from capit.game_config where id = 'default';

  select * into w from capit.wallets where user_id = uid for update;

  if not found then
    perform set_config('capit.trusted_rpc', '1', true);
    insert into capit.wallets (user_id, free_tokens, paid_tokens, last_daily_claim_date)
    values (uid, daily_amt, 0, today_wib)
    on conflict (user_id) do update set
      free_tokens = case
        when capit.wallets.last_daily_claim_date is null or capit.wallets.last_daily_claim_date < today_wib
          then capit.wallets.free_tokens + daily_amt
        else capit.wallets.free_tokens
      end,
      last_daily_claim_date = today_wib,
      updated_at = now()
    returning * into w;
    perform set_config('capit.trusted_rpc', '0', true);

    return jsonb_build_object(
      'claimed', true,
      'free_tokens', w.free_tokens,
      'paid_tokens', w.paid_tokens,
      'last_daily_claim_date', w.last_daily_claim_date
    );
  end if;

  if w.last_daily_claim_date is null or w.last_daily_claim_date < today_wib then
    perform set_config('capit.trusted_rpc', '1', true);
    update capit.wallets
    set
      free_tokens = free_tokens + daily_amt,
      last_daily_claim_date = today_wib,
      updated_at = now()
    where user_id = uid
    returning * into w;
    perform set_config('capit.trusted_rpc', '0', true);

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

-- 7. RPC: Tukar Koleksi Lengkap C-A-P-I-T (lintas semua seri) menjadi +5 CCoin Free
drop function if exists capit.redeem_capit(text);
create or replace function capit.redeem_capit(target_series text default 'global')
returns integer
language plpgsql
security definer set search_path = capit, public, pg_temp
as $$
declare
  uid uuid := auth.uid();
  letters text[] := array['letter-C', 'letter-A', 'letter-P', 'letter-I', 'letter-T'];
  ltr text;
  qty integer;
  new_free integer;
  redeem_amt integer := 5;
  daily_amt integer := 9;
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  select
    coalesce(capit_redeem_tokens, 5),
    coalesce(daily_free_tokens, 9)
  into redeem_amt, daily_amt
  from capit.game_config where id = 'default';

  foreach ltr in array letters loop
    select quantity into qty
    from capit.user_collectibles
    where user_id = uid and series_id = 'global' and collectible_id = ltr
    for update;

    if qty is null or qty < 1 then
      raise exception 'Huruf CAPIT belum lengkap!';
    end if;
  end loop;

  perform set_config('capit.trusted_rpc', '1', true);

  foreach ltr in array letters loop
    update capit.user_collectibles
    set
      quantity = quantity - 1,
      capit_quantity = greatest(0, capit_quantity - 1),
      trade_quantity = case when capit_quantity > 0 then trade_quantity else greatest(0, trade_quantity - 1) end,
      last_obtained_at = now()
    where user_id = uid and series_id = 'global' and collectible_id = ltr;
  end loop;

  insert into capit.wallets (user_id, free_tokens, paid_tokens, last_daily_claim_date, updated_at)
  values (uid, daily_amt + redeem_amt, 0, (now() at time zone 'Asia/Jakarta')::date, now())
  on conflict (user_id) do update set
    free_tokens = capit.wallets.free_tokens + redeem_amt,
    updated_at = now()
  returning free_tokens into new_free;

  perform set_config('capit.trusted_rpc', '0', true);

  return new_free;
end;
$$;

-- 8. RPC: Leaderboard CAPIT (Medallion unik terbuka + tie-breaker tier & waktu)
drop function if exists capit.get_leaderboard(text);
create or replace function capit.get_leaderboard(target_series text default 'archean-genesis')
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
security definer set search_path = capit, public, pg_temp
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

-- 9. RPC Server Resmi: Pakai 1 Token untuk Menurunkan Capit (+ bonus skill aim 0..10%)
drop function if exists capit.use_token();
drop function if exists capit.use_token(numeric);
drop function if exists capit.use_token(numeric, text);
create or replace function capit.use_token(
  aim_bonus numeric default 0,
  target_series text default null
)
returns jsonb
language plpgsql
security definer set search_path = capit, public, pg_temp
as $$
declare
  uid uuid := auth.uid();
  w record;
  today_wib date := (now() at time zone 'Asia/Jakarta')::date;
  cfg_normal numeric := 30;
  cfg_pity numeric := 90;
  safe_aim_bonus numeric := 0;
  effective_chance numeric;
  will_catch boolean;
  server_golden boolean := false;
  resolved_series text := null;
  next_free integer;
  next_paid integer;
  next_streak integer;
  streak_bonus_tokens integer := 0;
  streak_bonus_pity boolean := false;
  next_daily_plays integer;
  next_daily_skill integer;
  next_daily_shares integer;
  next_claimed_plays boolean;
  next_claimed_skill boolean;
  next_claimed_share boolean;
  next_pity_active boolean;
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  if aim_bonus is not null and aim_bonus = 'NaN'::numeric then
    raise exception 'Invalid aim_bonus value';
  end if;
  safe_aim_bonus := least(10, greatest(0, coalesce(aim_bonus, 0)));

  if target_series is not null then
    select id into resolved_series
    from capit.series
    where id = target_series
      and is_active = true
      and (starts_at is null or now() >= starts_at)
      and (ends_at is null or now() <= ends_at);
    if not found then
      raise exception 'Series belum aktif atau periode event telah berakhir';
    end if;
  end if;

  select * into w from capit.wallets where user_id = uid for update;
  if not found then
    raise exception 'Wallet tidak ditemukan';
  end if;
  if coalesce(w.pending_plays, 0) > 0 then
    raise exception 'Sesi bermain sebelumnya belum selesai';
  end if;

  if coalesce(w.free_tokens, 0) > 0 then
    next_free := w.free_tokens - 1;
    next_paid := w.paid_tokens;
  elsif coalesce(w.paid_tokens, 0) > 0 then
    next_free := w.free_tokens;
    next_paid := w.paid_tokens - 1;
  else
    raise exception 'Token habis';
  end if;

  select
    coalesce(catch_chance_normal, 30),
    coalesce(catch_chance_pity, 90)
  into cfg_normal, cfg_pity
  from capit.game_config where id = 'default';

  effective_chance := least(
    95,
    (case when coalesce(w.pity_bonus_active, false) then cfg_pity else cfg_normal end) + safe_aim_bonus
  );
  will_catch := (random() * 100) < effective_chance;

  -- Server-authoritative Daily Golden Egg roll (1x/hari, 50% chance saat masih tersedia)
  if will_catch and (w.daily_golden_claimed_date is distinct from today_wib) then
    server_golden := (random() < 0.50);
  end if;

  -- Reset counter misi harian bila berganti hari GMT+7
  if w.daily_mission_date_wib is distinct from today_wib then
    next_daily_plays := 1;
    next_daily_skill := case when safe_aim_bonus >= 5 then 1 else 0 end;
    next_daily_shares := 0;
    next_claimed_plays := false;
    next_claimed_skill := false;
    next_claimed_share := false;
  else
    next_daily_plays := coalesce(w.daily_plays, 0) + 1;
    next_daily_skill := coalesce(w.daily_skill_hits, 0) + (case when safe_aim_bonus >= 5 then 1 else 0 end);
    next_daily_shares := coalesce(w.daily_shares, 0);
    next_claimed_plays := coalesce(w.daily_claimed_plays, false);
    next_claimed_skill := coalesce(w.daily_claimed_skill, false);
    next_claimed_share := coalesce(w.daily_claimed_share, false);
  end if;

  -- Play Streak 7 Hari (naik hanya jika bermain minimal 1x di hari itu GMT+7)
  if w.last_play_date_wib = today_wib then
    next_streak := coalesce(w.streak_days, 1);
  elsif w.last_play_date_wib = (today_wib - 1) then
    next_streak := least(7, coalesce(w.streak_days, 0) + 1);
    if coalesce(w.streak_days, 0) >= 7 then
      next_streak := 1;
    end if;
    if next_streak = 3 then
      streak_bonus_tokens := 1;
    elsif next_streak = 7 then
      streak_bonus_tokens := 3;
      streak_bonus_pity := true;
    end if;
  else
    next_streak := 1;
  end if;

  next_free := next_free + streak_bonus_tokens;
  next_pity_active := streak_bonus_pity;

  perform set_config('capit.trusted_rpc', '1', true);

  update capit.wallets
  set
    free_tokens = next_free,
    paid_tokens = next_paid,
    pending_plays = 1,
    pending_catch = will_catch,
    pending_golden = server_golden,
    pending_series_id = resolved_series,
    pending_used_pity = coalesce(w.pity_bonus_active, false),
    pity_counter = case when coalesce(w.pity_bonus_active, false) then 0 else w.pity_counter end,
    pity_bonus_active = next_pity_active,
    streak_days = next_streak,
    last_play_date_wib = today_wib,
    daily_mission_date_wib = today_wib,
    daily_plays = next_daily_plays,
    daily_skill_hits = next_daily_skill,
    daily_shares = next_daily_shares,
    daily_claimed_plays = next_claimed_plays,
    daily_claimed_skill = next_claimed_skill,
    daily_claimed_share = next_claimed_share,
    updated_at = now()
  where user_id = uid
  returning * into w;

  perform set_config('capit.trusted_rpc', '0', true);

  return jsonb_build_object(
    'free_tokens', w.free_tokens,
    'paid_tokens', w.paid_tokens,
    'pending_plays', w.pending_plays,
    'will_catch', will_catch,
    'pending_golden', server_golden,
    'aim_bonus', safe_aim_bonus,
    'effective_chance', effective_chance,
    'streak_days', w.streak_days,
    'streak_bonus_tokens', streak_bonus_tokens,
    'streak_bonus_pity', streak_bonus_pity,
    'daily_plays', w.daily_plays,
    'daily_skill_hits', w.daily_skill_hits
  );
end;
$$;

-- 10. RPC Server Resmi: Roll & Catat Hasil Tangkapan Berhasil (100% Server-Authoritative RNG)
drop function if exists capit.record_catch(text, text, text);
drop function if exists capit.record_catch(text);
drop function if exists capit.record_catch(text, boolean);
create or replace function capit.record_catch(
  target_series text default 'archean-genesis',
  is_golden boolean default false
)
returns jsonb
language plpgsql
security definer set search_path = capit, public, pg_temp
as $$
declare
  uid uuid := auth.uid();
  w record;
  cfg record;
  today_wib date := (now() at time zone 'Asia/Jakarta')::date;
  week_start date := date_trunc('week', (now() at time zone 'Asia/Jakarta')::date)::date;
  used_golden boolean := false;
  total_rate numeric;
  roll_val numeric;
  chosen_tier text;
  chosen_id text;
  letters text[] := array['letter-C', 'letter-A', 'letter-P', 'letter-I', 'letter-T'];
  idx integer;
  next_ss_pity integer;
  next_ssr_pity integer;
  s record;
  next_weekly_catches integer;
  next_weekly_claimed boolean;
  pool_size integer;
  effective_series text;
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  select * into w from capit.wallets where user_id = uid for update;
  if not found or coalesce(w.pending_plays, 0) <= 0 then
    raise exception 'Tidak ada sesi bermain aktif';
  end if;
  if not coalesce(w.pending_catch, false) then
    raise exception 'Tangkapan gagal pada sesi ini';
  end if;

  effective_series := coalesce(w.pending_series_id, target_series);

  -- Honor series that was active when token was spent (prevents soft-lock if event ends mid-turn)
  if w.pending_series_id is not null then
    select * into s from capit.series where id = effective_series;
  else
    select * into s
    from capit.series
    where id = effective_series
      and is_active = true
      and (starts_at is null or now() >= starts_at)
      and (ends_at is null or now() <= ends_at);
  end if;

  if not found then
    raise exception 'Series belum aktif atau periode event telah berakhir';
  end if;

  select
    coalesce(tier_c_chance, 35) as tier_c,
    coalesce(tier_b_chance, 40) as tier_b,
    coalesce(tier_a_chance, 20) as tier_a,
    coalesce(tier_ss_chance, 4.2) as tier_ss,
    coalesce(tier_ssr_chance, 0.8) as tier_ssr,
    coalesce(ss_pity_threshold, 25) as ss_threshold,
    coalesce(ssr_pity_threshold, 125) as ssr_threshold
  into cfg
  from capit.game_config
  where id = 'default';

  -- Hadiah Emas Harian (100% Server-Authoritative via w.pending_golden; ignores client is_golden param)
  if coalesce(w.pending_golden, false) and (w.daily_golden_claimed_date is distinct from today_wib) then
    used_golden := true;
    roll_val := random() * 100;
    if roll_val < 5 then
      chosen_tier := 'SSR';
    elsif roll_val < 25 then
      chosen_tier := 'SS';
    elsif roll_val < 80 then
      chosen_tier := 'A';
    else
      chosen_tier := 'B';
    end if;
  else
    total_rate := coalesce(cfg.tier_c, 35) + coalesce(cfg.tier_b, 40) + coalesce(cfg.tier_a, 20)
                + coalesce(cfg.tier_ss, 4.2) + coalesce(cfg.tier_ssr, 0.8);
    if total_rate <= 0 then
      total_rate := 100;
    end if;

    roll_val := random() * total_rate;
    if roll_val < cfg.tier_ssr then
      chosen_tier := 'SSR';
    elsif roll_val < cfg.tier_ssr + cfg.tier_ss then
      chosen_tier := 'SS';
    elsif roll_val < cfg.tier_ssr + cfg.tier_ss + cfg.tier_a then
      chosen_tier := 'A';
    elsif roll_val < cfg.tier_ssr + cfg.tier_ss + cfg.tier_a + cfg.tier_b then
      chosen_tier := 'B';
    else
      chosen_tier := 'C';
    end if;
  end if;

  -- Rare-tier pity: garansi SS+ dan SSR jika melewati batas tangkapan berturut-turut
  next_ss_pity := coalesce(w.ss_pity_counter, 0) + 1;
  next_ssr_pity := coalesce(w.ssr_pity_counter, 0) + 1;

  if chosen_tier <> 'SSR' and next_ssr_pity >= cfg.ssr_threshold then
    chosen_tier := 'SSR';
  elsif chosen_tier not in ('SS', 'SSR') and next_ss_pity >= cfg.ss_threshold then
    chosen_tier := 'SS';
  end if;

  if chosen_tier = 'SSR' then
    next_ssr_pity := 0;
    next_ss_pity := 0;
  elsif chosen_tier = 'SS' then
    next_ss_pity := 0;
  end if;

  -- Anti-duplikat ringan (bobot 3x untuk item yang belum dimiliki pada C, SS, dan SSR)
  if chosen_tier = 'C' then
    select c.id into chosen_id
    from unnest(letters) as c(id)
    left join capit.user_collectibles uc
      on uc.user_id = uid and uc.series_id = 'global' and uc.collectible_id = c.id
    order by -ln(greatest(random(), 1e-9)) / (case when coalesce(uc.quantity, 0) = 0 then 3.0 else 1.0 end)
    limit 1;
  elsif chosen_tier in ('SS', 'SSR') then
    pool_size := greatest(1, case when chosen_tier = 'SSR' then coalesce(s.ssr_count, 5) else coalesce(s.ss_count, 10) end);
    select c.id into chosen_id
    from (
      select lower(chosen_tier) || '-' || lpad(g::text, 2, '0') as id
      from generate_series(1, pool_size) as g
    ) c
    left join capit.user_collectibles uc
      on uc.user_id = uid and uc.series_id = effective_series and uc.collectible_id = c.id
    order by -ln(greatest(random(), 1e-9)) / (case when coalesce(uc.quantity, 0) = 0 then 3.0 else 1.0 end)
    limit 1;
  elsif chosen_tier = 'A' then
    pool_size := greatest(1, coalesce(s.a_count, 25));
    idx := 1 + floor(random() * pool_size)::integer;
    chosen_id := 'a-' || lpad(idx::text, 2, '0');
  else
    pool_size := greatest(1, coalesce(s.b_count, 50));
    idx := 1 + floor(random() * pool_size)::integer;
    chosen_id := 'b-' || lpad(idx::text, 2, '0');
  end if;

  if w.weekly_start_date_wib is distinct from week_start then
    next_weekly_catches := 1;
    next_weekly_claimed := false;
  else
    next_weekly_catches := coalesce(w.weekly_catches, 0) + 1;
    next_weekly_claimed := coalesce(w.weekly_reward_claimed, false);
  end if;

  perform set_config('capit.trusted_rpc', '1', true);

  update capit.wallets
  set
    pending_plays = 0,
    pending_catch = false,
    pending_golden = false,
    pending_series_id = null,
    pending_used_pity = false,
    pity_counter = 0,
    pity_bonus_active = case when coalesce(w.pending_used_pity, false) then false else coalesce(w.pity_bonus_active, false) end,
    ss_pity_counter = next_ss_pity,
    ssr_pity_counter = next_ssr_pity,
    daily_golden_claimed_date = case when used_golden then today_wib else w.daily_golden_claimed_date end,
    weekly_start_date_wib = week_start,
    weekly_catches = next_weekly_catches,
    weekly_reward_claimed = next_weekly_claimed,
    updated_at = now()
  where user_id = uid;

  insert into capit.user_collectibles (
    user_id, series_id, collectible_id, tier,
    quantity, capit_quantity, trade_quantity, traded_from_usernames,
    first_obtained_at, last_obtained_at
  )
  values (
    uid,
    case when chosen_tier = 'C' then 'global' else effective_series end,
    chosen_id,
    chosen_tier,
    1, 1, 0, '{}', now(), now()
  )
  on conflict (user_id, series_id, collectible_id) do update set
    quantity = capit.user_collectibles.quantity + 1,
    capit_quantity = capit.user_collectibles.capit_quantity + 1,
    last_obtained_at = now();

  perform set_config('capit.trusted_rpc', '0', true);

  return jsonb_build_object(
    'ok', true,
    'collectible_id', chosen_id,
    'tier', chosen_tier,
    'ss_pity_counter', next_ss_pity,
    'ssr_pity_counter', next_ssr_pity,
    'used_golden', used_golden,
    'weekly_catches', next_weekly_catches
  );
end;
$$;

-- 11. RPC Server Resmi: Catat Capit Lepas & Update Pity
drop function if exists capit.record_miss();
create or replace function capit.record_miss()
returns jsonb
language plpgsql
security definer set search_path = capit, public, pg_temp
as $$
declare
  uid uuid := auth.uid();
  w record;
  threshold integer := 10;
  next_pity integer;
  next_bonus boolean;
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  select * into w from capit.wallets where user_id = uid for update;
  if not found or coalesce(w.pending_plays, 0) <= 0 then
    raise exception 'Tidak ada sesi bermain aktif';
  end if;

  select coalesce(pity_threshold, 10) into threshold
  from capit.game_config where id = 'default';

  if coalesce(w.pending_used_pity, false) then
    next_pity := 0;
    next_bonus := false;
  else
    next_pity := coalesce(w.pity_counter, 0) + 1;
    next_bonus := coalesce(w.pity_bonus_active, false) or (next_pity >= threshold);
  end if;

  perform set_config('capit.trusted_rpc', '1', true);

  update capit.wallets
  set
    pending_plays = 0,
    pending_catch = false,
    pending_used_pity = false,
    pending_golden = false,
    pending_series_id = null,
    pity_counter = next_pity,
    pity_bonus_active = next_bonus,
    updated_at = now()
  where user_id = uid;
  perform set_config('capit.trusted_rpc', '0', true);

  return jsonb_build_object(
    'pity_counter', next_pity,
    'pity_bonus_active', next_bonus
  );
end;
$$;

-- 12. RPC Retensi: Play Streak 7 Hari, 3 Misi Harian, Daily Golden Egg & Target Mingguan
drop function if exists capit.get_retention_state();
create or replace function capit.get_retention_state()
returns jsonb
language plpgsql
security definer set search_path = capit, public, pg_temp
as $$
declare
  uid uuid := auth.uid();
  w record;
  today_wib date := (now() at time zone 'Asia/Jakarta')::date;
  week_start date := date_trunc('week', (now() at time zone 'Asia/Jakarta')::date)::date;
  eff_streak integer;
  eff_daily_plays integer;
  eff_daily_skill integer;
  eff_daily_shares integer;
  eff_claimed_plays boolean;
  eff_claimed_skill boolean;
  eff_claimed_share boolean;
  eff_weekly_catches integer;
  eff_weekly_claimed boolean;
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  select * into w from capit.wallets where user_id = uid;
  if not found then
    return jsonb_build_object(
      'streak_days', 0,
      'played_today', false,
      'daily_plays', 0,
      'daily_skill_hits', 0,
      'daily_shares', 0,
      'daily_claimed_plays', false,
      'daily_claimed_skill', false,
      'daily_claimed_share', false,
      'daily_golden_available', true,
      'weekly_catches', 0,
      'weekly_reward_claimed', false
    );
  end if;

  eff_streak := case
    when w.last_play_date_wib = today_wib or w.last_play_date_wib = (today_wib - 1) then coalesce(w.streak_days, 0)
    else 0
  end;

  if w.daily_mission_date_wib = today_wib then
    eff_daily_plays := coalesce(w.daily_plays, 0);
    eff_daily_skill := coalesce(w.daily_skill_hits, 0);
    eff_daily_shares := coalesce(w.daily_shares, 0);
    eff_claimed_plays := coalesce(w.daily_claimed_plays, false);
    eff_claimed_skill := coalesce(w.daily_claimed_skill, false);
    eff_claimed_share := coalesce(w.daily_claimed_share, false);
  else
    eff_daily_plays := 0;
    eff_daily_skill := 0;
    eff_daily_shares := 0;
    eff_claimed_plays := false;
    eff_claimed_skill := false;
    eff_claimed_share := false;
  end if;

  if w.weekly_start_date_wib = week_start then
    eff_weekly_catches := coalesce(w.weekly_catches, 0);
    eff_weekly_claimed := coalesce(w.weekly_reward_claimed, false);
  else
    eff_weekly_catches := 0;
    eff_weekly_claimed := false;
  end if;

  return jsonb_build_object(
    'streak_days', eff_streak,
    'played_today', (w.last_play_date_wib = today_wib),
    'daily_plays', eff_daily_plays,
    'daily_skill_hits', eff_daily_skill,
    'daily_shares', eff_daily_shares,
    'daily_claimed_plays', eff_claimed_plays,
    'daily_claimed_skill', eff_claimed_skill,
    'daily_claimed_share', eff_claimed_share,
    'daily_golden_available', (w.daily_golden_claimed_date is distinct from today_wib),
    'weekly_catches', eff_weekly_catches,
    'weekly_reward_claimed', eff_weekly_claimed
  );
end;
$$;

drop function if exists capit.record_share();
create or replace function capit.record_share()
returns jsonb
language plpgsql
security definer set search_path = capit, public, pg_temp
as $$
declare
  uid uuid := auth.uid();
  w record;
  today_wib date := (now() at time zone 'Asia/Jakarta')::date;
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  select * into w from capit.wallets where user_id = uid for update;
  if not found then
    return jsonb_build_object('ok', false);
  end if;

  perform set_config('capit.trusted_rpc', '1', true);
  if w.daily_mission_date_wib is distinct from today_wib then
    update capit.wallets
    set
      daily_mission_date_wib = today_wib,
      daily_plays = 0,
      daily_skill_hits = 0,
      daily_shares = 1,
      daily_claimed_plays = false,
      daily_claimed_skill = false,
      daily_claimed_share = false,
      updated_at = now()
    where user_id = uid;
  else
    update capit.wallets
    set
      daily_shares = least(100, coalesce(daily_shares, 0) + 1),
      updated_at = now()
    where user_id = uid;
  end if;
  perform set_config('capit.trusted_rpc', '0', true);

  return jsonb_build_object('ok', true);
end;
$$;

drop function if exists capit.claim_daily_mission(text);
create or replace function capit.claim_daily_mission(mission_key text)
returns jsonb
language plpgsql
security definer set search_path = capit, public, pg_temp
as $$
declare
  uid uuid := auth.uid();
  w record;
  today_wib date := (now() at time zone 'Asia/Jakarta')::date;
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  select * into w from capit.wallets where user_id = uid for update;
  if not found or w.daily_mission_date_wib is distinct from today_wib then
    raise exception 'Misi belum tersedia hari ini';
  end if;

  perform set_config('capit.trusted_rpc', '1', true);

  if mission_key = 'plays' then
    if coalesce(w.daily_claimed_plays, false) or coalesce(w.daily_plays, 0) < 3 then
      raise exception 'Misi bermain 3x belum siap diklaim';
    end if;
    update capit.wallets
    set free_tokens = free_tokens + 1, daily_claimed_plays = true, updated_at = now()
    where user_id = uid
    returning * into w;
  elsif mission_key = 'skill' then
    if coalesce(w.daily_claimed_skill, false) or coalesce(w.daily_skill_hits, 0) < 1 then
      raise exception 'Misi bidikan presisi belum siap diklaim';
    end if;
    update capit.wallets
    set free_tokens = free_tokens + 1, daily_claimed_skill = true, updated_at = now()
    where user_id = uid
    returning * into w;
  elsif mission_key = 'share' then
    if coalesce(w.daily_claimed_share, false) or coalesce(w.daily_shares, 0) < 1 then
      raise exception 'Misi share poster belum siap diklaim';
    end if;
    update capit.wallets
    set free_tokens = free_tokens + 1, daily_claimed_share = true, updated_at = now()
    where user_id = uid
    returning * into w;
  else
    raise exception 'Misi tidak dikenal';
  end if;

  perform set_config('capit.trusted_rpc', '0', true);

  return jsonb_build_object(
    'ok', true,
    'free_tokens', w.free_tokens,
    'mission_key', mission_key
  );
end;
$$;

drop function if exists capit.claim_weekly_reward(text);
create or replace function capit.claim_weekly_reward(target_series text default 'archean-genesis')
returns jsonb
language plpgsql
security definer set search_path = capit, public, pg_temp
as $$
declare
  uid uuid := auth.uid();
  s record;
  w record;
  week_start date := date_trunc('week', (now() at time zone 'Asia/Jakarta')::date)::date;
  chosen_id text;
  chosen_tier text;
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  select * into s
  from capit.series
  where id = target_series
    and is_active = true
    and (starts_at is null or now() >= starts_at)
    and (ends_at is null or now() <= ends_at);

  if not found then
    raise exception 'Series belum aktif atau periode event telah berakhir';
  end if;

  select * into w from capit.wallets where user_id = uid for update;
  if not found or w.weekly_start_date_wib is distinct from week_start then
    raise exception 'Target mingguan belum tercapai';
  end if;
  if coalesce(w.weekly_reward_claimed, false) then
    raise exception 'Hadiah mingguan sudah diklaim minggu ini';
  end if;
  if coalesce(w.weekly_catches, 0) < 5 then
    raise exception 'Tangkap minimal 5 kapsul minggu ini untuk klaim hadiah';
  end if;

  -- Prioritaskan Medallion Tier A atau B yang BELUM dimiliki (dinamis sesuai ukuran seri)
  select pool.id, pool.tier into chosen_id, chosen_tier
  from (
    select 'a-' || lpad(g::text, 2, '0') as id, 'A'::text as tier
      from generate_series(1, greatest(0, coalesce(s.a_count, 25))) g
    union all
    select 'b-' || lpad(g::text, 2, '0') as id, 'B'::text as tier
      from generate_series(1, greatest(0, coalesce(s.b_count, 50))) g
  ) pool
  left join capit.user_collectibles uc
    on uc.user_id = uid and uc.series_id = target_series and uc.collectible_id = pool.id
  order by (case when coalesce(uc.quantity, 0) = 0 then 0 else 1 end), random()
  limit 1;

  if chosen_id is null or chosen_tier is null then
    raise exception 'Belum ada Medallion Tier A/B pada seri ini';
  end if;

  perform set_config('capit.trusted_rpc', '1', true);

  update capit.wallets
  set weekly_reward_claimed = true, updated_at = now()
  where user_id = uid;

  insert into capit.user_collectibles (
    user_id, series_id, collectible_id, tier,
    quantity, capit_quantity, trade_quantity, traded_from_usernames,
    first_obtained_at, last_obtained_at
  )
  values (
    uid, target_series, chosen_id, chosen_tier,
    1, 1, 0, '{}', now(), now()
  )
  on conflict (user_id, series_id, collectible_id) do update set
    quantity = capit.user_collectibles.quantity + 1,
    capit_quantity = capit.user_collectibles.capit_quantity + 1,
    last_obtained_at = now();

  perform set_config('capit.trusted_rpc', '0', true);

  return jsonb_build_object(
    'ok', true,
    'series_id', target_series,
    'collectible_id', chosen_id,
    'tier', chosen_tier
  );
end;
$$;

-- 13. RPC Server Resmi: Salvage Duplikat per-Medallion menjadi CCoin Free
--     (Selalu menyisakan minimal 1x copy dari setiap Medallion yang dimiliki!)
--     Tier B: butuh 2 duplikat (min. qty 3) -> +1 CCoin Free
--     Tier A: butuh 1 duplikat (min. qty 2) -> +1 CCoin Free
--     Tier SS: butuh 1 duplikat (min. qty 2) -> +4 CCoin Free
--     Tier SSR: butuh 1 duplikat (min. qty 2) -> +5 CCoin Free
drop function if exists capit.recycle_duplicates(text, text);
drop function if exists capit.salvage_medallion(text, text);
create or replace function capit.salvage_medallion(
  target_series text,
  target_collectible_id text
)
returns jsonb
language plpgsql
security definer set search_path = capit, public, pg_temp
as $$
declare
  uid uuid := auth.uid();
  rec record;
  required_qty integer;
  reward_tokens integer;
  take_capit integer;
  take_trade integer;
  next_free integer;
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  if target_series = 'global' then
    raise exception 'Medallion huruf CAPIT tidak bisa di-salvage';
  end if;

  select * into rec
  from capit.user_collectibles
  where user_id = uid
    and series_id = target_series
    and collectible_id = target_collectible_id
  for update;

  if not found then
    raise exception 'Medallion tidak ditemukan di koleksi';
  end if;

  if rec.tier = 'B' then
    required_qty := 2;
    reward_tokens := 1;
  elsif rec.tier = 'A' then
    required_qty := 1;
    reward_tokens := 1;
  elsif rec.tier = 'SS' then
    required_qty := 1;
    reward_tokens := 4;
  elsif rec.tier = 'SSR' then
    required_qty := 1;
    reward_tokens := 5;
  else
    raise exception 'Tier ini tidak bisa di-salvage';
  end if;

  if coalesce(rec.quantity, 0) - required_qty < 1 then
    raise exception 'Hanya duplikat yang bisa di-salvage (min. % copy diperlukan untuk menyisakan 1 copy asli)', required_qty + 1;
  end if;

  take_capit := least(required_qty, coalesce(rec.capit_quantity, 0));
  take_trade := greatest(0, required_qty - take_capit);

  perform set_config('capit.trusted_rpc', '1', true);

  update capit.user_collectibles
  set
    quantity = quantity - required_qty,
    capit_quantity = greatest(0, coalesce(capit_quantity, 0) - take_capit),
    trade_quantity = greatest(0, coalesce(trade_quantity, 0) - take_trade)
  where id = rec.id;

  update capit.wallets
  set
    free_tokens = free_tokens + reward_tokens,
    updated_at = now()
  where user_id = uid
  returning free_tokens into next_free;

  if not found then
    raise exception 'Wallet tidak ditemukan';
  end if;

  perform set_config('capit.trusted_rpc', '0', true);

  return jsonb_build_object(
    'ok', true,
    'series_id', target_series,
    'collectible_id', target_collectible_id,
    'tier', rec.tier,
    'used', required_qty,
    'used_capit', take_capit,
    'used_trade', take_trade,
    'reward_tokens', reward_tokens,
    'free_tokens', next_free,
    'remaining_qty', rec.quantity - required_qty
  );
end;
$$;

revoke all on function capit.guard_client_mutation() from public;
revoke all on function capit.get_leaderboard(text) from public;
revoke all on function capit.use_token(numeric, text) from public;
revoke all on function capit.record_catch(text, boolean) from public;
revoke all on function capit.record_miss() from public;
revoke all on function capit.claim_daily_tokens() from public;
revoke all on function capit.redeem_capit(text) from public;
revoke all on function capit.get_retention_state() from public;
revoke all on function capit.record_share() from public;
revoke all on function capit.claim_daily_mission(text) from public;
revoke all on function capit.claim_weekly_reward(text) from public;
revoke all on function capit.salvage_medallion(text, text) from public;

grant execute on function capit.get_leaderboard(text) to anon, authenticated;
grant execute on function capit.claim_daily_tokens() to authenticated;
grant execute on function capit.redeem_capit(text) to authenticated;
grant execute on function capit.use_token(numeric, text) to authenticated;
grant execute on function capit.record_catch(text, boolean) to authenticated;
grant execute on function capit.record_miss() to authenticated;
grant execute on function capit.get_retention_state() to authenticated;
grant execute on function capit.record_share() to authenticated;
grant execute on function capit.claim_daily_mission(text) to authenticated;
grant execute on function capit.claim_weekly_reward(text) to authenticated;
grant execute on function capit.salvage_medallion(text, text) to authenticated;
