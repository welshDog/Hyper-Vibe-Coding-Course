-- Lets a signed-in student delete their own account and everything saved with it.
-- Most tables are linked to the account and empty themselves. The rest are done here.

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

  -- Deleting the account would not stop Stripe charging the card, so the plan has to end first.
  -- These are the monthly prices in the stripe-webhook function.
  if exists (
    select 1 from public.users u join public.token_transactions t on t.user_id = u.id
    where u.id = v_id and u.subscription_status = 'active'
      and t.reason ~ 'price_(1TbUjT2LoEeIEPVECfWtHePf|1TbUjl2LoEeIEPVEKKa17fza|1TbUk22LoEeIEPVEB6hpSFZt)'
  ) then
    return jsonb_build_object('error', 'monthly_plan');
  end if;

  -- These hold an email address and are not linked to the account.
  delete from public.waitlist where lower(email) = v_email;
  delete from public.early_access_signups where lower(email) = v_email;
  delete from public.pending_enrollments where lower(email) = v_email;
  delete from public.pending_purchases where lower(email) = v_email;
  -- The friend who invited them keeps their reward, without the email.
  update public.referrals set referred_email = 'deleted-' || id
  where referred_user_id = v_id or lower(referred_email) = v_email;
  update public.mc_missions set user_id = null where user_id = v_id;

  -- An item used on a pet would stop that pet being deleted.
  delete from public.shop_purchases where user_id = v_id;
  delete from auth.users where id = v_id;
  return jsonb_build_object('deleted', true);
end $$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
