drop policy if exists "participant report submission" on public.app_documents;
create policy "participant report submission" on public.app_documents
  for insert to authenticated
  with check (
    collection_path = 'reports'
    and public.has_app_role('participant')
    and public.can_own_enrollment(data ->> 'enrollmentId')
    and data ->> 'createdBy' = public.current_app_user_id()
    and data -> 'versions' -> 0 ->> 'createdBy' = public.current_app_user_id()
    and data -> 'versions' -> 0 ->> 'status' = 'in_review'
  );

drop policy if exists "participant report update" on public.app_documents;
create policy "participant report update" on public.app_documents
  for update to authenticated
  using (
    collection_path = 'reports'
    and public.has_app_role('participant')
    and public.can_own_enrollment(data ->> 'enrollmentId')
  )
  with check (
    collection_path = 'reports'
    and public.has_app_role('participant')
    and public.can_own_enrollment(data ->> 'enrollmentId')
    and data -> 'versions' -> 0 ->> 'createdBy' = public.current_app_user_id()
    and data -> 'versions' -> 0 ->> 'status' = 'in_review'
  );

create or replace function public.protect_document_history()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  old_version_count integer;
  new_version_count integer;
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

  if old.collection_path = 'reports' then
    if exists (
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

    if not public.can_review_enrollment(old.data ->> 'enrollmentId') then
      if exists (
        select 1
        from jsonb_array_elements(coalesce(old.data -> 'versions', '[]'::jsonb))
          as old_versions(value)
        where not exists (
          select 1
          from jsonb_array_elements(coalesce(new.data -> 'versions', '[]'::jsonb))
            as new_versions(value)
          where new_versions.value = old_versions.value
        )
      ) then
        raise exception 'Participants cannot change existing report versions';
      end if;

      old_version_count := jsonb_array_length(coalesce(old.data -> 'versions', '[]'::jsonb));
      new_version_count := jsonb_array_length(coalesce(new.data -> 'versions', '[]'::jsonb));
      if new_version_count <> old_version_count + 1 then
        raise exception 'Participants may only submit one report version at a time';
      end if;

      if not exists (
        select 1
        from jsonb_array_elements(coalesce(new.data -> 'versions', '[]'::jsonb))
          as new_versions(value)
        where not exists (
          select 1
          from jsonb_array_elements(coalesce(old.data -> 'versions', '[]'::jsonb))
            as old_versions(value)
          where old_versions.value ->> 'id' = new_versions.value ->> 'id'
        )
          and new_versions.value ->> 'createdBy' = public.current_app_user_id()
          and new_versions.value ->> 'status' = 'in_review'
          and new_versions.value ->> 'versionNumber' = (old_version_count + 1)::text
      ) then
        raise exception 'New participant report versions must be submitted for review';
      end if;
    end if;
  end if;

  return new;
end;
$$;
