-- Students could add an enrolment that was already 100% finished, or tick lessons in
-- lesson_progress. Triggers on both tables pay coins (500 a course, 10 a lesson) and
-- issue a certificate. They could also enrol in a paid course without paying.
-- Now a student can only enrol themselves in a free course, and only by naming it:
-- progress and status always start at their defaults. Paid enrolments come from the
-- Stripe webhook (service role) and apply_pending_enrollments(), which are unaffected.
begin;

drop policy if exists "Users can create their own enrollments" on public.enrollments;
drop policy if exists "Users can insert their own enrollments" on public.enrollments;
drop policy if exists "Students can join free courses" on public.enrollments;
create policy "Students can join free courses" on public.enrollments
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.courses c
      where c.id = course_id and c.price_pence = 0 and c.is_active
    )
  );

drop policy if exists "Users can insert their own lesson progress" on public.lesson_progress;
drop policy if exists "Users can update their own lesson progress" on public.lesson_progress;

revoke insert, update, delete, truncate, references, trigger
  on public.enrollments, public.lesson_progress
  from public, anon, authenticated;
grant insert (user_id, course_id) on public.enrollments to authenticated;

commit;
