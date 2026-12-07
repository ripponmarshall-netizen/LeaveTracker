-- Test only: checks the rules in ../schema.sql. Run after stub.sql and
-- schema.sql with ON_ERROR_STOP=1; any failed check stops with an error.
\set ON_ERROR_STOP 1
insert into public.admins (user_id) select id from auth.users where email = 'officer@example.com';

-- The leave officer can add and change records.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
do $$ begin
  assert public.is_admin(), 'officer should be admin';
  insert into public.employees (emp_no, full_name, rank, station) values ('4521', 'Kerry-Ann Brown', 'Firefighter', 'Port Antonio');
  insert into public.leave_entitlements (emp_no, year, sick_days, dept_days) values ('4521', 2026, 10, 20);
  insert into public.leave_entries (emp_no, kind, start_date, end_date, days, certified, note) values
    ('4521', 'sick', '2026-03-05', '2026-03-07', 3, true, 'Flu'),
    ('4521', 'departmental', '2026-07-01', '2026-07-10', 8, false, null);
  assert (select count(*) from public.leave_entries) = 2, 'officer sees entries';
  -- bulk allowance upsert, keeping what's there
  insert into public.leave_entitlements (emp_no, year, sick_days, dept_days) values ('4521', 2026, 1, 1)
    on conflict (emp_no, year) do nothing;
  assert (select sick_days from public.leave_entitlements where emp_no = '4521' and year = 2026) = 10, 'do nothing keeps allowance';
end $$;
commit;

-- The public (anon key) can only look one person up.
begin;
set local role anon;
do $$
declare r jsonb;
begin
  assert (select count(*) from public.employees) = 0, 'anon must not list employees';
  assert (select count(*) from public.leave_entries) = 0, 'anon must not read entries';
  assert (select count(*) from public.leave_entitlements) = 0, 'anon must not read allowances';
  r := public.lookup_leave(' 4521 ');
  assert r ->> 'full_name' = 'Kerry-Ann Brown', 'lookup by number (spaces ignored)';
  assert jsonb_array_length(r -> 'entries') = 2, 'lookup returns entries';
  assert (r -> 'entries' -> 0 ->> 'kind') = 'departmental', 'entries newest first';
  assert (r -> 'entitlements' -> 0 ->> 'sick_days')::numeric = 10, 'lookup returns allowance';
  assert public.lookup_leave('9999') is null, 'unknown number is null';
  assert public.lookup_leave(null) is null, 'null is null';
  begin
    insert into public.employees (emp_no, full_name) values ('1', 'Intruder');
    raise exception 'anon insert should have failed';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.is_admin();
    raise exception 'anon should not run is_admin';
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;

-- Anyone else who signs in can't change anything.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);
do $$
declare n int;
begin
  assert not public.is_admin(), 'other user is not admin';
  assert (select count(*) from public.employees) = 0, 'other user sees nothing';
  update public.employees set full_name = 'x';
  get diagnostics n = row_count;
  assert n = 0, 'other user cannot update';
  begin
    insert into public.leave_entries (emp_no, kind, start_date, end_date, days) values ('4521', 'sick', '2026-01-01', '2026-01-01', 1);
    raise exception 'other user insert should have failed';
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;

-- "Last updated" moves whenever anything about a person changes.
update public.employees set updated_at = '2020-01-01' where emp_no = '4521';
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
delete from public.leave_entries where kind = 'departmental';
commit;
do $$ begin
  assert (select updated_at from public.employees where emp_no = '4521') > '2021-01-01', 'delete moves updated_at';
end $$;
update public.employees set updated_at = '2020-01-01' where emp_no = '4521';
update public.leave_entitlements set sick_days = 12 where emp_no = '4521';
do $$ begin
  assert (select updated_at from public.employees where emp_no = '4521') > '2021-01-01', 'allowance change moves updated_at';
end $$;

-- Renumbering carries leave along; inactive members can't be looked up;
-- deleting a member deletes their leave.
update public.employees set emp_no = '4522' where emp_no = '4521';
do $$ begin
  assert (select count(*) from public.leave_entries where emp_no = '4522') = 1, 'entries follow new number';
  assert (select count(*) from public.leave_entitlements where emp_no = '4522') = 1, 'allowance follows new number';
end $$;
update public.employees set active = false where emp_no = '4522';
do $$ begin
  assert public.lookup_leave('4522') is null, 'inactive member hidden';
end $$;
delete from public.employees where emp_no = '4522';
do $$ begin
  assert (select count(*) from public.leave_entries) = 0, 'entries deleted with member';
  assert (select count(*) from public.leave_entitlements) = 0, 'allowances deleted with member';
end $$;

-- Bad data is refused.
insert into public.employees (emp_no, full_name) values ('77', 'Test');
do $$ begin
  begin
    insert into public.employees (emp_no, full_name) values ('ab c', 'x');
    raise exception 'lowercase/space number should fail';
  exception when check_violation then null;
  end;
  begin
    insert into public.leave_entries (emp_no, kind, start_date, end_date, days) values ('77', 'sick', '2026-03-07', '2026-03-05', 1);
    raise exception 'end before start should fail';
  exception when check_violation then null;
  end;
  begin
    insert into public.leave_entries (emp_no, kind, start_date, end_date, days) values ('77', 'vacation', '2026-03-05', '2026-03-05', 1);
    raise exception 'unknown kind should fail';
  exception when check_violation then null;
  end;
  begin
    insert into public.leave_entries (emp_no, kind, start_date, end_date, days) values ('77', 'sick', '2026-03-05', '2026-03-05', 0);
    raise exception 'zero days should fail';
  exception when check_violation then null;
  end;
end $$;

\echo 'Database rules: all checks passed'
