-- sPlanePriceKaka — Supabase schema
-- Run in the Supabase SQL editor or via `supabase db push`.
-- Every user-facing table is RLS-locked: a user can only see/modify their own rows.
-- The server uses the service-role key for the alerts/check pipeline, which bypasses RLS.

create extension if not exists "pgcrypto";

-- ---------- profiles ----------------------------------------------------------
create table if not exists public.profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  email           text not null,
  display_name    text,
  notif_email     text,
  notif_phone     text,
  email_enabled   boolean not null default true,
  sms_enabled     boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles: read own" on public.profiles;
create policy "profiles: read own"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles: upsert own" on public.profiles;
create policy "profiles: upsert own"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ---------- flight_alerts -----------------------------------------------------
create table if not exists public.flight_alerts (
  id                            uuid primary key default gen_random_uuid(),
  user_id                       uuid not null references auth.users(id) on delete cascade,
  origin                        char(3) not null,
  destination                   char(3) not null,
  departure_date                date not null,
  return_date                   date,
  trip_type                     text not null check (trip_type in ('ONE_WAY','ROUND_TRIP')),
  airlines                      text[] not null default '{}',
  cabin                         text not null default 'ECONOMY',
  passengers                    int not null default 1 check (passengers between 1 and 9),
  min_price_vnd                 bigint,
  max_price_vnd                 bigint not null check (max_price_vnd > 0),
  channels                      text[] not null default '{EMAIL}',
  enabled                       boolean not null default true,
  last_notified_fingerprint     text,
  last_notified_at              timestamptz,
  created_at                    timestamptz not null default now(),
  updated_at                    timestamptz not null default now()
);

create index if not exists flight_alerts_user_idx on public.flight_alerts(user_id);
create index if not exists flight_alerts_enabled_idx on public.flight_alerts(enabled) where enabled;

alter table public.flight_alerts enable row level security;

drop policy if exists "alerts: read own" on public.flight_alerts;
create policy "alerts: read own"
  on public.flight_alerts for select
  using (auth.uid() = user_id);

drop policy if exists "alerts: insert own" on public.flight_alerts;
create policy "alerts: insert own"
  on public.flight_alerts for insert
  with check (auth.uid() = user_id);

drop policy if exists "alerts: update own" on public.flight_alerts;
create policy "alerts: update own"
  on public.flight_alerts for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "alerts: delete own" on public.flight_alerts;
create policy "alerts: delete own"
  on public.flight_alerts for delete
  using (auth.uid() = user_id);

-- ---------- flight_search_history --------------------------------------------
create table if not exists public.flight_search_history (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid references auth.users(id) on delete cascade,
  origin          char(3) not null,
  destination     char(3) not null,
  departure_date  date not null,
  return_date     date,
  trip_type       text not null,
  cabin           text not null,
  passengers      int not null,
  airlines        text[] not null default '{}',
  min_price_vnd   bigint,
  max_price_vnd   bigint,
  result_count    int,
  cheapest_vnd    bigint,
  provider        text,
  created_at      timestamptz not null default now()
);

create index if not exists flight_search_history_user_idx on public.flight_search_history(user_id, created_at desc);

alter table public.flight_search_history enable row level security;

drop policy if exists "history: read own" on public.flight_search_history;
create policy "history: read own"
  on public.flight_search_history for select
  using (auth.uid() = user_id);

drop policy if exists "history: insert own" on public.flight_search_history;
create policy "history: insert own"
  on public.flight_search_history for insert
  with check (auth.uid() = user_id);

-- ---------- flight_alert_notifications ---------------------------------------
create table if not exists public.flight_alert_notifications (
  id            uuid primary key default gen_random_uuid(),
  alert_id      uuid not null references public.flight_alerts(id) on delete cascade,
  user_id       uuid not null references auth.users(id) on delete cascade,
  channel       text not null check (channel in ('EMAIL','SMS')),
  fingerprint   text not null,
  price_vnd     bigint not null,
  payload       jsonb not null,
  sent_at       timestamptz not null default now()
);

create unique index if not exists flight_alert_notifications_dedup
  on public.flight_alert_notifications(alert_id, channel, fingerprint);

create index if not exists flight_alert_notifications_user_idx
  on public.flight_alert_notifications(user_id, sent_at desc);

alter table public.flight_alert_notifications enable row level security;

drop policy if exists "notifications: read own" on public.flight_alert_notifications;
create policy "notifications: read own"
  on public.flight_alert_notifications for select
  using (auth.uid() = user_id);

-- updated_at triggers
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists touch_profiles on public.profiles;
create trigger touch_profiles before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists touch_flight_alerts on public.flight_alerts;
create trigger touch_flight_alerts before update on public.flight_alerts
  for each row execute function public.touch_updated_at();
