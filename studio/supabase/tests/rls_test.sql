-- Checks that row-level security and the save rules behave. Each block runs as
-- a signed-in user by setting the role and the user id, as Supabase does.
\set ON_ERROR_STOP on
insert into auth.users (id, phone) values
  ('00000000-0000-0000-0000-00000000000a', '+919800000001'),  -- Asha, will be super admin
  ('00000000-0000-0000-0000-00000000000b', '+919800000002'),  -- Bala, member
  ('00000000-0000-0000-0000-00000000000c', '+919800000003');  -- Chitra, member
update public.profiles set role = 'super_admin' where id = '00000000-0000-0000-0000-00000000000a';

create function pg_temp.as_user(u text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', u, false), set_config('role', 'authenticated', false);
$$;
create function pg_temp.expect_error(stmt text, code text) returns void language plpgsql as $$
begin
  execute stmt;
  raise exception 'FAIL: expected error % from: %', code, stmt;
exception when others then
  if sqlstate <> code then raise exception 'FAIL: got % (%) instead of % from: %', sqlstate, sqlerrm, code, stmt; end if;
end $$;
create function pg_temp.ok(cond boolean, what text) returns void language plpgsql as $$
begin
  if not cond then raise exception 'FAIL: %', what; end if;
  raise notice 'ok - %', what;
end $$;

-- Bala makes a project and saves it twice.
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
insert into public.projects (id, name, doc) values ('11111111-1111-1111-1111-111111111111', 'Flat H903', '{"v":1}');
select pg_temp.ok(public.save_project('11111111-1111-1111-1111-111111111111', '{"v":1,"n":2}', 1) = 2, 'save moves revision 1 to 2');
select pg_temp.ok(public.save_project('11111111-1111-1111-1111-111111111111', '{"v":1,"n":3}', 2, 'H903 final') = 3, 'second save gives revision 3 and renames');
select pg_temp.expect_error($$select public.save_project('11111111-1111-1111-1111-111111111111', '{}', 2)$$, '40001');
select pg_temp.ok(true, 'a save from an out-of-date copy is refused as a conflict');
select pg_temp.ok((select count(*) from public.project_revisions where project_id = '11111111-1111-1111-1111-111111111111') = 3, 'all three revisions are kept');
select pg_temp.ok((select name from public.projects) = 'H903 final', 'rename saved');
select pg_temp.expect_error($$update public.projects set name = 'x'$$, '42501');
select pg_temp.ok(true, 'direct updates are refused; saving goes through save_project');
select pg_temp.expect_error($$update public.profiles set role = 'super_admin' where id = auth.uid()$$, '42501');
select pg_temp.ok(true, 'a member cannot make themself super admin');
update public.profiles set display_name = 'Bala' where id = auth.uid();
select pg_temp.ok((select display_name from public.profiles where id = auth.uid()) = 'Bala', 'a member can change their display name');
select pg_temp.expect_error($$select public.set_user_role('00000000-0000-0000-0000-00000000000b', 'admin')$$, '42501');
select pg_temp.ok(true, 'a member cannot change roles');
select pg_temp.expect_error($$insert into public.projects (name, doc, owner) values ('x', '{}', '00000000-0000-0000-0000-00000000000c')$$, '42501');
select pg_temp.ok(true, 'a member cannot make a project in someone else''s name');

-- Chitra cannot see or save Bala's project.
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select pg_temp.ok((select count(*) from public.projects) = 0, 'another member sees no projects but their own');
select pg_temp.ok((select count(*) from public.project_revisions) = 0, 'another member sees no revisions but their own');
select pg_temp.ok((select count(*) from public.profiles) = 1, 'another member sees only their own profile');
select pg_temp.expect_error($$select public.save_project('11111111-1111-1111-1111-111111111111', '{}', 3)$$, 'P0002');
select pg_temp.ok(true, 'another member cannot save over the project');
delete from public.projects where id = '11111111-1111-1111-1111-111111111111';
reset role;
select pg_temp.ok((select count(*) from public.projects) = 1, 'another member cannot delete it');

-- Asha (super admin) can read for support and change roles; changes are logged.
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok((select count(*) from public.projects) = 1, 'super admin can read all projects');
select pg_temp.expect_error($$select public.save_project('11111111-1111-1111-1111-111111111111', '{}', 3)$$, 'P0002');
select pg_temp.ok(true, 'even the super admin cannot change a user''s plan');
select public.set_user_role('00000000-0000-0000-0000-00000000000c', 'engineer');
select pg_temp.ok((select role::text from public.profiles where id = '00000000-0000-0000-0000-00000000000c') = 'engineer', 'super admin can set a role');
select pg_temp.ok((select count(*) from public.audit_log where action = 'set_role') = 1, 'role changes are logged');
select pg_temp.expect_error($$select public.set_user_role('00000000-0000-0000-0000-00000000000a', 'member')$$, '42501');
select pg_temp.ok(true, 'a super admin cannot lock themself out');

-- Bala trashes the project; it is hidden from saving but kept.
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select public.trash_project('11111111-1111-1111-1111-111111111111');
select pg_temp.expect_error($$select public.save_project('11111111-1111-1111-1111-111111111111', '{}', 3)$$, 'P0002');
select pg_temp.ok(true, 'a trashed project cannot be saved');

-- Signed-out visitors see nothing.
reset role;
select set_config('request.jwt.claim.sub', '', false), set_config('role', 'anon', false);
select pg_temp.expect_error($$select count(*) from public.projects$$, '42501');
select pg_temp.ok(true, 'signed-out visitors cannot read projects');
reset role;
\echo ALL DATABASE CHECKS PASSED
