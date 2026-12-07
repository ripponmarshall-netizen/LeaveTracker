-- Leave Tracker — Supabase schema
-- Paste the whole file into Supabase → SQL Editor → New query → Run.
-- Safe to run again: it only creates what's missing and replaces functions
-- and policies with the versions below.
--
-- Who can do what
--   • Anyone with the site (the "anon" key): can call lookup_leave() with one
--     employment number and get back that one person's record. They can't
--     list members, read the tables, or change anything.
--   • The leave officer (a signed-in user listed in public.admins): can read
--     and change everything.
--   • Anyone else who signs in: nothing more than anon.

-- ---------------------------------------------------------------- tables

-- Employment numbers are JFB, the two-digit year the member joined, then
-- their number (JFB14027 joined in 2014). The check is set further down so
-- it also reaches projects made before this rule.
create table if not exists public.employees (
  emp_no      text primary key,
  full_name   text not null check (length(trim(full_name)) between 1 and 120),
  rank        text check (rank is null or length(rank) <= 60),
  station     text check (station is null or length(station) <= 60),
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Days allowed per person per year, per kind of leave. Null means no
-- allowance of that kind has been set for that year. Put any days carried
-- forward into that year's number.
create table if not exists public.leave_entitlements (
  emp_no      text not null references public.employees (emp_no)
              on update cascade on delete cascade,
  year        int  not null check (year between 2000 and 2100),
  sick_days   numeric(5,1) check (sick_days >= 0),
  dept_days   numeric(5,1) check (dept_days >= 0),
  vac_days    numeric(5,1) check (vac_days >= 0),
  updated_at  timestamptz not null default now(),
  primary key (emp_no, year)
);

-- Each spell of leave. It counts toward the year it starts in.
create table if not exists public.leave_entries (
  id          uuid primary key default gen_random_uuid(),
  emp_no      text not null references public.employees (emp_no)
              on update cascade on delete cascade,
  kind        text not null,
  start_date  date not null,
  end_date    date not null,
  days        numeric(5,1) not null check (days > 0 and days <= 366),
  certified   boolean not null default false,  -- medical certificate (sick leave)
  note        text check (note is null or length(note) <= 500), -- shown to the member
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check (end_date >= start_date)
);
create index if not exists leave_entries_emp_no_idx on public.leave_entries (emp_no, start_date desc);

-- ------------------------------------------------- changes since v1.0
-- Projects set up before vacation leave and JFB numbers get them here;
-- on a new project these change nothing.

-- Vacation leave, and allowances that can be left unset per kind.
alter table public.leave_entitlements
  add column if not exists vac_days numeric(5,1) check (vac_days >= 0);
alter table public.leave_entitlements
  alter column sick_days drop not null, alter column sick_days drop default,
  alter column dept_days drop not null, alter column dept_days drop default;

alter table public.leave_entries drop constraint if exists leave_entries_kind_check;
alter table public.leave_entries add constraint leave_entries_kind_check
  check (kind in ('sick', 'departmental', 'vacation'));

-- JFB numbers. Every new or changed member must match. Members added
-- before this rule keep their old number until it's changed in the app
-- (their leave moves with it); until then their leave can't be changed.
alter table public.employees drop constraint if exists employees_emp_no_check;
alter table public.employees add constraint employees_emp_no_check
  check (emp_no ~ '^JFB[0-9]{3,6}$') not valid;
do $$
begin
  alter table public.employees validate constraint employees_emp_no_check;
exception when check_violation then
  raise notice 'Some employment numbers are not in the JFB format yet. Change them in the app: open the member, then Details.';
end $$;

-- The leave officer(s). Add one with:
--   insert into public.admins (user_id)
--   select id from auth.users where email = 'officer@example.com';
create table if not exists public.admins (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now()
);

-- ------------------------------------------------------- "last updated"
-- Any change to a person's details, allowance or leave moves their
-- employees.updated_at to now, so the member sees when their record last
-- changed (a deleted leave entry included).

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.touch_employee()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op in ('UPDATE', 'DELETE') then
    update public.employees set updated_at = now() where emp_no = old.emp_no;
  end if;
  if tg_op in ('INSERT', 'UPDATE') then
    update public.employees set updated_at = now() where emp_no = new.emp_no;
  end if;
  return null;
end;
$$;

drop trigger if exists employees_touch on public.employees;
create trigger employees_touch before update on public.employees
  for each row execute function public.touch_updated_at();

drop trigger if exists entitlements_touch on public.leave_entitlements;
create trigger entitlements_touch before update on public.leave_entitlements
  for each row execute function public.touch_updated_at();

drop trigger if exists entries_touch on public.leave_entries;
create trigger entries_touch before update on public.leave_entries
  for each row execute function public.touch_updated_at();

drop trigger if exists entitlements_touch_employee on public.leave_entitlements;
create trigger entitlements_touch_employee after insert or update or delete on public.leave_entitlements
  for each row execute function public.touch_employee();

drop trigger if exists entries_touch_employee on public.leave_entries;
create trigger entries_touch_employee after insert or update or delete on public.leave_entries
  for each row execute function public.touch_employee();

-- ------------------------------------------------------------ security

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

alter table public.employees          enable row level security;
alter table public.leave_entitlements enable row level security;
alter table public.leave_entries      enable row level security;
alter table public.admins             enable row level security;
-- admins has no policies: nobody reads or writes it through the API.

drop policy if exists "admin full access" on public.employees;
create policy "admin full access" on public.employees
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin full access" on public.leave_entitlements;
create policy "admin full access" on public.leave_entitlements
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin full access" on public.leave_entries;
create policy "admin full access" on public.leave_entries
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- -------------------------------------------------------------- lookup
-- One person's record by employment number, or null if there's no active
-- member with that number. The only thing the public site can read.
-- Spaces and dashes are ignored, and JFB is added if only digits are sent.

create or replace function public.lookup_leave(p_emp_no text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'emp_no',     e.emp_no,
    'full_name',  e.full_name,
    'rank',       e.rank,
    'station',    e.station,
    'updated_at', e.updated_at,
    'entitlements', coalesce((
      select jsonb_agg(jsonb_build_object(
               'year', t.year, 'sick_days', t.sick_days, 'dept_days', t.dept_days,
               'vac_days', t.vac_days)
             order by t.year desc)
      from public.leave_entitlements t where t.emp_no = e.emp_no), '[]'::jsonb),
    'entries', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', l.id, 'kind', l.kind, 'start_date', l.start_date,
               'end_date', l.end_date, 'days', l.days,
               'certified', l.certified, 'note', l.note)
             order by l.start_date desc)
      from public.leave_entries l where l.emp_no = e.emp_no), '[]'::jsonb)
  )
  from public.employees e,
       lateral (select upper(regexp_replace(coalesce(p_emp_no, ''), '[\s-]', '', 'g')) as v) n
  where e.emp_no = case when n.v ~ '^[0-9]+$' then 'JFB' || n.v else n.v end
    and e.active;
$$;

-- Supabase lets anon and authenticated run new functions by default, so
-- each one is opened only to who needs it.
revoke all on function public.lookup_leave(text) from public, anon, authenticated;
grant execute on function public.lookup_leave(text) to anon, authenticated;
revoke all on function public.is_admin() from public, anon, authenticated;
grant execute on function public.is_admin() to authenticated;
revoke all on function public.touch_employee() from public, anon, authenticated;
revoke all on function public.touch_updated_at() from public, anon, authenticated;
