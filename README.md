# pi-gtm

Take a Meta Ads audit, experiment or creative brief from one agent to another. The host runs the model and tools. Three [Agent Skills](https://agentskills.io/specification) supply the workflow. A small local command keeps the last checkpoint and reusable methods.

**Using stock Pi?** The [native package](https://github.com/neoromantics/pi-gtm/tree/pi#install) includes all three skills. Use `pi install git:github.com/neoromantics/pi-gtm@pi` to install and `pi remove git:github.com/neoromantics/pi-gtm@pi` to uninstall. Skip the portable installer below to avoid registering the skills twice.

## Start with the portable harness

On a new computer, get the portable branch. The installer and local command use Node.js 22.19+ with no dependencies.

```sh
git clone --branch main https://github.com/neoromantics/pi-gtm.git
```

Give your agent access to the checkout. Replace `/absolute/path/to/pi-gtm` in the prompts below with its actual path.

### Try it in one conversation

> Read /absolute/path/to/pi-gtm/skills/gtm/SKILL.md and offer the GTM menu. Keep the work in this conversation. Skip installation, desktop setup and reading or writing shared client data.

Start a new conversation to leave the guides behind. Your host controls conversation history.

### Install for a project

> Read /absolute/path/to/pi-gtm/BOOTSTRAP.md and integrate the GTM skills into this project. Keep my existing settings and tell me which capabilities are available.

[The bootstrap guide](BOOTSTRAP.md) lets the agent select the host's supported discovery location. One [installer](scripts/harness.mjs) manages skill links, verified copies or a marked Markdown pointer. Installation registers the [GTM](skills/gtm/SKILL.md), [Meta Ads](skills/meta-ads/SKILL.md) and [Cua Driver](skills/cua-driver/SKILL.md) guides. Desktop software, permission changes and saved connections require separate authorization.

## Uninstall or switch agents

> Read /absolute/path/to/pi-gtm/UNINSTALL.md and remove this project's GTM harness. Preview the changes, preserve client work and unrelated settings, then report anything still active.

[Removal](UNINSTALL.md) uses the same destination as installation. For a personal installation, specify personal scope in both prompts. To inspect a directory installation and preview removal, set `HARNESS` to the trusted checkout and `SKILLS` to the original absolute skill directory.

```sh
node "$HARNESS/scripts/harness.mjs" status --skills-dir "$SKILLS"
node "$HARNESS/scripts/harness.mjs" uninstall --skills-dir "$SKILLS" --dry-run
```

To apply removal, omit `--dry-run` from the final command. Restart the host or start a fresh conversation. Earlier manual links need `--include-manual-links` for both preview and removal. Native and third-party package installs use their own uninstallers. Keep the checkout and the local `.pi-gtm-install.json` receipt until removal. Avoid committing local installation artifacts.

## Continue in another agent

Use the same local state directory, working directory and non-sensitive client alias in both agents. Set `GTM_CLIENT` for the session or give the alias to the agent for each command. Use separate conversations for different clients. Give independent tasks different `--task` aliases. The default is `main`.

Ask the first agent to checkpoint the audit with its evidence and open questions. Ask the second to resume the same task. The second agent can inspect the checkpoint even without the original transcript. It must verify current conditions, resolve any uncertain write and obtain fresh authorization. Only explicitly recorded work travels.

Run the bundled command from the client workspace. If installed as a package that exposes executables, `gtm` is the shortcut for the same script.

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

Installing the guides and opening the menu create no client records. The CLI stores checkpoints, procedures and reported results locally under `~/.local/state/pi-gtm/scopes/` when you save them. It never scans chats, syncs over the network or transfers approvals. Uninstalling the guides preserves saved work.

Set `GTM_HOME` to an absolute private directory to change the storage location. The real workspace path and client alias select one hashed directory. Each task has one current snapshot. A separate library holds up to 100 general procedures.

Scopes separate lookups. An agent with filesystem access may still read other files. Keep sensitive information out and use separate OS permissions for stronger isolation. State is plaintext. [Optional data erasure](UNINSTALL.md#optional-permanent-data-erasure) uses a separate preview and confirmation for a specific workspace and client. A crashed writer may leave an empty `.lock` directory. Verify the writer has stopped before removing that lock.

### What the host controls

The local command handles state only. It rejects stale and unchanged checkpoints and requires evidence to clear a pending change. It cannot validate an agent's observations or police external actions. Approvals and loop limits for direct API, shell or desktop calls depend on the host. The skills guide confirmations and recovery. They cannot supply missing credentials, integrations or approval hooks.

## Choosing a branch

Use `main` for the portable skills, CLI and reversible installer. Use `pi` for the same toolkit with the native Pi menu, Cua Driver connection, Loop Guard, approval prompts and Experience extension.

Pi keeps new methods in the current session by default. To [share procedures with the portable CLI](https://github.com/neoromantics/pi-gtm/blob/pi/docs/experience.md), set `GTM_CLIENT` before opening Pi in the same trusted workspace and use the same state root. Session history stays in Pi.

If an existing Pi installation points at a local checkout, keep that checkout on `pi` or point Pi at a separate worktree of that branch. Switching its directory to `main` removes the native extensions on reload. Remove a managed installation from its original path before relocating it.

Develop shared behavior on `main` and merge it into `pi`. Keep host-specific changes on the Pi branch.
