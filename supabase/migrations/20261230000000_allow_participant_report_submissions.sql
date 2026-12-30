drop policy if exists "participant report submission" on public.app_documents;

create policy "participant report submission" on public.app_documents
  for insert to authenticated
  with check (
    collection_path = 'reports'
    and public.has_app_role('participant')
    and public.can_own_enrollment(data ->> 'enrollmentId')
    and data ->> 'createdBy' = public.current_app_user_id()
  );
