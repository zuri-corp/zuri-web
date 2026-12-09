# ZURI app and research setup

ZURI now builds as one standalone app. Run `npm install` then `npm run dev` from this folder. Desktop and mobile use the same account, data and routes; the wide layout adds a workspace rail. Application authentication, data and media use the configured Supabase project rather than the former website server.

## Connect Tavily when ready

1. Create a Tavily account and API key in the Tavily dashboard. Do not put the key in the app, a `VITE_` variable, a repository, or chat.
2. In the Supabase SQL editor for the intended project, review and run `database/proposals/031_research_daily_limit.sql`. It adds a private daily usage counter and a verified-user-only reservation function. It does not delete data.
3. Add `TAVILY_API_KEY` and `ZURI_RESEARCH_ENABLED=true` using the Supabase Edge Function Secrets screen. The key stays server-side. Ensure `ZURI_ALLOWED_ORIGINS` includes the actual app origin and, only if needed, the local development origin.
4. From this folder deploy `npx supabase@latest functions deploy zuri-research --project-ref eghtvbqzytyxsdgvwkge --use-api`. The function verifies the user, permits a maximum of 10 explicit searches per account per UTC day, and sends only the search query to Tavily. Failed or uncertain provider calls still count against the daily limit.
5. Sign in to the ZURI app, open Viola, choose Research the web, and run a test. Results are links and snippets; the current UI does not automatically synthesize them into Viola's answer or save them in Lore. Tavily remains disabled until the secrets and migration are configured. The account limit is not a project-wide spend cap; configure a provider-side budget before public rollout.

Research uses basic search, up to five results, and excludes X/Twitter domains from shared search. It does not connect an X account, bypass site permissions, or claim all X content is filtered from the broader web.

Reference: https://docs.tavily.com/documentation/api-reference/endpoint/search
