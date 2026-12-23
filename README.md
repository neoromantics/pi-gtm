# pi-gtm

Take a Meta Ads audit, experiment or creative brief from one agent to another. The host runs the model and tools. Three [Agent Skills](https://agentskills.io/specification) supply the workflow. A small local command keeps the last checkpoint and reusable methods. Pi users also get native UI and tool controls.

## Start in any agent with file access

Give the agent access to this checkout and send this request with its actual path.

> Read /absolute/path/to/pi-gtm/BOOTSTRAP.md and integrate the GTM skills into this project. Keep my existing settings and tell me which capabilities are available.

[The bootstrap guide](BOOTSTRAP.md) lets the agent select the host's supported discovery location. One [installer](scripts/harness.mjs) manages skill links, verified copies or a marked Markdown pointer. To skip installation, ask the agent to read [the GTM skill](skills/gtm/SKILL.md) directly. It can follow the [Meta Ads](skills/meta-ads/SKILL.md) and [Cua Driver](skills/cua-driver/SKILL.md) guides in the same checkout.

## Uninstall or switch agents

> Read /absolute/path/to/pi-gtm/UNINSTALL.md and remove this project's GTM harness. Preview the changes, preserve client work and unrelated settings, then report anything still active.

[Removal](UNINSTALL.md) uses the same destination as installation. For a personal installation, specify personal scope in both prompts. The command below uses a trusted checkout and the host's absolute skill directory. Replace the variables first.

```sh
node "$HARNESS/scripts/harness.mjs" install --skills-dir "$SKILLS"
node "$HARNESS/scripts/harness.mjs" status --skills-dir "$SKILLS"
node "$HARNESS/scripts/harness.mjs" uninstall --skills-dir "$SKILLS" --dry-run
```

To apply removal, omit `--dry-run` from the final command. Restart the host or start a fresh conversation. Earlier manual links need `--include-manual-links` for both preview and removal. Native and third-party package installs use their own uninstallers. Keep the checkout and the local `.pi-gtm-install.json` receipt until removal. Avoid committing local installation artifacts.

## Continue in another agent

Use the same local state directory, working directory and non-sensitive client alias in both agents. Set `GTM_CLIENT` for the session or give the alias to the agent for each command. Use separate conversations for different clients. Give independent tasks different `--task` aliases. The default is `main`.

Ask the first agent to checkpoint the audit with its evidence and open questions. Ask the second to resume the same task. The second agent can inspect the checkpoint even without the original transcript. It must verify current conditions, resolve any uncertain write and obtain fresh authorization. Only explicitly recorded work travels.

The bundled command runs with Node.js 22.19+ and no dependencies. Use it from the client workspace. If installed as a package that exposes executables, `gtm` is the shortcut for the same script.

```sh
node /absolute/path/to/pi-gtm/skills/gtm/scripts/gtm.mjs open
node /absolute/path/to/pi-gtm/skills/gtm/scripts/gtm.mjs --help
```

| Command | Purpose |
| --- | --- |
| `gtm open` | Show the five starting points without reading client state. |
| `gtm context [query]` | Get concise progress and up to three relevant procedures. |
| `gtm resume` | Read the current checkpoint, sources, pending action and questions. |
| `gtm checkpoint` | Replace the checkpoint with a revision-checked JSON snapshot from stdin. |
| `gtm experience search [words]` and `gtm experience load <id>` | Find and inspect a reusable method. |
| `gtm experience save` and `gtm experience report` | Save a procedure or report an application against checkpoint evidence. |

Read [the handoff contract](skills/gtm/references/handoffs.md) for input fields, limits and conflict handling. If shell access is unavailable the skills can still guide the work and leave a handoff in chat.

### What is shared

By default, the CLI writes private local JSON under `~/.local/state/pi-gtm/scopes/`. Set `GTM_HOME` to an absolute private directory to change this. The real workspace path and client alias select one hashed directory. Each task has one current snapshot. A separate library holds up to 100 general procedures. No chat mining, network sync or storage of approval grants is provided.

Scopes separate lookups. An agent with filesystem access may still read other files. Keep sensitive information out and use separate OS permissions for stronger isolation. State is plaintext. [Optional data erasure](UNINSTALL.md#optional-permanent-data-erasure) uses a separate preview and confirmation for a specific workspace and client. A crashed writer may leave an empty `.lock` directory. Verify the writer has stopped before removing that lock.

### What the host controls

The local command handles state only. It rejects stale and unchanged checkpoints and requires evidence to clear a pending change. It cannot validate an agent's observations or police external actions. Approvals and loop limits for direct API, shell or desktop calls depend on the host. The skills guide confirmations and recovery. They cannot supply missing credentials, integrations or approval hooks.

## Native Pi integration

Stock Pi 1.10.0 loads the same skills and four extensions via the [Pi package manifest](package.json). Pi supplies the host libraries. No build or separate npm install is needed. See [Pi package discovery](https://docs.pi.dev/latest/packages).

From the workspace where you want to work, load the package for one invocation. Substitute the absolute path to this directory.

```sh
pi -e /absolute/path/to/pi-gtm
```

To keep it enabled in that project, run the following from the project directory and accept Pi's project trust prompt if appropriate.

```sh
pi install /absolute/path/to/pi-gtm --local
pi
```

Pi loads the local directory in place. After edits, use `/reload` or restart Pi. Use `pi remove /absolute/path/to/pi-gtm --local` to detach it. Omit `--local` on both commands for a personal installation across projects. Use only one copy of these extensions per session.

## What to expect

- **Meta Ads** shows a persistent menu in a fresh interactive session. Pick a number or describe a goal. The [skill](skills/meta-ads/SKILL.md) directs the model to the relevant guides as questions arise. The extension adds available connection details when the model reads the access guide. Bring an authorized integration, a signed-in Ads Manager session or reports. This package includes no Meta credentials or API client.
- **Cua Driver** gives the model the [setup guide](skills/cua-driver/SKILL.md) on the first interactive request. Opening the TUI alone makes no setup model call. The model can install the driver, check permissions and request a session-only MCP connection. You grant any required OS permissions. The helper requires Pi's built-in MCP manager. Use `--no-mcp` to skip this automatic setup and disable Pi's MCP manager.
- **Loop Guard** catches repeated calls and limits tool calls per request and per script. When interrupted, you can steer the model, allow it to continue or stop it.
- **Experience** lets you save a successful procedure with `/experience save`, recall one with `/experience load` and inspect the library with `/experience`. Set `GTM_CLIENT` when starting a trusted, persistent Pi session to share procedures with the CLI. Without it, existing private Pi libraries and `--experience-scope` still work. Use the GTM skill for explicit task handoffs. [Experience](docs/experience.md) explains the distinction.

The [Meta approval guard](extensions/meta-ads/approval.ts) prompts for recognized sensitive operations and blocks calls requiring confirmation when no UI is available. It also prompts for recognized direct Cua Driver shell calls that could send input because those calls lack the MCP target context. It cannot recognize every possible action in arbitrary code or desktop input. Review the account, change and spend before approving.

With an installed package, `--no-skills` suppresses the menu and setup guide. The Meta approval guard remains active while its extension is loaded. Pi treats skills supplied explicitly via `-e` as requested even with `--no-skills`.

## Customize

Edit [skills](skills/) for marketing decisions and setup instructions. Edit [extensions](extensions/) for tool controls, UI, context and persistence using [Pi's extension API](https://docs.pi.dev/latest/extensions).

Loop Guard reads these optional defaults from `~/.pi/agent/settings.json` or a trusted project's `.pi/settings.json`. Merge the key into your existing settings. The extension validates it at session start.

```json
{
  "loopGuard": {
    "enabled": true,
    "repeatLimit": 3,
    "callsPerPrompt": 30,
    "callsPerScript": 20
  }
}
```
