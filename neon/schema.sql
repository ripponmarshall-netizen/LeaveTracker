-- Leave Tracker database (Lakebase Postgres on Neon).
-- Run once in the Neon console: SQL Editor → paste this whole file → Run.
-- Safe to run again: it only creates what's missing.
--
-- Nobody reaches these tables from the browser. The API function
-- (neon/api.mjs) is the only way in: it checks who's asking first.

create extension if not exists pgcrypto;

-- One row per member. The employment number is the key: JFB + 5 digits,
-- or ENO + 4 digits for civilian staff.
create table if not exists members (
  emp_no     text primary key check (emp_no ~ '^(JFB[0-9]{5}|ENO[0-9]{4})$'),
  full_name  text not null check (length(btrim(full_name)) between 1 and 120),
  rank       text check (length(rank) <= 60),
  station    text check (length(station) <= 60),
  active     boolean not null default true,
  created_at timestamptz not null default now(),
  -- What members see as "last updated": moved on every change.
  updated_at timestamptz not null default now()
);

-- v2.6: civilian staff's ENO numbers, for a database made before then.
alter table members drop constraint if exists members_emp_no_check;
alter table members add constraint members_emp_no_check check (emp_no ~ '^(JFB[0-9]{5}|ENO[0-9]{4})$');

-- Days allowed per member per year. Null = no allowance of that kind.
create table if not exists entitlements (
  emp_no    text not null references members (emp_no) on update cascade on delete cascade,
  year      int  not null check (year between 2000 and 2100),
  sick_days numeric(4,1) check (sick_days between 0 and 366),
  dept_days numeric(4,1) check (dept_days between 0 and 366),
  primary key (emp_no, year)
);

-- Each spell of leave.
create table if not exists entries (
  id         text primary key,
  emp_no     text not null references members (emp_no) on update cascade on delete cascade,
  kind       text not null check (kind in ('sick', 'departmental')),
  start_date date not null,
  end_date   date not null check (end_date >= start_date),
  days       numeric(4,1) not null check (days > 0 and days <= 366),
  certified  boolean not null default false,
  note       text check (length(note) <= 500)
);
create index if not exists entries_emp_no on entries (emp_no);

-- Each rank's yearly allowance, kept by the officer (logic.js RANKS ids).
create table if not exists rank_allowances (
  rank_id   text primary key,
  sick_days numeric(4,1) check (sick_days between 0 and 366),
  dept_days numeric(4,1) check (dept_days between 0 and 366)
);

-- Everyone who signs in: the leave officer, the Assistant Superintendents
-- and the Superintendent (each with a role, below). Passwords are stored
-- only as bcrypt hashes. Add one (see README): insert into officers
--   (email, pass_hash, role, name) values ('officer@example.com',
--   crypt('a long password', gen_salt('bf', 12)), 'officer', 'Leave officer');
create table if not exists officers (
  id            bigint generated always as identity primary key,
  email         text not null unique check (email = lower(btrim(email))),
  pass_hash     text not null,
  -- Bump to sign the officer out everywhere (changing the password does it).
  token_version int not null default 1,
  created_at    timestamptz not null default now()
);

-- Failed sign-ins, to slow down password guessing.
create table if not exists login_failures (
  email text not null,
  at    timestamptz not null default now()
);
create index if not exists login_failures_email_at on login_failures (email, at);

-- The key the API signs sign-in tokens with. Made here, never leaves the database.
create table if not exists app_secret (
  id  int primary key default 1 check (id = 1),
  key text not null
);
insert into app_secret (key)
  values (encode(gen_random_bytes(32), 'base64'))
  on conflict (id) do nothing;

-- The change log (v2.4): every change an officer makes, who made it, when,
-- whose record and what changed. Written by the API in the same transaction
-- as the change, and never edited. Kept when a member is deleted.
-- Each member gets a fixed id (uid) so their history follows them through a
-- new employment number. The API adds both to an older database by itself.
alter table members add column if not exists uid uuid not null default gen_random_uuid();
create unique index if not exists members_uid on members (uid);
create table if not exists change_log (
  id          bigint generated always as identity primary key,
  at          timestamptz not null default now(),
  officer     text not null,  -- the officer's email
  member_uid  uuid,           -- whose record (null: the rank allowances)
  emp_no      text,           -- their number and name at the time
  member_name text,
  action      text not null,
  summary     text not null
);
create index if not exists change_log_member on change_log (member_uid, id);

-- Each member's place on the nominal roll (v2.6): 1 at the top. The
-- officer's list follows it; members without one come after, A–Z.
-- The API adds it to an older database by itself.
alter table members add column if not exists roll_order int check (roll_order between 1 and 9999);

-- Who signs in (v2.7). Every account in officers has a role:
--   officer  the leave officer: keeps the records
--   asupt    an Assistant Superintendent: grants departmental leave, which
--            waits for the leave officer to approve it (leave_requests)
--   supt     the Superintendent: sees everything, can add remarks (v2.8), and
--            grants departmental leave the same way as an asupt (v4.1)
-- There's no default, so an account added without a role is refused rather
-- than made a leave officer. `name` is how the app shows them
-- ("Asst. Supt. E. Brown"). The API adds all this to an older database itself.
alter table officers add column if not exists role text not null default 'officer'
  check (role in ('officer', 'asupt', 'supt'));
alter table officers alter column role drop default;
alter table officers add column if not exists name text check (length(name) <= 80);

-- Departmental leave granted by an Assistant Superintendent or the
-- Superintendent. It waits here until the leave officer approves it (it then becomes a leave entry,
-- entry_id) or doesn't (reason). Withdrawn: taken back by whoever granted
-- it. Nothing here is on a member's record until it's approved.
create table if not exists leave_requests (
  id            bigint generated always as identity primary key,
  emp_no        text not null references members (emp_no) on update cascade on delete cascade,
  kind          text not null check (kind in ('sick', 'departmental')),
  start_date    date not null,
  end_date      date not null check (end_date >= start_date),
  days          numeric(4,1) not null check (days > 0 and days <= 366),
  note          text check (length(note) <= 500),  -- for the leave officer only
  status        text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'withdrawn')),
  granted_by    bigint references officers (id) on delete set null,
  granted_email text not null,
  granted_name  text,
  granted_at    timestamptz not null default now(),
  decided_by    text,  -- email of whoever approved it, didn't, or withdrew it
  decided_at    timestamptz,
  reason        text check (length(reason) <= 500),
  entry_id      text
);
create index if not exists leave_requests_status on leave_requests (status, granted_at);
create index if not exists leave_requests_by on leave_requests (granted_by, granted_at);
create index if not exists leave_requests_emp on leave_requests (emp_no);

-- Remarks (v2.8): staff comments, never shown to the member. One is on a
-- member's page (no entry_id or request_id), on one spell of leave
-- (entry_id), or on a grant (request_id; approving it fills in entry_id, so
-- it stays with the leave). Only whoever wrote one can delete it. The API
-- adds this to an older database itself.
create table if not exists remarks (
  id           bigint generated always as identity primary key,
  emp_no       text not null references members (emp_no) on update cascade on delete cascade,
  entry_id     text references entries (id) on delete cascade,
  request_id   bigint references leave_requests (id) on delete cascade,
  body         text not null check (length(body) between 1 and 1000),
  author_id    bigint references officers (id) on delete set null,
  author_email text not null,
  author_name  text,
  author_role  text not null check (author_role in ('officer', 'asupt', 'supt')),
  created_at   timestamptz not null default now()
);
create index if not exists remarks_emp on remarks (emp_no, created_at);
create index if not exists remarks_entry on remarks (entry_id);
create index if not exists remarks_request on remarks (request_id);
-- Put back from a backup (v2.10): when. Who wrote it is as the backup says,
-- so the app marks it "restored from a backup".
alter table remarks add column if not exists restored_at timestamptz;

-- A new password signs the officer out on every device.
create or replace function officers_bump_token() returns trigger language plpgsql as $$
begin
  if new.pass_hash is distinct from old.pass_hash then
    new.token_version := old.token_version + 1;
  end if;
  return new;
end $$;
drop trigger if exists officers_bump_token on officers;
create trigger officers_bump_token before update on officers
  for each row execute function officers_bump_token();

-- Only the API reaches the tables (v2.11). Neon can switch on its Data API
-- and Neon Auth for a project, which give the roles `anonymous` and
-- `authenticated` (anyone who signs up there) every table. This takes that
-- away, from tables made later too, and turns row-level security on as a
-- backstop: the API's own role owns the tables, so it isn't affected. The
-- API checks this every time it starts and runs the same thing if needed.
do $$
declare r record; who text;
begin
  for r in select c.relname from pg_class c where c.relnamespace = current_schema()::regnamespace
      and c.relkind in ('r', 'p') and not c.relrowsecurity loop
    execute format('alter table %I enable row level security', r.relname);
  end loop;
  foreach who in array array['anonymous', 'authenticated'] loop
    continue when not exists (select 1 from pg_roles where rolname = who);
    execute format('revoke all on all tables in schema %I from %I', current_schema(), who);
    execute format('revoke all on all sequences in schema %I from %I', current_schema(), who);
    execute format('alter default privileges in schema %I revoke all on tables from %I', current_schema(), who);
    execute format('alter default privileges in schema %I revoke all on sequences from %I', current_schema(), who);
    execute format('alter default privileges in schema %I revoke all on functions from %I', current_schema(), who);
    for r in select p.oid::regprocedure as f from pg_proc p
        where p.pronamespace = current_schema()::regnamespace and p.proowner = current_user::regrole loop
      execute format('revoke all on function %s from %I', r.f, who);
    end loop;
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Optional, for a database made before v2.0 (when vacation leave was tracked).
-- The app no longer reads or shows vacation leave, so the old columns and
-- rows do no harm where they are. To remove them for good, download a backup
-- first (Leave officer → Download), then run these four lines on their own.
-- They can't be undone.
--
-- delete from entries where kind = 'vacation';
-- alter table entries drop constraint if exists entries_kind_check,
--   add constraint entries_kind_check check (kind in ('sick', 'departmental'));
-- alter table entitlements drop column if exists vac_days;
-- alter table rank_allowances drop column if exists vac_days;
