-- Phase 0 foundation: profiles with roles, projects with saved revisions, audit log.
-- Every table has row-level security on. Users reach only their own rows;
-- admins can read for support; only a super admin can change roles.

create extension if not exists pgcrypto;

create type public.app_role as enum ('member', 'professional', 'engineer', 'admin', 'super_admin');

-- ---------- profiles ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 80),
  phone text,
  email text,
  role public.app_role not null default 'member',
  created_at timestamptz not null default now()
);

-- A profile is made for every new sign-in account.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, phone, email) values (new.id, new.phone, new.email);
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.current_role_is(variadic roles public.app_role[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = any (roles));
$$;

alter table public.profiles enable row level security;

create policy "read own profile, admins read all" on public.profiles for select
  using (id = auth.uid() or public.current_role_is('admin', 'super_admin'));

create policy "edit own profile" on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());

-- Users may change only their display name. The role column is not theirs to edit.
revoke update on public.profiles from authenticated, anon;
grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;

-- ---------- audit log ----------
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor uuid references auth.users (id) on delete set null,
  action text not null,
  target text,
  details jsonb not null default '{}',
  at timestamptz not null default now()
);

alter table public.audit_log enable row level security;
create policy "admins read the audit log" on public.audit_log for select
  using (public.current_role_is('admin', 'super_admin'));
grant select on public.audit_log to authenticated;

-- Only a super admin can change someone's role, and each change is logged.
create function public.set_user_role(target uuid, new_role public.app_role) returns void
language plpgsql security definer set search_path = public as $$
declare old_role public.app_role;
begin
  if not public.current_role_is('super_admin') then
    raise exception 'only a super admin can change roles' using errcode = '42501';
  end if;
  if target = auth.uid() and new_role <> 'super_admin' then
    raise exception 'a super admin cannot remove their own super admin role' using errcode = '42501';
  end if;
  select role into old_role from public.profiles where id = target for update;
  if not found then raise exception 'no such user' using errcode = 'P0002'; end if;
  update public.profiles set role = new_role where id = target;
  insert into public.audit_log (actor, action, target, details)
    values (auth.uid(), 'set_role', target::text, jsonb_build_object('from', old_role, 'to', new_role));
end $$;

revoke execute on function public.set_user_role(uuid, public.app_role) from public, anon;
grant execute on function public.set_user_role(uuid, public.app_role) to authenticated;

-- ---------- projects ----------
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  doc jsonb not null,
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint doc_size check (pg_column_size(doc) < 5000000)
);

create index projects_owner_idx on public.projects (owner, updated_at desc) where deleted_at is null;

-- Every save is kept, so a plan can be taken back to any earlier version.
create table public.project_revisions (
  project_id uuid not null references public.projects (id) on delete cascade,
  revision integer not null,
  doc jsonb not null,
  saved_by uuid references auth.users (id) on delete set null,
  saved_at timestamptz not null default now(),
  primary key (project_id, revision)
);

alter table public.projects enable row level security;
alter table public.project_revisions enable row level security;

create policy "owners read their projects, admins read all" on public.projects for select
  using (owner = auth.uid() or public.current_role_is('admin', 'super_admin'));
create policy "owners create projects" on public.projects for insert
  with check (owner = auth.uid() and revision = 1);
create policy "owners delete their projects" on public.projects for delete
  using (owner = auth.uid());

create policy "owners read their revisions, admins read all" on public.project_revisions for select
  using (exists (select 1 from public.projects p where p.id = project_id
                 and (p.owner = auth.uid() or public.current_role_is('admin', 'super_admin'))));

grant select, insert, delete on public.projects to authenticated;
grant select on public.project_revisions to authenticated;

-- The first revision is stored when a project is made.
create function public.first_revision() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.project_revisions (project_id, revision, doc, saved_by)
    values (new.id, new.revision, new.doc, auth.uid());
  return new;
end $$;

create trigger on_project_created after insert on public.projects
  for each row execute function public.first_revision();

-- Save a plan. Fails with a conflict if someone saved since base_revision,
-- so two devices never overwrite each other silently. Returns the new revision.
create function public.save_project(project uuid, new_doc jsonb, base_revision integer, new_name text default null)
returns integer
language plpgsql security definer set search_path = public as $$
declare cur public.projects;
begin
  select * into cur from public.projects where id = project for update;
  if not found or cur.owner <> auth.uid() or cur.deleted_at is not null then
    raise exception 'project not found' using errcode = 'P0002';
  end if;
  if cur.revision <> base_revision then
    raise exception 'conflict: this plan was saved elsewhere (revision %)', cur.revision using errcode = '40001';
  end if;
  update public.projects
     set doc = new_doc, revision = cur.revision + 1, updated_at = now(),
         name = coalesce(nullif(btrim(new_name), ''), cur.name)
   where id = project;
  insert into public.project_revisions (project_id, revision, doc, saved_by)
    values (project, cur.revision + 1, new_doc, auth.uid());
  return cur.revision + 1;
end $$;

revoke execute on function public.save_project(uuid, jsonb, integer, text) from public, anon;
grant execute on function public.save_project(uuid, jsonb, integer, text) to authenticated;

-- Soft delete, so a mistake can be undone by support for 30 days.
create function public.trash_project(project uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.projects set deleted_at = now() where id = project and owner = auth.uid() and deleted_at is null;
  if not found then raise exception 'project not found' using errcode = 'P0002'; end if;
end $$;

revoke execute on function public.trash_project(uuid) from public, anon;
grant execute on function public.trash_project(uuid) to authenticated;
