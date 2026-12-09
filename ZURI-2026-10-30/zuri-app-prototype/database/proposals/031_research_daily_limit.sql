begin;
-- Counts are scoped to the authenticated account. No search terms are stored.
create table if not exists public.zuri_research_daily_usage (
 owner_id uuid not null references auth.users(id) on delete cascade,
 usage_date date not null,
 requests integer not null default 0 check(requests >= 0),
 primary key(owner_id,usage_date)
);
alter table public.zuri_research_daily_usage enable row level security;
revoke all on public.zuri_research_daily_usage from public,anon,authenticated;
create or replace function public.zuri_research_claim() returns boolean
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); result integer;
begin
 if actor is null or not zuri_internal.active_user(actor) then raise exception 'Verified account required' using errcode='42501'; end if;
 insert into public.zuri_research_daily_usage(owner_id,usage_date,requests) values(actor,(now() at time zone 'UTC')::date,1)
 on conflict(owner_id,usage_date) do update set requests=public.zuri_research_daily_usage.requests+1
 where public.zuri_research_daily_usage.requests<10 returning requests into result;
 return result is not null;
end $$;
revoke all on function public.zuri_research_claim() from public,anon;
grant execute on function public.zuri_research_claim() to authenticated;
commit;
