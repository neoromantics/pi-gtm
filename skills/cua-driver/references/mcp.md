# Connect Cua Driver

Look for an existing tool connection to the intended desktop first. Preserve its name, scope and policy. If a setup is disabled, denied or restricted, respect that choice across all routes. A status request authorizes inspection only.

## Session MCP

1. Use the session's tool discovery to find Cua Driver operations and inspect their schemas. Allow a pending server to finish connecting. Avoid dumping unrelated configuration or secrets.
2. If setup is authorized and no server exists, use a session-only connector when available. For `cua_driver_connect`, pass the verified absolute driver path as `executable`. A saved server may take precedence. For a generic stdio connector use the verified path as the command and `["mcp"]` as the arguments. Let the connector manage the process.
3. Discover the actual tools again. Verify a response through the client with `get_guide` for the overview or a non-prompting `check_permissions` when supported. Check for tool errors before reading the payload. Registration or a listing alone leaves tool execution unverified.

## Shell access

When session MCP is unavailable and local calls are permitted, the [driver CLI](https://cua.ai/docs/cua-driver/reference/cli/serve-and-configure) can call tools directly. Use the verified driver path from `references/install.md`. If the user explicitly requires MCP, report any remaining connection issue separately.

Shell calls may lack the host's per-action approval prompts. Preserve task-specific confirmation requirements and stop if a required control cannot be applied. Never switch transports to retry a refused action.

- Inspect capabilities with `cua-driver list-tools` and `cua-driver describe <tool-name>`. Use the installed version's schema.
- Check `cua-driver status`. Shell calls require a running daemon. On macOS follow `references/permissions.md` for the installed app. On Linux or Windows, if authorized and no daemon exists, use `cua-driver serve` in a managed background session on the intended desktop. Keep existing permission settings. Avoid enabling autostart. Stop only a process you started for this task when finished.
- Invoke `cua-driver call <tool-name>` with a JSON object as one argument or via standard input. Use safe argument passing for dynamic values. For a non-desktop check when supported, use `cua-driver call --text get_guide '{"topic":"overview"}'`. Check the process exit status and returned content. A successful CLI call verifies only this route.

## Persistent MCP only on request

Confirm the requested scope. Use the host's documented server registration mechanism with the same stdio command and argument as above. Preserve unrelated entries and resolve conflicts before replacing a server. Avoid global auto-configuration and duplicate skill installs. Reload only as required, then verify through the intended client. If blocked, report the missing capability or manual step.

See [Cua's integration guide](https://cua.ai/docs/cua-driver/guides/connect-your-agent).
