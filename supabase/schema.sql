-- Taskora database setup for Supabase
-- Run this entire file in Supabase Dashboard -> SQL Editor.

create extension if not exists "pgcrypto";

create type public.project_role as enum ('admin', 'manager', 'member');
create type public.task_priority as enum ('high', 'medium', 'low');
create type public.task_status as enum ('todo', 'progress', 'completed');

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  role text not null default 'member',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  start_date date,
  end_date date,
  owner_id uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create or replace function public.set_project_owner()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'You must be signed in to create a project';
  end if;

  new.owner_id := auth.uid();
  return new;
end;
$$;

drop trigger if exists set_project_owner_before_insert on public.projects;
create trigger set_project_owner_before_insert
before insert on public.projects
for each row execute function public.set_project_owner();

create table if not exists public.project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.project_role not null default 'member',
  invited_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique(project_id, user_id)
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  description text,
  assignee_id uuid references public.profiles(id) on delete set null,
  priority public.task_priority not null default 'medium',
  status public.task_status not null default 'todo',
  due_date date,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete cascade,
  type text not null,
  title text not null,
  message text,
  is_read boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.attachments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete cascade,
  uploader_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  storage_path text not null unique,
  file_type text,
  file_size bigint,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_projects_owner_id on public.projects(owner_id);
create index if not exists idx_project_members_project_id on public.project_members(project_id);
create index if not exists idx_project_members_user_id on public.project_members(user_id);
create index if not exists idx_tasks_project_id on public.tasks(project_id);
create index if not exists idx_tasks_assignee_id on public.tasks(assignee_id);
create index if not exists idx_tasks_status on public.tasks(status);
create index if not exists idx_tasks_due_date on public.tasks(due_date);
create index if not exists idx_messages_project_id on public.messages(project_id);
create index if not exists idx_notifications_user_id on public.notifications(user_id);
create index if not exists idx_notifications_is_read on public.notifications(is_read);
create index if not exists idx_attachments_project_id on public.attachments(project_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists set_projects_updated_at on public.projects;
create trigger set_projects_updated_at before update on public.projects
for each row execute function public.set_updated_at();

drop trigger if exists set_project_members_updated_at on public.project_members;
create trigger set_project_members_updated_at before update on public.project_members
for each row execute function public.set_updated_at();

drop trigger if exists set_tasks_updated_at on public.tasks;
create trigger set_tasks_updated_at before update on public.tasks
for each row execute function public.set_updated_at();

drop trigger if exists set_messages_updated_at on public.messages;
create trigger set_messages_updated_at before update on public.messages
for each row execute function public.set_updated_at();

create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.role is distinct from old.role then
    raise exception 'Only a database administrator can change a profile role';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_role_trigger on public.profiles;
create trigger protect_profile_role_trigger
before update on public.profiles
for each row execute function public.protect_profile_role();

create or replace function public.enforce_task_member_update()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if public.project_role_for(old.project_id) = 'member' then
    if
      new.title is distinct from old.title
      or new.description is distinct from old.description
      or new.assignee_id is distinct from old.assignee_id
      or new.priority is distinct from old.priority
      or new.due_date is distinct from old.due_date
      or new.project_id is distinct from old.project_id
      or new.created_by is distinct from old.created_by
    then
      raise exception 'Members may only update task status';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_task_member_update_trigger on public.tasks;
create trigger enforce_task_member_update_trigger
before update on public.tasks
for each row execute function public.enforce_task_member_update();

create or replace function public.notify_task_assignment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  project_name text;
begin
  if new.assignee_id is not null
    and (tg_op = 'insert' or new.assignee_id is distinct from old.assignee_id)
  then
    select name into project_name
    from public.projects
    where id = new.project_id;

    insert into public.notifications(
      user_id,
      project_id,
      task_id,
      type,
      title,
      message
    )
    values (
      new.assignee_id,
      new.project_id,
      new.id,
      'task_assignment',
      'New task assigned',
      'You were assigned to "' || new.title || '" in ' || coalesce(project_name, 'your project') || '.'
    );
  end if;

  if tg_op = 'update'
    and new.status = 'completed'
    and old.status is distinct from 'completed'
  then
    insert into public.notifications(
      user_id,
      project_id,
      task_id,
      type,
      title,
      message
    )
    values (
      new.created_by,
      new.project_id,
      new.id,
      'task_completed',
      'Task completed',
      '"' || new.title || '" was marked as completed.'
    );
  end if;

  return new;
end;
$$;

drop trigger if exists notify_task_assignment_trigger on public.tasks;
create trigger notify_task_assignment_trigger
after insert or update of assignee_id, status on public.tasks
for each row execute function public.notify_task_assignment();

create or replace function public.notify_team_invitation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  project_name text;
begin
  select name into project_name
  from public.projects
  where id = new.project_id;

  insert into public.notifications(
    user_id,
    project_id,
    type,
    title,
    message
  )
  values (
    new.user_id,
    new.project_id,
    'team_invitation',
    'Project invitation',
    'You were added to "' || coalesce(project_name, 'a project') || '" as ' || new.role::text || '.'
  );
  return new;
end;
$$;

drop trigger if exists notify_team_invitation_trigger on public.project_members;
create trigger notify_team_invitation_trigger
after insert on public.project_members
for each row execute function public.notify_team_invitation();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles(id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.email),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do update
  set
    email = excluded.email,
    full_name = excluded.full_name,
    avatar_url = excluded.avatar_url;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.is_project_member(project_uuid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    exists (
      select 1
      from public.projects p
      where p.id = project_uuid
        and p.owner_id = auth.uid()
    )
    or exists (
      select 1
      from public.project_members pm
      where pm.project_id = project_uuid
        and pm.user_id = auth.uid()
    );
$$;

create or replace function public.project_role_for(project_uuid uuid)
returns public.project_role
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when exists (
      select 1 from public.projects p
      where p.id = project_uuid and p.owner_id = auth.uid()
    ) then 'admin'::public.project_role
    else (
      select pm.role
      from public.project_members pm
      where pm.project_id = project_uuid
        and pm.user_id = auth.uid()
      limit 1
    )
  end;
$$;

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.tasks enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;
alter table public.attachments enable row level security;

drop policy if exists "profiles_read_authenticated" on public.profiles;
create policy "profiles_read_authenticated"
on public.profiles for select
to authenticated
using (true);

drop policy if exists "profiles_update_self" on public.profiles;
create policy "profiles_update_self"
on public.profiles for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid());

drop policy if exists "projects_select_members" on public.projects;
create policy "projects_select_members"
on public.projects for select
to authenticated
using (owner_id = auth.uid() or public.is_project_member(id));

drop policy if exists "projects_insert_owner" on public.projects;
create policy "projects_insert_owner"
on public.projects for insert
to authenticated
with check (owner_id = auth.uid());

drop policy if exists "projects_update_managers" on public.projects;
create policy "projects_update_managers"
on public.projects for update
to authenticated
using (
  owner_id = auth.uid()
  or public.project_role_for(id) in ('admin', 'manager')
)
with check (
  owner_id = auth.uid()
  or public.project_role_for(id) in ('admin', 'manager')
);

drop policy if exists "projects_delete_owner" on public.projects;
create policy "projects_delete_owner"
on public.projects for delete
to authenticated
using (owner_id = auth.uid());

drop policy if exists "project_members_select_members" on public.project_members;
create policy "project_members_select_members"
on public.project_members for select
to authenticated
using (public.is_project_member(project_id));

drop policy if exists "project_members_insert_managers" on public.project_members;
create policy "project_members_insert_managers"
on public.project_members for insert
to authenticated
with check (
  public.project_role_for(project_id) in ('admin', 'manager')
);

drop policy if exists "project_members_update_managers" on public.project_members;
create policy "project_members_update_managers"
on public.project_members for update
to authenticated
using (public.project_role_for(project_id) in ('admin', 'manager'))
with check (public.project_role_for(project_id) in ('admin', 'manager'));

drop policy if exists "project_members_delete_managers" on public.project_members;
create policy "project_members_delete_managers"
on public.project_members for delete
to authenticated
using (public.project_role_for(project_id) in ('admin', 'manager'));

drop policy if exists "tasks_select_members" on public.tasks;
create policy "tasks_select_members"
on public.tasks for select
to authenticated
using (public.is_project_member(project_id));

drop policy if exists "tasks_insert_managers" on public.tasks;
create policy "tasks_insert_managers"
on public.tasks for insert
to authenticated
with check (
  created_by = auth.uid()
  and public.project_role_for(project_id) in ('admin', 'manager')
);

drop policy if exists "tasks_update_managers_or_assignee" on public.tasks;
create policy "tasks_update_managers_or_assignee"
on public.tasks for update
to authenticated
using (
  public.project_role_for(project_id) in ('admin', 'manager')
  or assignee_id = auth.uid()
)
with check (
  public.project_role_for(project_id) in ('admin', 'manager')
  or assignee_id = auth.uid()
);

drop policy if exists "tasks_delete_managers" on public.tasks;
create policy "tasks_delete_managers"
on public.tasks for delete
to authenticated
using (public.project_role_for(project_id) in ('admin', 'manager'));

drop policy if exists "messages_select_members" on public.messages;
create policy "messages_select_members"
on public.messages for select
to authenticated
using (public.is_project_member(project_id));

drop policy if exists "messages_insert_members" on public.messages;
create policy "messages_insert_members"
on public.messages for insert
to authenticated
with check (
  sender_id = auth.uid()
  and public.is_project_member(project_id)
);

drop policy if exists "notifications_select_self" on public.notifications;
create policy "notifications_select_self"
on public.notifications for select
to authenticated
using (user_id = auth.uid());

drop policy if exists "notifications_update_self" on public.notifications;
create policy "notifications_update_self"
on public.notifications for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "attachments_select_members" on public.attachments;
create policy "attachments_select_members"
on public.attachments for select
to authenticated
using (public.is_project_member(project_id));

drop policy if exists "attachments_insert_members" on public.attachments;
create policy "attachments_insert_members"
on public.attachments for insert
to authenticated
with check (
  uploader_id = auth.uid()
  and public.is_project_member(project_id)
);

drop policy if exists "attachments_delete_uploader_or_managers" on public.attachments;
create policy "attachments_delete_uploader_or_managers"
on public.attachments for delete
to authenticated
using (
  uploader_id = auth.uid()
  or public.project_role_for(project_id) in ('admin', 'manager')
);

insert into storage.buckets (id, name, public)
values ('project-files', 'project-files', false)
on conflict (id) do update set public = false;

drop policy if exists "project_files_select_members" on storage.objects;
create policy "project_files_select_members"
on storage.objects for select
to authenticated
using (
  bucket_id = 'project-files'
  and public.is_project_member(
    (storage.foldername(name))[1]::uuid
  )
);

drop policy if exists "project_files_insert_members" on storage.objects;
create policy "project_files_insert_members"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'project-files'
  and public.is_project_member(
    (storage.foldername(name))[1]::uuid
  )
);

drop policy if exists "project_files_delete_uploader_or_managers" on storage.objects;
create policy "project_files_delete_uploader_or_managers"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'project-files'
  and (
    owner_id::text = auth.uid()::text
    or public.project_role_for(
      (storage.foldername(name))[1]::uuid
    ) in ('admin', 'manager')
  )
);

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'projects',
    'project_members',
    'tasks',
    'messages',
    'notifications',
    'attachments'
  ]
  loop
    execute format(
      'alter table public.%I replica identity full',
      table_name
    );

    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = table_name
    ) then
      execute format(
        'alter publication supabase_realtime add table public.%I',
        table_name
      );
    end if;
  end loop;
end;
$$;
