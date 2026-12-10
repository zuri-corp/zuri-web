begin;
-- Provider-reported credits are distinct from conservative reservations. No
-- search text, page content, URLs or provider credentials are retained here.
create table if not exists public.zuri_research_credit_ledger (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 usage_date date not null default ((now() at time zone 'UTC')::date),
 operation text not null check (operation in ('search','extract','crawl')),
 status text not null default 'reserved' check (status in ('reserved','succeeded','unknown')),
 reserved_credits integer not null check (reserved_credits between 1 and 10),
 provider_credits numeric check (provider_credits is null or provider_credits between 0 and 1000),
 created_at timestamptz not null default now(),
 settled_at timestamptz
);
alter table public.zuri_research_credit_ledger enable row level security;
revoke all on public.zuri_research_credit_ledger from public,anon,authenticated;

-- Callable only using the server-side service role after verifying the user.
create or replace function public.zuri_research_reserve(actor uuid, operation_name text) returns uuid
language plpgsql security definer set search_path='' as $$
declare day_utc date:=(now() at time zone 'UTC')::date; needed integer; result uuid; total numeric;
begin
 if actor is null or not zuri_internal.active_user(actor) then raise exception 'Verified account required' using errcode='42501'; end if;
 needed:=case operation_name when 'search' then 1 when 'extract' then 1 when 'crawl' then 3 else null end;
 if needed is null then raise exception 'Invalid operation' using errcode='22023';end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('zuri-research-ledger:'||day_utc::text));
 if (select count(*) from public.zuri_research_credit_ledger where owner_id=actor and usage_date=day_utc)>=10 then raise exception 'Daily request limit reached' using errcode='P0001';end if;
 select coalesce(sum(coalesce(provider_credits,reserved_credits)),0) into total from public.zuri_research_credit_ledger where usage_date=day_utc;
 if total+needed>20 then raise exception 'Daily research budget reached' using errcode='P0001';end if;
 insert into public.zuri_research_credit_ledger(owner_id,usage_date,operation,reserved_credits) values(actor,day_utc,operation_name,needed) returning id into result;
 return result;
end $$;
revoke all on function public.zuri_research_reserve(uuid,text) from public,anon,authenticated;
grant execute on function public.zuri_research_reserve(uuid,text) to service_role;

create or replace function public.zuri_research_settle(reservation uuid, credits numeric, outcome text) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if outcome not in ('succeeded','unknown') or (credits is not null and (credits<0 or credits>1000)) or (outcome='succeeded' and credits is null) or (outcome='unknown' and credits is not null) then raise exception 'Invalid usage' using errcode='22023';end if;
 update public.zuri_research_credit_ledger set status=outcome,provider_credits=credits,settled_at=now() where id=reservation and status='reserved';
 return found;
end $$;
revoke all on function public.zuri_research_settle(uuid,numeric,text) from public,anon,authenticated;
grant execute on function public.zuri_research_settle(uuid,numeric,text) to service_role;

-- The signed-in user sees only their own aggregate. Unknown requests remain
-- reserved rather than claiming a charge that the provider has not reported.
create or replace function public.zuri_research_usage() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=auth.uid(); day_utc date:=(now() at time zone 'UTC')::date; result jsonb;
begin
 if actor is null or not zuri_internal.active_user(actor) then raise exception 'Verified account required' using errcode='42501';end if;
 select jsonb_build_object('date',day_utc,'requests',count(*),'confirmedCredits',coalesce(sum(provider_credits),0),'unconfirmedRequests',count(*) filter(where provider_credits is null),'unconfirmedReservedCredits',coalesce(sum(reserved_credits) filter(where provider_credits is null),0)) into result from public.zuri_research_credit_ledger where owner_id=actor and usage_date=day_utc;
 return result;
end $$;
revoke all on function public.zuri_research_usage() from public,anon;
grant execute on function public.zuri_research_usage() to authenticated;
commit;
