# Research and X connection boundaries

Google Search grounding is the selected general-web research provider. The server-side helper in `src/lib/ai/googleSearch.ts` accepts an explicit question and returns a bounded source list; it is not wired to the live AI gateway or UI. No provider call is enabled by this preparation.

Before activation, integrate the authenticated gateway, an explicit research control, bounded rate and cost accounting (including search-tool charges), source attribution and Google's search-suggestion display requirements. Do not include Chapter contents or conversation history in the search request by default. Handle unsupported models, rate limits, timeouts and missing citations honestly; never return provider HTML directly into the page.

X is for a user's connected account only. ZURI has no X OAuth connection yet. Its shared opportunity index must not serve as an X-powered feed; the app filters direct X, Twitter and t.co source URLs as a presentation measure. This does not prevent an upstream service from collecting or returning X content, nor does it enforce authorization server-side. The service owner must enforce the rule at ingestion and retrieval before X can be considered restricted. A future connection requires account-bound OAuth, encrypted tokens, endpoint permissions, explicit scopes, revocation and isolation tests. Do not infer that an X account is connected from a profile link.

Google grounding reference: https://ai.google.dev/gemini-api/docs/google-search
Google pricing: https://ai.google.dev/gemini-api/docs/pricing
X developer policy: https://docs.x.com/developer-terms/policy
