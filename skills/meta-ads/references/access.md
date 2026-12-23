# Find a permitted access path

Identify the task and missing facts first. For any live read, draft or account change, establish the intended client and account and the user's authorization for that scope. Ask if ambiguous. Never enumerate unrelated accounts to guess. If the operator prefers exports for analysis, use `references/reporting.md` to request only the missing aggregates.

## Discover capabilities in this session

Prefer an approved Marketing API integration or MCP server. Use read-only tools for inspection. Reserve write capabilities for authorized drafts or explicitly confirmed changes. A tool name, a connected server and permission to access a particular ad account are three separate facts.

- Inspect the available tools or search the session's catalog for the specific operation, such as campaign insights. Session details appended to this guide can indicate what is discoverable or still connecting. Check the current tool definition before relying on it.
- Verify the operation, required parameters, accepted fields, units, scope and side effects. When creating draft campaigns, ad sets or ads, explicitly set `status: "PAUSED"` or a documented draft mode. If you cannot ensure an unpublished or paused state, stop at a proposal.
- Do not infer an endpoint, token, server name or tool from this guide. Never search local configuration or shell history for credentials.

## Establish scope

Use the smallest authorized read that identifies the account. Check the returned identity against the request, then currency, time zone and budget money units (such as cents vs whole currency) as relevant. Resolve a mismatch with the operator before reading metrics or populating drafts. For a connection check, report exactly what this proves and stop. For an audit, use `references/reporting.md` to scope the next read.

## Verify each change

For a draft, confirm the intended parent campaign and ad set, identity, creative, destination and tracking. Reuse the operator's choices. If they asked for review, stop once the draft is saved and verified. Give them its ID or link, status and any unresolved fields. Distinguish a saved draft from a paused object created in the account.

Before a live change, show the account, object, current and proposed settings, budget owner, spend impact, currency, daily or lifetime amount and schedule as applicable. Obtain explicit confirmation of the exact change, asking directly if needed. A request to continue, a saved procedure or permission to run a tool grants no additional authority. If the target or terms change, confirm again. Respect a refusal across all tools.

If the operator enabled shared handoffs, use the `gtm` skill to checkpoint the pending action before issuing a change. Resolve it after independent verification. A conflicting checkpoint means another operator may be working on the task. Reconcile it before acting.

Inspect each result for errors (including MCP `isError` when present), missing data and partial failures before using the payload. A script or batch can finish after a nested call failed. Verify with a separate read of the affected object. Compare the account, ID, status and changed fields with the request.

After a timeout, interruption or handoff, resolve any pending change by reading its current state before another write. If uncertain, report the last verified state and ask for help. Never repeat an unverified creation or publication.

## If blocked

- For a disconnected integration, point the user to the relevant connection controls when available. Let them complete login, consent or MFA privately. Rediscover the capability and recheck access with a minimal read after they return.
- If the integration is absent, disabled or lacks the needed operation, identify what the administrator needs to enable. Never ask the marketer for an app ID, token, callback URL or secret. Offer a dated export or continue with the evidence at hand.
- When a read stalls, wait only for a specific change with a time limit. Honor any retry window. If the same read returns the same error or no progress, stop and explain the blocker. Never switch accounts or routes to bypass a restriction.
- For an unsupported operation or a request to use Ads Manager UI, see `references/desktop.md`. Missing authorization is never a reason to use the desktop.
