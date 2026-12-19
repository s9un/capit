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
  ss_pity_counter integer not null default 0,
  ssr_pity_counter integer not null default 0,
  pending_plays integer not null default 0,
  pending_catch boolean not null default false,
  pending_used_pity boolean not null default false,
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
  ('global', 'CAPIT Universal', 'Medallion huruf CAPIT lintas semua seri.', false, 0),
  ('archean-genesis', 'Archean Genesis', 'Seri perdana bertema Arkean: 90+ Medallion purba & huruf CAPIT!', true, 1),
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

-- Pastikan seluruh kolom tersedia pada instalasi lama
alter table capit.wallets add column if not exists free_tokens integer not null default 3;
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
  daily_free_tokens integer not null default 3,
  capit_redeem_tokens integer not null default 5,
  token_price_idr integer not null default 250,
  updated_at timestamptz not null default now()
);

-- Pastikan kolom baru tersedia pada instalasi lama `capit.game_config` sebelum insert/update
alter table capit.game_config add column if not exists ss_pity_threshold integer not null default 25;
alter table capit.game_config add column if not exists ssr_pity_threshold integer not null default 125;
alter table capit.game_config add column if not exists daily_free_tokens integer not null default 3;
alter table capit.game_config add column if not exists capit_redeem_tokens integer not null default 5;
alter table capit.game_config add column if not exists token_price_idr integer not null default 250;
alter table capit.game_config add column if not exists updated_at timestamptz not null default now();

insert into capit.game_config (
  id, catch_chance_normal, token_price_idr,
  ss_pity_threshold, ssr_pity_threshold,
  tier_c_chance, tier_b_chance, tier_a_chance, tier_ss_chance, tier_ssr_chance
)
values ('default', 30, 250, 25, 125, 35, 40, 20, 4.2, 0.8)
on conflict (id) do update set
  catch_chance_normal = excluded.catch_chance_normal,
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
        coalesce((to_jsonb(gc) ->> 'daily_free_tokens')::integer, 3),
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

-- Proteksi Anti-Cheat: kunci tulis langsung dari client pada `capit.wallets` & `capit.user_collectibles`
drop function if exists capit.guard_client_mutation() cascade;
create or replace function capit.guard_client_mutation()
returns trigger
language plpgsql
security definer set search_path = capit, public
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

-- 6. RPC: Klaim +3 CCoin Free Harian CAPIT (Reset 00:00 AM GMT+7, akumulasi saat login di hari itu)
drop function if exists capit.claim_daily_tokens();
create or replace function capit.claim_daily_tokens()
returns jsonb
language plpgsql
security definer set search_path = capit, public
as $$
declare
  uid uuid := auth.uid();
  today_wib date := (now() at time zone 'Asia/Jakarta')::date;
  w record;
  daily_amt integer := 3;
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  select coalesce(daily_free_tokens, 3) into daily_amt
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
security definer set search_path = capit, public
as $$
declare
  uid uuid := auth.uid();
  letters text[] := array['letter-C', 'letter-A', 'letter-P', 'letter-I', 'letter-T'];
  ltr text;
  qty integer;
  new_free integer;
  redeem_amt integer := 5;
  daily_amt integer := 3;
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  select
    coalesce(capit_redeem_tokens, 5),
    coalesce(daily_free_tokens, 3)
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

-- 9. RPC Server Resmi: Pakai 1 Token untuk Menurunkan Capit (+ bonus skill aim 0..10%)
drop function if exists capit.use_token();
drop function if exists capit.use_token(numeric);
create or replace function capit.use_token(aim_bonus numeric default 0)
returns jsonb
language plpgsql
security definer set search_path = capit, public
as $$
declare
  uid uuid := auth.uid();
  w record;
  cfg_normal numeric := 30;
  cfg_pity numeric := 90;
  safe_aim_bonus numeric := least(10, greatest(0, coalesce(aim_bonus, 0)));
  effective_chance numeric;
  will_catch boolean;
  next_free integer;
  next_paid integer;
begin
  if uid is null then
    raise exception 'Not authenticated';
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

  perform set_config('capit.trusted_rpc', '1', true);

  update capit.wallets
  set
    free_tokens = next_free,
    paid_tokens = next_paid,
    pending_plays = 1,
    pending_catch = will_catch,
    pending_used_pity = coalesce(w.pity_bonus_active, false),
    pity_counter = case when coalesce(w.pity_bonus_active, false) then 0 else w.pity_counter end,
    pity_bonus_active = false,
    updated_at = now()
  where user_id = uid
  returning * into w;

  perform set_config('capit.trusted_rpc', '0', true);

  return jsonb_build_object(
    'free_tokens', w.free_tokens,
    'paid_tokens', w.paid_tokens,
    'pending_plays', w.pending_plays,
    'will_catch', will_catch,
    'aim_bonus', safe_aim_bonus,
    'effective_chance', effective_chance
  );
end;
$$;

-- 10. RPC Server Resmi: Roll & Catat Hasil Tangkapan Berhasil (100% Server-Authoritative RNG)
drop function if exists capit.record_catch(text, text, text);
drop function if exists capit.record_catch(text);
create or replace function capit.record_catch(
  target_series text default 'archean-genesis'
)
returns jsonb
language plpgsql
security definer set search_path = capit, public
as $$
declare
  uid uuid := auth.uid();
  w record;
  cfg record;
  total_rate numeric;
  roll_val numeric;
  chosen_tier text;
  chosen_id text;
  letters text[] := array['letter-C', 'letter-A', 'letter-P', 'letter-I', 'letter-T'];
  idx integer;
  next_ss_pity integer;
  next_ssr_pity integer;
  pool_size integer;
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  if not exists (
    select 1 from capit.series where id = target_series and is_active = true
  ) then
    raise exception 'Series belum aktif';
  end if;

  select * into w from capit.wallets where user_id = uid for update;
  if not found or coalesce(w.pending_plays, 0) <= 0 then
    raise exception 'Tidak ada sesi bermain aktif';
  end if;
  if not coalesce(w.pending_catch, false) then
    raise exception 'Tangkapan gagal pada sesi ini';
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
    pool_size := case when chosen_tier = 'SSR' then 5 else 10 end;
    select c.id into chosen_id
    from (
      select lower(chosen_tier) || '-' || lpad(g::text, 2, '0') as id
      from generate_series(1, pool_size) as g
    ) c
    left join capit.user_collectibles uc
      on uc.user_id = uid and uc.series_id = target_series and uc.collectible_id = c.id
    order by -ln(greatest(random(), 1e-9)) / (case when coalesce(uc.quantity, 0) = 0 then 3.0 else 1.0 end)
    limit 1;
  elsif chosen_tier = 'A' then
    idx := 1 + floor(random() * 25)::integer;
    chosen_id := 'a-' || lpad(idx::text, 2, '0');
  else
    idx := 1 + floor(random() * 50)::integer;
    chosen_id := 'b-' || lpad(idx::text, 2, '0');
  end if;

  perform set_config('capit.trusted_rpc', '1', true);

  update capit.wallets
  set
    pending_plays = 0,
    pending_catch = false,
    pending_used_pity = false,
    pity_counter = 0,
    pity_bonus_active = false,
    ss_pity_counter = next_ss_pity,
    ssr_pity_counter = next_ssr_pity,
    updated_at = now()
  where user_id = uid;

  insert into capit.user_collectibles (
    user_id, series_id, collectible_id, tier,
    quantity, capit_quantity, trade_quantity, traded_from_usernames,
    first_obtained_at, last_obtained_at
  )
  values (
    uid,
    case when chosen_tier = 'C' then 'global' else target_series end,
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
    'ssr_pity_counter', next_ssr_pity
  );
end;
$$;

-- 11. RPC Server Resmi: Catat Capit Lepas & Update Pity
drop function if exists capit.record_miss();
create or replace function capit.record_miss()
returns jsonb
language plpgsql
security definer set search_path = capit, public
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

  if coalesce(w.pending_used_pity, false) or coalesce(w.pity_bonus_active, false) then
    next_pity := 0;
    next_bonus := false;
  else
    next_pity := coalesce(w.pity_counter, 0) + 1;
    next_bonus := next_pity >= threshold;
  end if;

  perform set_config('capit.trusted_rpc', '1', true);

  update capit.wallets
  set
    pending_plays = 0,
    pending_catch = false,
    pending_used_pity = false,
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

revoke all on function capit.use_token(numeric) from public;
revoke all on function capit.record_catch(text) from public;
revoke all on function capit.record_miss() from public;
revoke all on function capit.claim_daily_tokens() from public;
revoke all on function capit.redeem_capit(text) from public;

grant execute on function capit.use_token(numeric) to authenticated;
grant execute on function capit.record_catch(text) to authenticated;
grant execute on function capit.record_miss() to authenticated;
