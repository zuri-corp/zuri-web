# Social connector preparation

Current app capability: ZURI Channel publication; text handoffs to WhatsApp and X; Studio can hand a selected photo or video to the device share sheet, or let the user download it and copy a caption for TikTok. Availability of TikTok and caption transfer depends on the device. Snapchat and YouTube remain caption handoffs. None of these connects an account or confirms publication. No direct provider connector or account insights is active.

## Provider setup
- TikTok: register the app, add Content Posting API, verify applicable domains, request and obtain approval for video.publish for direct posting or video.upload for drafts, then request each user's authorization. Unaudited clients have visibility restrictions. https://developers.tiktok.com/docs/en/content-posting-api-get-started
- YouTube: create/select a Google Cloud project, enable YouTube Data API v3 and create OAuth credentials. Upload requires an authorized user and the youtube.upload scope; verify project and publication restrictions before rollout. https://developers.google.com/youtube/v3/guides/authentication
- Instagram: create a Meta app and choose the Instagram login integration. Review eligibility and content-publishing permissions; Meta lists instagram_business_basic and instagram_business_content_publishing for Instagram Login. https://developers.facebook.com/docs/instagram/platform/instagram-api/changelog/
- X, WhatsApp and Snapchat: validate the precise product, account eligibility, approvals and supported capabilities before building a connector. Existing links are handoffs, not connected accounts.

## Implementation sequence
1. Server-side OAuth initiation/callback with PKCE where supported, one-time state bound to a user/session and exact redirect URI. Encrypt tokens with server-side key management; never expose tokens to clients or logs. Support revocation, refresh, reconnect and account-change checks.
2. Design persistent drafts and per-destination deliveries; require explicit approval with exact account, content, visibili`ty and schedule. Check Space role permissions at both scheduling and execution.
3. Run a durable worker with leases and provider-specific idempotency/reconciliation. A timeout after sending is unknown until checked; do not blindly retry and duplicate posts. Save attempts and provider IDs, return per-destination status.
4. Implement one provider in a test environment, then add account insights only with separately authorized scopes. Show source and time; do not infer unavailable metrics.
5. Test token expiry/revocation, changed roles, duplicate requests, partial failures, crashes, media validation and cross-account isolation before enabling production.

Do not enable provider UI or claim an account is connected until the actual server connector and provider authorization have been verified. Viola may recommend a relevant audience and draft copy, but cannot claim publication, reach or analytics without verified results.

## App-registration information to collect
Record the app ID/client ID, the exact approved redirect URI, enabled products, approved scopes, account type and test-account access for each provider. Store client secrets and tokens in server-side secret storage; never paste them into chat or client code. The callback address must be chosen after the server endpoint is implemented and should not be guessed from this document.

X: register a developer app, enable user authorization and review the current API access tier and posting/media permissions. WhatsApp: distinguish a user-initiated share link from the WhatsApp Business Platform's business messaging; an ordinary share handoff does not connect WhatsApp or grant inbox access. For business messaging, register the Meta business app and complete the appropriate onboarding and permissions separately.

The distributionWorkflow module is a local state model only: it does not persist approvals, execute scheduled jobs, connect accounts or call providers. Production requires server-side persistence and rechecking the actor's permission at execution; never trust client state alone.
