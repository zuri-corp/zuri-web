-- Run on an isolated Supabase test database after migrations 008 and 032.
-- Never run fixtures against production. All changes are rolled back.
begin;
do $$
begin
 if has_table_privilege('authenticated','public.zuri_research_credit_ledger','SELECT') or has_table_privilege('anon','public.zuri_research_credit_ledger','SELECT') then raise exception 'Ledger rows must not be directly readable';end if;
 if has_function_privilege('authenticated','public.zuri_research_reserve(uuid,text)','EXECUTE') or has_function_privilege('anon','public.zuri_research_reserve(uuid,text)','EXECUTE') then raise exception 'Reservation must be server only';end if;
 if has_function_privilege('authenticated','public.zuri_research_settle(uuid,numeric,text)','EXECUTE') or has_function_privilege('anon','public.zuri_research_settle(uuid,numeric,text)','EXECUTE') then raise exception 'Settlement must be server only';end if;
 if not has_function_privilege('service_role','public.zuri_research_reserve(uuid,text)','EXECUTE') or not has_function_privilege('service_role','public.zuri_research_settle(uuid,numeric,text)','EXECUTE') then raise exception 'Server needs permission to account for usage';end if;
 if has_function_privilege('anon','public.zuri_research_usage()','EXECUTE') or not has_function_privilege('authenticated','public.zuri_research_usage()','EXECUTE') then raise exception 'Usage aggregate must require authentication';end if;
end $$;
insert into auth.users(id,email,email_confirmed_at) values
 ('f5420c50-9a56-4c17-b6a4-4c1ecf13f430','ledger-test-one@example.invalid',now()),
 ('b15c568e-9546-4759-804e-ab2906beb433','ledger-test-two@example.invalid',now());
select public.zuri_research_reserve('f5420c50-9a56-4c17-b6a4-4c1ecf13f430','search') as reservation \gset
select public.zuri_research_settle(:'reservation'::uuid,1,'succeeded');
select public.zuri_research_reserve('b15c568e-9546-4759-804e-ab2906beb433','crawl');
select set_config('request.jwt.claim.sub','f5420c50-9a56-4c17-b6a4-4c1ecf13f430',true);
do $$ declare usage jsonb;begin
 usage:=public.zuri_research_usage();
 if (usage->>'requests')::int<>1 or (usage->>'confirmedCredits')::numeric<>1 or (usage->>'unconfirmedRequests')::int<>0 then raise exception 'Usage leaked or misreported: %',usage;end if;
end $$;
select set_config('request.jwt.claim.sub','b15c568e-9546-4759-804e-ab2906beb433',true);
do $$ declare usage jsonb;begin
 usage:=public.zuri_research_usage();
 if (usage->>'requests')::int<>1 or (usage->>'confirmedCredits')::numeric<>0 or (usage->>'unconfirmedRequests')::int<>1 or (usage->>'unconfirmedReservedCredits')::numeric<>3 then raise exception 'Unknown usage leaked or misreported: %',usage;end if;
end $$;
rollback;
