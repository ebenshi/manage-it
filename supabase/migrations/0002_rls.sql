-- RLS policies. Helper functions use `security definer` so they can read public.profiles
-- without recursing into the RLS policies defined on that same table.

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.current_role_name()
returns text
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.current_store_name()
returns text
language sql stable security definer set search_path = public as $$
  select store_name from public.profiles where id = auth.uid();
$$;

-- Prevent non-admins from escalating their own role/branch via a direct profile update.
-- Only applies to authenticated end-users: trusted server contexts (the service_role
-- key used by the invite-user edge function and admin tooling, or direct SQL) have a
-- null auth.uid() and must be able to set roles — that's how the first admin and every
-- invited manager/employee get their role in the first place.
create or replace function public.prevent_self_role_escalation()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.role := old.role;
    new.store_name := old.store_name;
  end if;
  return new;
end;
$$;

create trigger trg_prevent_self_role_escalation
before update on public.profiles
for each row execute function public.prevent_self_role_escalation();

-- Stub a profiles row for every new auth user so manual Studio-created users don't break
-- the app. invite-user overwrites full_name/role/store_name right after this fires.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', new.email), 'employee')
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.store_settings enable row level security;
alter table public.shifts enable row level security;
alter table public.shift_availability enable row level security;
alter table public.requests enable row level security;
alter table public.revenue enable row level security;
alter table public.price_lists enable row level security;
alter table public.price_list_items enable row level security;
alter table public.promotions enable row level security;
alter table public.messages enable row level security;

-- ── profiles ──────────────────────────────────────────────────────────────────
-- A user sees their own profile; admins see all; managers see the staff of their
-- own branch (needed to build the schedule grid and assign shifts).
create policy "profiles_select_own_or_admin" on public.profiles for select
  using (
    id = auth.uid()
    or public.is_admin()
    or (public.current_role_name() = 'manager' and store_name = public.current_store_name())
  );

create policy "profiles_update_own_or_admin" on public.profiles for update
  using (id = auth.uid() or public.is_admin());

create policy "profiles_insert_admin" on public.profiles for insert
  with check (public.is_admin());

create policy "profiles_delete_admin" on public.profiles for delete
  using (public.is_admin());

-- ── store_settings ───────────────────────────────────────────────────────────
-- Employees get read-only access to their own branch's settings (needed for the
-- availability submission deadline shown on the employee portal).
create policy "store_settings_select" on public.store_settings for select
  using (public.is_admin() or store_name = public.current_store_name());

create policy "store_settings_update" on public.store_settings for update
  using (
    public.is_admin()
    or (public.current_role_name() = 'manager' and store_name = public.current_store_name())
  );

create policy "store_settings_insert_admin" on public.store_settings for insert
  with check (public.is_admin());

-- ── shifts ────────────────────────────────────────────────────────────────────
-- Employees: read-only on their own rows (shift assignment is set by managers/admins, not self-service).
create policy "shifts_select" on public.shifts for select
  using (
    public.is_admin()
    or (public.current_role_name() = 'manager' and store_name = public.current_store_name())
    or employee_id = auth.uid()
  );

create policy "shifts_insert" on public.shifts for insert
  with check (
    public.is_admin()
    or (public.current_role_name() = 'manager' and store_name = public.current_store_name())
  );

create policy "shifts_update" on public.shifts for update
  using (
    public.is_admin()
    or (public.current_role_name() = 'manager' and store_name = public.current_store_name())
  );

create policy "shifts_delete" on public.shifts for delete
  using (
    public.is_admin()
    or (public.current_role_name() = 'manager' and store_name = public.current_store_name())
  );

-- ── shift_availability ───────────────────────────────────────────────────────
-- Employees submit/update their own availability; managers/admins read all (own branch / all).
create policy "shift_availability_select" on public.shift_availability for select
  using (
    public.is_admin()
    or (public.current_role_name() = 'manager' and store_name = public.current_store_name())
    or employee_id = auth.uid()
  );

create policy "shift_availability_insert" on public.shift_availability for insert
  with check (public.is_admin() or employee_id = auth.uid());

create policy "shift_availability_update" on public.shift_availability for update
  using (public.is_admin() or employee_id = auth.uid());

-- ── requests ──────────────────────────────────────────────────────────────────
-- Employees may file requests for their own branch and see their own submissions.
create policy "requests_select" on public.requests for select
  using (
    public.is_admin()
    or (public.current_role_name() = 'manager' and store_name = public.current_store_name())
    or created_by = auth.uid()
  );

create policy "requests_insert" on public.requests for insert
  with check (
    public.is_admin()
    or (public.current_role_name() = 'manager' and store_name = public.current_store_name())
    or (public.current_role_name() = 'employee' and store_name = public.current_store_name())
  );

create policy "requests_update" on public.requests for update
  using (
    public.is_admin()
    or (public.current_role_name() = 'manager' and store_name = public.current_store_name())
  );

-- ── revenue ───────────────────────────────────────────────────────────────────
create policy "revenue_select" on public.revenue for select
  using (public.is_admin() or store_name = public.current_store_name());

create policy "revenue_insert" on public.revenue for insert
  with check (
    public.is_admin()
    or (public.current_role_name() = 'manager' and store_name = public.current_store_name())
  );

create policy "revenue_update" on public.revenue for update
  using (
    public.is_admin()
    or (public.current_role_name() = 'manager' and store_name = public.current_store_name())
  );

create policy "revenue_delete" on public.revenue for delete
  using (
    public.is_admin()
    or (public.current_role_name() = 'manager' and store_name = public.current_store_name())
  );

-- ── price_lists ───────────────────────────────────────────────────────────────
create policy "price_lists_select" on public.price_lists for select
  using (public.is_admin() or store_name = public.current_store_name());

create policy "price_lists_insert" on public.price_lists for insert
  with check (
    public.is_admin()
    or (public.current_role_name() = 'manager' and store_name = public.current_store_name())
  );

create policy "price_lists_update" on public.price_lists for update
  using (
    public.is_admin()
    or (public.current_role_name() = 'manager' and store_name = public.current_store_name())
  );

create policy "price_lists_delete" on public.price_lists for delete
  using (public.is_admin());

-- ── price_list_items ─────────────────────────────────────────────────────────
-- Scoped via the parent price_lists row since items have no store_name of their own.
create policy "price_list_items_select" on public.price_list_items for select
  using (
    exists (
      select 1 from public.price_lists pl
      where pl.id = price_list_id
        and (public.is_admin() or pl.store_name = public.current_store_name())
    )
  );

create policy "price_list_items_write" on public.price_list_items for all
  using (
    exists (
      select 1 from public.price_lists pl
      where pl.id = price_list_id
        and (
          public.is_admin()
          or (public.current_role_name() = 'manager' and pl.store_name = public.current_store_name())
        )
    )
  )
  with check (
    exists (
      select 1 from public.price_lists pl
      where pl.id = price_list_id
        and (
          public.is_admin()
          or (public.current_role_name() = 'manager' and pl.store_name = public.current_store_name())
        )
    )
  );

-- ── promotions ────────────────────────────────────────────────────────────────
create policy "promotions_select" on public.promotions for select
  using (public.is_admin() or store_name = public.current_store_name());

create policy "promotions_write" on public.promotions for all
  using (
    public.is_admin()
    or (public.current_role_name() = 'manager' and store_name = public.current_store_name())
  )
  with check (
    public.is_admin()
    or (public.current_role_name() = 'manager' and store_name = public.current_store_name())
  );

-- ── messages ──────────────────────────────────────────────────────────────────
-- Admin-only feature today (no manager/employee UI consumes this table).
create policy "messages_admin_only" on public.messages for all
  using (public.is_admin())
  with check (public.is_admin());
