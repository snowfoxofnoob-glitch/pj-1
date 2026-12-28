-- ============================================================
-- HydroFlow — Supabase PostgreSQL Schema & Row Level Security
-- Chạy toàn bộ file này trong Supabase SQL Editor để khởi tạo
-- ============================================================

-- 1. Hồ sơ & Cài đặt người dùng
create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  weight_kg numeric(5,1) not null default 60,
  activity_level text not null default 'moderate' check (activity_level in ('low', 'moderate', 'high')),
  daily_goal_ml integer not null default 2100 check (daily_goal_ml between 500 and 8000),
  boost_ml integer not null default 0 check (boost_ml between 0 and 2000),
  boost_date date,
  wake_time text not null default '07:00',
  sleep_time text not null default '22:30',
  reminder_interval_min integer not null default 60 check (reminder_interval_min between 15 and 240),
  reminder_enabled boolean not null default true,
  sound_enabled boolean not null default true,
  timezone_offset_min integer not null default 420,
  quick_amounts jsonb not null default '[200, 350, 500]'::jsonb,
  last_reminded_at timestamptz,
  onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Nhật ký uống nước
create table if not exists public.water_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  drink_type text not null default 'water',
  amount_ml integer not null check (amount_ml > 0 and amount_ml <= 5000),
  hydration_factor numeric(3,2) not null default 1.00,
  effective_ml integer not null check (effective_ml >= 0),
  logged_at timestamptz not null default now(),
  local_date date not null default current_date,
  created_at timestamptz not null default now()
);

create index if not exists idx_water_logs_user_date
  on public.water_logs (user_id, local_date desc, logged_at desc);

-- 3. Đăng ký nhận Web Push Notification
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists idx_push_subscriptions_user
  on public.push_subscriptions (user_id);

-- 4. Bật Row Level Security (RLS)
alter table public.user_profiles enable row level security;
alter table public.water_logs enable row level security;
alter table public.push_subscriptions enable row level security;

-- Policies cho user_profiles
drop policy if exists "Users can view own profile" on public.user_profiles;
create policy "Users can view own profile"
  on public.user_profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.user_profiles;
create policy "Users can insert own profile"
  on public.user_profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.user_profiles;
create policy "Users can update own profile"
  on public.user_profiles for update
  using (auth.uid() = id);

-- Policies cho water_logs
drop policy if exists "Users can view own water logs" on public.water_logs;
create policy "Users can view own water logs"
  on public.water_logs for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own water logs" on public.water_logs;
create policy "Users can insert own water logs"
  on public.water_logs for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own water logs" on public.water_logs;
create policy "Users can delete own water logs"
  on public.water_logs for delete
  using (auth.uid() = user_id);

-- Policies cho push_subscriptions
drop policy if exists "Users can view own push subscriptions" on public.push_subscriptions;
create policy "Users can view own push subscriptions"
  on public.push_subscriptions for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own push subscriptions" on public.push_subscriptions;
create policy "Users can insert own push subscriptions"
  on public.push_subscriptions for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own push subscriptions" on public.push_subscriptions;
create policy "Users can delete own push subscriptions"
  on public.push_subscriptions for delete
  using (auth.uid() = user_id);

-- 5. Tự động cập nhật updated_at
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists set_user_profiles_updated_at on public.user_profiles;
create trigger set_user_profiles_updated_at
  before update on public.user_profiles
  for each row execute function public.handle_updated_at();
