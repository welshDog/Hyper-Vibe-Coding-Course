-- Closes four gaps in 20261231040000 and 20261231050000.

create or replace function public.delete_my_account()
returns jsonb
language plpgsql security definer set search_path to ''
as $$
declare
  v_id uuid := auth.uid();
  v_email text;
begin
  select lower(email) into v_email from auth.users where id = v_id for update;
  if not found then
    return jsonb_build_object('error', 'unauthorized');
  end if;

  if exists (select 1 from public.users where id = v_id and role = 'admin') then
    return jsonb_build_object('error', 'admin');
  end if;

  -- Deleting the account would not stop Stripe charging the card, so a monthly plan has to end first.
  -- A running plan pays every month. 45 days also covers Stripe retrying a failed card.
  -- The plan's status can't be used: refunds and one-off plans change it too.
  -- These are the monthly prices in the stripe-webhook function.
  if exists (
    select 1 from public.token_transactions
    where user_id = v_id and created_at > now() - interval '45 days'
      and reason ~ 'price_(1TbUjT2LoEeIEPVECfWtHePf|1TbUjl2LoEeIEPVEKKa17fza|1TbUk22LoEeIEPVEB6hpSFZt)'
  ) then
    return jsonb_build_object('error', 'monthly_plan');
  end if;

  -- These hold an email address and are not always linked to the account.
  delete from public.waitlist where lower(email) = v_email;
  delete from public.early_access_signups where lower(email) = v_email;
  delete from public.pending_enrollments where lower(email) = v_email;
  delete from public.pending_purchases where lower(email) = v_email;
  delete from public.payments where lower(user_email) = v_email;
  -- The friend who invited them keeps their reward, without the email.
  update public.referrals set referred_email = 'deleted-' || id
  where referred_user_id = v_id or lower(referred_email) = v_email;
  update public.mc_missions set user_id = null where user_id = v_id;

  -- An item used on a pet would stop that pet being deleted.
  delete from public.shop_purchases where user_id = v_id;
  delete from auth.users where id = v_id;
  return jsonb_build_object('deleted', true);
end $$;

-- The site's own count, so deleting an account doesn't hand its messages back,
-- and two people chatting at once can't both take the last one.
create table if not exists public.pet_chat_days (
  day date primary key,
  used int not null default 1
);
alter table public.pet_chat_days enable row level security;
revoke all on public.pet_chat_days from public, anon, authenticated;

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
  delete from public.pet_chat_usage where user_id = v_id and day < v_day;
  insert into public.pet_chat_usage as p (user_id, day) values (v_id, v_day)
  on conflict (user_id, day) do update set used = p.used + 1 where p.used < 30;
  if not found then
    return false;
  end if;
  insert into public.pet_chat_days as d (day) values (v_day)
  on conflict (day) do update set used = d.used + 1 where d.used < 500;
  return found;
end $$;

drop index if exists public.pet_chat_usage_day;
