create table if not exists public.user_profiles (
  auth_user_id uuid primary key references auth.users(id) on delete cascade,
  app_user_id text not null unique,
  email text not null unique,
  full_name text not null,
  account_status text not null default 'active'
    check (account_status in ('active', 'suspended', 'disabled')),
  roles text[] not null default '{}',
  unit_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.app_documents (
  collection_path text not null,
  id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (collection_path, id)
);

create index if not exists app_documents_enrollment_idx
  on public.app_documents ((data ->> 'enrollmentId'))
  where collection_path in (
    'attendance', 'attendance_corrections', 'daily_entries',
    'feedback', 'reports', 'ai_drafts'
  );
create index if not exists app_documents_supervisors_idx
  on public.app_documents using gin ((data -> 'supervisorUserIds'))
  where collection_path = 'enrollments';

create or replace function public.current_app_user_id()
returns text
language sql stable security definer
set search_path = public
as $$
  select app_user_id from user_profiles
  where auth_user_id = auth.uid() and account_status = 'active'
$$;

create or replace function public.current_app_roles()
returns text[]
language sql stable security definer
set search_path = public
as $$
  select roles from user_profiles
  where auth_user_id = auth.uid() and account_status = 'active'
$$;

create or replace function public.is_active_user()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from user_profiles
    where auth_user_id = auth.uid() and account_status = 'active'
  )
$$;

create or replace function public.has_app_role(role_code text)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select coalesce(role_code = any(public.current_app_roles()), false)
$$;

create or replace function public.is_manager()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select public.has_app_role('admin') or public.has_app_role('program_manager')
$$;

create or replace function public.can_read_enrollment(enrollment_id text)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select public.is_active_user() and (
    public.is_manager()
    or public.has_app_role('leader')
    or exists (
      select 1 from app_documents e
      where e.collection_path = 'enrollments'
        and e.id = enrollment_id
        and (
          e.data ->> 'participantUserId' = public.current_app_user_id()
          or coalesce(e.data -> 'supervisorUserIds', '[]'::jsonb)
            ? public.current_app_user_id()
        )
    )
  )
$$;

create or replace function public.can_review_enrollment(enrollment_id text)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select public.is_active_user() and (
    public.is_manager()
    or (
      public.has_app_role('supervisor')
      and exists (
        select 1 from app_documents e
        where e.collection_path = 'enrollments'
          and e.id = enrollment_id
          and coalesce(e.data -> 'supervisorUserIds', '[]'::jsonb)
            ? public.current_app_user_id()
      )
    )
  )
$$;

create or replace function public.can_own_enrollment(enrollment_id text)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select public.is_active_user() and (
    public.is_manager()
    or exists (
      select 1 from app_documents e
      where e.collection_path = 'enrollments'
        and e.id = enrollment_id
        and e.data ->> 'participantUserId' = public.current_app_user_id()
    )
  )
$$;

create or replace function public.can_insert_document(collection_name text, document_data jsonb)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select public.is_active_user() and case
    when collection_name in ('users', 'schools', 'units', 'internship_periods',
      'participants', 'enrollments') then public.is_manager()
    when collection_name = 'attendance' then
      (
        public.can_own_enrollment(document_data ->> 'enrollmentId')
        or public.can_review_enrollment(document_data ->> 'enrollmentId')
      )
      and (
        document_data ->> 'createdBy' = public.current_app_user_id()
        or public.can_review_enrollment(document_data ->> 'enrollmentId')
      )
    when collection_name = 'attendance_corrections' then
      public.can_own_enrollment(document_data ->> 'enrollmentId')
      and document_data ->> 'requestedBy' = public.current_app_user_id()
    when collection_name = 'daily_entries' then
      public.can_own_enrollment(document_data ->> 'enrollmentId')
      or public.can_review_enrollment(document_data ->> 'enrollmentId')
    when collection_name in ('projects') or collection_name like '%/milestones' then true
    when collection_name = 'feedback' then
      public.can_review_enrollment(document_data ->> 'enrollmentId')
      and document_data ->> 'authorId' = public.current_app_user_id()
    when collection_name = 'reports' or collection_name like '%/versions' then
      public.can_review_enrollment(document_data ->> 'enrollmentId')
      and document_data ->> 'createdBy' = public.current_app_user_id()
    when collection_name = 'ai_drafts' then
      public.can_review_enrollment(document_data ->> 'enrollmentId')
      and document_data ->> 'createdBy' = public.current_app_user_id()
    when collection_name = 'audit_logs' then
      document_data ->> 'actorId' = public.current_app_user_id()
    else false
  end
$$;

create or replace function public.can_update_document(collection_name text, document_data jsonb)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select public.is_active_user() and case
    when collection_name in ('users', 'schools', 'units', 'internship_periods',
      'participants', 'enrollments') then public.is_manager()
    when collection_name = 'attendance' then
      public.can_review_enrollment(document_data ->> 'enrollmentId')
      or public.can_own_enrollment(document_data ->> 'enrollmentId')
    when collection_name = 'attendance_corrections' then
      public.can_review_enrollment(document_data ->> 'enrollmentId')
    when collection_name = 'daily_entries' then
      public.can_review_enrollment(document_data ->> 'enrollmentId')
      or (
        public.can_own_enrollment(document_data ->> 'enrollmentId')
        and document_data ->> 'status' in ('draft', 'revision_requested', 'submitted')
      )
    when collection_name in ('projects') or collection_name like '%/milestones' then true
    when collection_name = 'feedback' then
      public.can_review_enrollment(document_data ->> 'enrollmentId')
      or public.can_own_enrollment(document_data ->> 'enrollmentId')
    when collection_name = 'reports' or collection_name like '%/versions' then
      public.can_review_enrollment(document_data ->> 'enrollmentId')
    when collection_name = 'ai_drafts' then
      public.can_review_enrollment(document_data ->> 'enrollmentId')
    else false
  end
$$;

create or replace function public.can_update_existing_document(collection_name text, document_data jsonb)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select public.can_update_document(collection_name, document_data) and case
    when collection_name = 'attendance'
      and not public.can_review_enrollment(document_data ->> 'enrollmentId')
      then document_data -> 'checkOutAt' = 'null'::jsonb
    when collection_name = 'daily_entries'
      and not public.can_review_enrollment(document_data ->> 'enrollmentId')
      then document_data ->> 'status' in ('draft', 'revision_requested')
    else true
  end
$$;

create or replace function public.protect_document_history()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if old.collection_path = 'daily_entries' and exists (
    select 1
    from jsonb_array_elements(coalesce(old.data -> 'revisions', '[]'::jsonb))
      as old_revisions(value)
    where not exists (
      select 1
      from jsonb_array_elements(coalesce(new.data -> 'revisions', '[]'::jsonb))
        as new_revisions(value)
      where new_revisions.value = old_revisions.value
    )
  ) then
    raise exception 'Daily entry revisions cannot be changed or removed';
  end if;

  if old.collection_path = 'reports' and exists (
    select 1
    from jsonb_array_elements(coalesce(old.data -> 'versions', '[]'::jsonb))
      as old_versions(value)
    where not exists (
      select 1
      from jsonb_array_elements(coalesce(new.data -> 'versions', '[]'::jsonb))
        as new_versions(value)
      where new_versions.value ->> 'id' = old_versions.value ->> 'id'
    )
  ) then
    raise exception 'Report versions cannot be removed';
  end if;

  return new;
end;
$$;

drop trigger if exists protect_app_document_history on public.app_documents;
create trigger protect_app_document_history
  before update on public.app_documents
  for each row execute function public.protect_document_history();

alter table public.user_profiles enable row level security;
alter table public.app_documents enable row level security;

revoke all on public.user_profiles, public.app_documents from public, anon, authenticated;
grant select on public.user_profiles to authenticated;
grant select, insert, update on public.app_documents to authenticated;

drop policy if exists "profile read" on public.user_profiles;
create policy "profile read" on public.user_profiles for select
  using (
    auth_user_id = auth.uid()
    or public.is_manager()
    or public.has_app_role('supervisor')
  );

drop policy if exists "document read" on public.app_documents;
create policy "document read" on public.app_documents for select
  using (
    public.is_active_user() and (
      collection_path in ('schools', 'units', 'internship_periods', 'projects')
      or (
        collection_path = 'users'
        and (
          id = public.current_app_user_id()
          or public.is_manager()
          or public.has_app_role('supervisor')
        )
      )
      or (collection_path = 'enrollments' and public.can_read_enrollment(id))
      or (
        collection_path in ('attendance', 'attendance_corrections',
          'daily_entries', 'feedback', 'reports')
        and public.can_read_enrollment(data ->> 'enrollmentId')
      )
      or (
        collection_path = 'ai_drafts'
        and public.can_review_enrollment(data ->> 'enrollmentId')
      )
      or (
        collection_path = 'audit_logs'
        and (public.is_manager() or public.has_app_role('leader'))
      )
    )
  );

drop policy if exists "document insert" on public.app_documents;
create policy "document insert" on public.app_documents for insert
  with check (public.can_insert_document(collection_path, data));

drop policy if exists "document update" on public.app_documents;
create policy "document update" on public.app_documents for update
  using (public.can_update_existing_document(collection_path, data))
  with check (public.can_update_document(collection_path, data));
