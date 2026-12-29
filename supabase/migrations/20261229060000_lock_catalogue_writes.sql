-- Anyone signed in could add a course by naming themselves as its instructor, then
-- add lessons to it, and it would show in the public catalogue. No course has an
-- instructor and the site never writes to these tables, so only admins may now.
-- Reading is unchanged. Migrations and the service role are unaffected.
begin;

drop policy if exists "Instructors can manage their own courses" on public.courses;
drop policy if exists "Admins can manage courses" on public.courses;
create policy "Admins can manage courses" on public.courses
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Instructors can manage their course lessons" on public.lessons;
drop policy if exists "Admins can manage lessons" on public.lessons;
create policy "Admins can manage lessons" on public.lessons
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

revoke insert, update, delete, truncate, references, trigger
  on public.courses, public.lessons from public, anon;
revoke truncate, references, trigger
  on public.courses, public.lessons from authenticated;

commit;
