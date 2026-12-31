-- Every pet chat message costs a little money, so there is a daily limit:
-- 30 for each student, and 500 for the whole site. It starts again at midnight, UK time.

create table if not exists public.pet_chat_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  used int not null default 1,
  primary key (user_id, day)
);
create index if not exists pet_chat_usage_day on public.pet_chat_usage (day);
alter table public.pet_chat_usage enable row level security;
-- Only the function below may touch it.
revoke all on public.pet_chat_usage from public, anon, authenticated;

-- Counts one message. True if it may be sent.
create or replace function public.use_pet_chat()
returns boolean
language plpgsql security definer set search_path to ''
as $$
declare
  v_id uuid := auth.uid();
  v_day date := (now() at time zone 'Europe/London')::date;
begin
  if v_id is null then
    return false;
  end if;
  if (select coalesce(sum(used), 0) from public.pet_chat_usage where day = v_day) >= 500 then
    return false;
  end if;
  delete from public.pet_chat_usage where user_id = v_id and day < v_day;
  insert into public.pet_chat_usage as p (user_id, day) values (v_id, v_day)
  on conflict (user_id, day) do update set used = p.used + 1 where p.used < 30;
  return found;
end $$;

revoke all on function public.use_pet_chat() from public, anon;
grant execute on function public.use_pet_chat() to authenticated;
