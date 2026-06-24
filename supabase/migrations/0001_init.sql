-- Feldman Ice Cream — initial schema
-- No formal product spec was available when this migration was written; tables and
-- columns are inferred from the existing admin UI's Supabase queries (src/pages/admin/*).
create extension if not exists pgcrypto;

-- ── profiles ──────────────────────────────────────────────────────────────────
-- One row per auth user. role drives which portal (/admin, /manager, /employee) they land on.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  phone text,
  address text,
  role text not null default 'employee' check (role in ('admin', 'manager', 'employee')),
  store_name text,
  notification_prefs jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index profiles_store_name_idx on public.profiles (store_name);

-- ── store_settings ───────────────────────────────────────────────────────────
-- One row per branch: opening hours, shift category definitions, availability deadline.
create table public.store_settings (
  id uuid primary key default gen_random_uuid(),
  store_name text not null unique,
  shift_categories jsonb not null default '[]'::jsonb,
  open_days jsonb not null default '{}'::jsonb,
  day_hours jsonb not null default '{}'::jsonb,
  availability_deadline jsonb not null default '{"day": 4, "time": "18:00"}'::jsonb,
  created_at timestamptz not null default now()
);

-- ── shifts ────────────────────────────────────────────────────────────────────
-- One row per employee/day/week assignment.
create table public.shifts (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.profiles(id) on delete cascade,
  store_name text not null,
  week_start date not null,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  shift_type text not null,
  start_time text,
  end_time text,
  set_by uuid references public.profiles(id),
  set_by_name text,
  set_at timestamptz,
  created_at timestamptz not null default now(),
  unique (employee_id, store_name, week_start, day_of_week)
);

create index shifts_store_week_idx on public.shifts (store_name, week_start);
create index shifts_employee_idx on public.shifts (employee_id);

-- ── shift_availability ───────────────────────────────────────────────────────
-- One row per employee/week submission. availability is {"0": "available"|"morning"|"evening"|"unavailable", ...}.
create table public.shift_availability (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.profiles(id) on delete cascade,
  store_name text not null,
  week_start date not null,
  availability jsonb not null default '{}'::jsonb,
  notes text,
  created_at timestamptz not null default now(),
  unique (employee_id, week_start)
);

create index shift_availability_store_week_idx on public.shift_availability (store_name, week_start);

-- ── requests ──────────────────────────────────────────────────────────────────
create table public.requests (
  id uuid primary key default gen_random_uuid(),
  subject text not null,
  store_name text not null,
  type text not null,
  urgency text not null default 'בינונית',
  details text not null,
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'resolved')),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index requests_store_status_idx on public.requests (store_name, status);

-- ── revenue ───────────────────────────────────────────────────────────────────
create table public.revenue (
  id uuid primary key default gen_random_uuid(),
  store_name text not null,
  date date not null,
  granularity text not null default 'day' check (granularity in ('day', 'week', 'month')),
  amount numeric(10, 2) not null,
  created_at timestamptz not null default now()
);

create index revenue_store_date_idx on public.revenue (store_name, date);

-- ── price_lists / price_list_items ──────────────────────────────────────────────
create table public.price_lists (
  id uuid primary key default gen_random_uuid(),
  internal_name text not null,
  store_name text not null,
  status text not null default 'needs_printing' check (status in ('needs_printing', 'printed')),
  created_at timestamptz not null default now()
);

create index price_lists_store_idx on public.price_lists (store_name);

create table public.price_list_items (
  id uuid primary key default gen_random_uuid(),
  price_list_id uuid not null references public.price_lists(id) on delete cascade,
  name text not null,
  price numeric(10, 2) not null,
  promo_qty integer,
  promo_price numeric(10, 2),
  sort_order integer not null default 0
);

create index price_list_items_list_idx on public.price_list_items (price_list_id);

-- ── promotions ────────────────────────────────────────────────────────────────
create table public.promotions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  store_name text not null,
  start_date date,
  end_date date,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index promotions_store_active_idx on public.promotions (store_name, is_active);

-- ── messages ──────────────────────────────────────────────────────────────────
-- Customer-club broadcast messages. Cross-branch (admin-only feature, no store_name).
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'sent')),
  scheduled_date timestamptz,
  created_at timestamptz not null default now()
);

create index messages_status_idx on public.messages (status);

-- ── seed: store_settings for the 4 branches ─────────────────────────────────────
insert into public.store_settings (store_name, shift_categories, open_days, day_hours, availability_deadline)
values
  ('פלדמן גני תקווה', '[]', '{"0":true,"1":true,"2":true,"3":true,"4":true,"5":true,"6":false}',
    '{"0":{"open":"09:00","close":"22:00"},"1":{"open":"09:00","close":"22:00"},"2":{"open":"09:00","close":"22:00"},"3":{"open":"09:00","close":"22:00"},"4":{"open":"09:00","close":"22:00"},"5":{"open":"09:00","close":"17:00"}}',
    '{"day": 4, "time": "18:00"}'),
  ('פלדמן גבעת שמואל', '[]', '{"0":true,"1":true,"2":true,"3":true,"4":true,"5":true,"6":false}',
    '{"0":{"open":"09:00","close":"22:00"},"1":{"open":"09:00","close":"22:00"},"2":{"open":"09:00","close":"22:00"},"3":{"open":"09:00","close":"22:00"},"4":{"open":"09:00","close":"22:00"},"5":{"open":"09:00","close":"17:00"}}',
    '{"day": 4, "time": "18:00"}'),
  ('פלדמן קרית אונו - שלמה המלך', '[]', '{"0":true,"1":true,"2":true,"3":true,"4":true,"5":true,"6":false}',
    '{"0":{"open":"09:00","close":"22:00"},"1":{"open":"09:00","close":"22:00"},"2":{"open":"09:00","close":"22:00"},"3":{"open":"09:00","close":"22:00"},"4":{"open":"09:00","close":"22:00"},"5":{"open":"09:00","close":"17:00"}}',
    '{"day": 4, "time": "18:00"}'),
  ('פלדמן קרית אונו - נעמי שמר', '[]', '{"0":true,"1":true,"2":true,"3":true,"4":true,"5":true,"6":false}',
    '{"0":{"open":"09:00","close":"22:00"},"1":{"open":"09:00","close":"22:00"},"2":{"open":"09:00","close":"22:00"},"3":{"open":"09:00","close":"22:00"},"4":{"open":"09:00","close":"22:00"},"5":{"open":"09:00","close":"17:00"}}',
    '{"day": 4, "time": "18:00"}');
