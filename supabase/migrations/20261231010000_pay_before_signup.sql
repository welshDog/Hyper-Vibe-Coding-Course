-- Someone can pay on the Pricing page before they have an account. Their payment
-- was only logged, so after signing up they never got their plan or coins.
-- Now the Stripe webhook keeps the purchase here until they sign up with that email.
--
-- Also replaces apply_pending_enrollments(). The old one wrote to a column that no
-- longer exists, so a waiting row would have stopped the whole sign-up.
-- Apply before deploying the matching stripe-webhook.

begin;

create table if not exists public.pending_purchases (
  payment_ref text primary key,            -- same value for every Stripe message about one payment
  email       text not null check (email = lower(email)),
  price_id    text,
  tier        text,                        -- null: coins or courses only
  tokens      integer not null default 0 check (tokens >= 0),
  course_ids  uuid[] not null default '{}',
  event_id    text not null,
  status      text not null default 'waiting' check (status in ('waiting', 'claimed', 'refunded')),
  created_at  timestamptz not null default now(),
  claimed_at  timestamptz
);
create index if not exists idx_pending_purchases_waiting on public.pending_purchases (email) where status = 'waiting';

-- Only the webhook and the sign-up function touch this.
alter table public.pending_purchases enable row level security;
revoke all on public.pending_purchases from public, anon, authenticated;
grant select, insert, update on public.pending_purchases to service_role;

-- Runs inside sign-up (handle_new_user), so it must never make sign-up fail.
create or replace function public.apply_pending_enrollments(p_email text, p_user_id uuid)
returns integer
language plpgsql security definer set search_path to 'public'
as $$
declare
  v_row   pending_purchases%rowtype;
  v_best  pending_purchases%rowtype;
  v_count integer := 0;
begin
  -- Taken by the webhook too, so a payment landing mid-sign-up is not missed.
  perform pg_advisory_xact_lock(hashtextextended('pending_purchases:' || lower(p_email), 0));

  for v_row in
    select * from pending_purchases
    where email = lower(p_email) and status = 'waiting'
    order by created_at
    for update
  loop
    if v_row.tokens > 0 then
      -- The webhook reads the price back out of this text when a monthly plan ends.
      perform award_tokens(
        p_user_id                  := p_user_id,
        p_amount                   := v_row.tokens,
        p_reason                   := '💰 plan bought before sign-up — Stripe price ' || coalesce(v_row.price_id, 'none'),
        p_stripe_payment_intent_id := v_row.payment_ref,
        p_source_id                := v_row.event_id
      );
    end if;

    insert into enrollments (user_id, course_id)
    select p_user_id, c.id from courses c where c.id = any (v_row.course_ids)
    on conflict (user_id, course_id) do nothing;

    -- Bigger plans give more coins, so coins double as the plan's rank.
    if v_row.tier is not null and (v_best.tier is null or v_row.tokens > v_best.tokens) then
      v_best := v_row;
    end if;
    update pending_purchases set status = 'claimed', claimed_at = now() where payment_ref = v_row.payment_ref;
    v_count := v_count + 1;
  end loop;

  if v_best.tier is not null then
    update users set subscription_tier = v_best.tier, subscription_status = 'active' where id = p_user_id;
  end if;
  return v_count;
exception when others then
  -- Everything above is undone and the purchase stays waiting.
  raise warning 'apply_pending_enrollments failed for user %: %', p_user_id, sqlerrm;
  return 0;
end;
$$;

-- For the webhook: hand over the purchase now if the account turns out to exist.
create or replace function public.claim_pending_purchases(p_email text)
returns integer
language plpgsql security definer set search_path to 'public'
as $$
declare
  v_user uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended('pending_purchases:' || lower(p_email), 0));
  select id into v_user from users where lower(email) = lower(p_email);
  if v_user is null then
    return 0;
  end if;
  return apply_pending_enrollments(p_email, v_user);
end;
$$;

revoke execute on function public.apply_pending_enrollments(text, uuid) from public, anon, authenticated;
revoke execute on function public.claim_pending_purchases(text) from public, anon, authenticated;
grant execute on function public.apply_pending_enrollments(text, uuid) to service_role;
grant execute on function public.claim_pending_purchases(text) to service_role;

commit;
