create table if not exists public.ai_intake_usage (
    request_id uuid primary key,
    ip_hash text not null,
    created_at timestamptz not null default now(),
    accounted_cost_micros integer not null
        check (accounted_cost_micros >= 0)
);

create index if not exists ai_intake_usage_created_at_idx
    on public.ai_intake_usage (created_at);

create index if not exists ai_intake_usage_ip_idx
    on public.ai_intake_usage (ip_hash, created_at);

alter table public.ai_intake_usage
    enable row level security;

revoke all on table public.ai_intake_usage
    from public, anon, authenticated;

grant select, insert, update
    on table public.ai_intake_usage
    to service_role;


-- Atomically check rate limits and reserve budget.
create or replace function public.reserve_ai_intake(
    p_request_id uuid,
    p_ip_hash text
)
returns text
language plpgsql
set search_path = ''
as $$
declare
    v_now timestamptz;
    v_recent_requests integer;
    v_used_budget bigint;

    -- $2 maximum in a rolling 24-hour window.
    v_daily_budget constant integer := 2000000;

    -- $0.60 reserved before each OpenAI request.
    v_reservation constant integer := 600000;
begin
    -- Serialize reservations across concurrent requests.
    perform pg_advisory_xact_lock(356231, 1);

    v_now := clock_timestamp();

    select count(*)
    into v_recent_requests
    from public.ai_intake_usage
    where ip_hash = p_ip_hash
      and created_at > v_now - interval '1 minute';

    if v_recent_requests >= 5 then
        return 'rate_limited';
    end if;

    select coalesce(sum(accounted_cost_micros), 0)
    into v_used_budget
    from public.ai_intake_usage
    where created_at > v_now - interval '24 hours';

    if v_used_budget + v_reservation > v_daily_budget then
        return 'budget_exhausted';
    end if;

    insert into public.ai_intake_usage (
        request_id,
        ip_hash,
        created_at,
        accounted_cost_micros
    )
    values (
        p_request_id,
        p_ip_hash,
        v_now,
        v_reservation
    );

    return 'allowed';
end;
$$;


-- Reduce the reservation after successful usage.
create or replace function public.settle_ai_intake(
    p_request_id uuid,
    p_cost_micros integer
)
returns void
language plpgsql
set search_path = ''
as $$
begin
    update public.ai_intake_usage
    set accounted_cost_micros = p_cost_micros
    where request_id = p_request_id
      and p_cost_micros >= 0
      and p_cost_micros <= accounted_cost_micros;
end;
$$;


-- Only the server-side service role can call these functions.
revoke all on function public.reserve_ai_intake(uuid, text)
    from public, anon, authenticated;

revoke all on function public.settle_ai_intake(uuid, integer)
    from public, anon, authenticated;

grant execute on function public.reserve_ai_intake(uuid, text)
    to service_role;

grant execute on function public.settle_ai_intake(uuid, integer)
    to service_role;