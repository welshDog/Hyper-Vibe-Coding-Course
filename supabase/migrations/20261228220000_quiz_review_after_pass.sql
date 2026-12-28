-- After a student has passed a lesson, tell them which answers were wrong and why.
-- Answers come from the browser because they are not stored. Nobody can use this to
-- cheat: it returns nothing until the caller has a completion for that lesson.
create or replace function public.get_quiz_review(p_module_id uuid, p_answers jsonb)
returns jsonb
language sql
stable
security definer
set search_path to ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', q.value->>'id',
           'prompt', q.value->>'prompt',
           'your_answer', c.choices->>(case when p_answers->>(q.value->>'id') ~ '^\d{1,3}$' then (p_answers->>(q.value->>'id'))::int end),
           'right_answer', c.choices->>((q.value->>'answer_index')::int),
           'explanation', q.value->>'explanation'
         ) order by q.ordinality), '[]'::jsonb)
  from (
    select payload from public.hv_quizzes
    where module_id = p_module_id
    order by version desc
    limit 1
  ) quiz
  cross join lateral jsonb_array_elements(quiz.payload->'questions') with ordinality as q(value, ordinality)
  cross join lateral (select coalesce(q.value->'choices', '["True", "False"]'::jsonb) as choices) c
  where nullif(q.value->>'answer_index', '') is not null
    and (p_answers->>(q.value->>'id')) is distinct from (q.value->>'answer_index')
    and exists (
      select 1 from public.module_completions mc
      where mc.user_id = auth.uid() and mc.module_id = p_module_id
    );
$$;

-- Supabase grants new functions to anon directly, so revoking from public alone is not enough.
revoke all on function public.get_quiz_review(uuid, jsonb) from public, anon;
grant execute on function public.get_quiz_review(uuid, jsonb) to authenticated;
