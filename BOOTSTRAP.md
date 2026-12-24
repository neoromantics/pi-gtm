# Install the GTM harness

For stock Pi, run `pi install git:github.com/neoromantics/pi-gtm@pi` and start a new Pi session. See the [Pi package guide](docs/pi.md) for other scopes. **Stop here for Pi.** The skill-only installer below is for other hosts or an explicit request to use just the skills.

Follow this guide when the user asks for installation. For a review, stop after the preview. Use [UNINSTALL.md](UNINSTALL.md) for removal. Installation gives no permission to inspect client data, access accounts, install desktop software or grant permissions.

## Choose one target

Use the current host's documented capabilities and the user's requested scope. Default to this project. For personal installation use the host's documented user scope. A shared directory can affect several agents. State the scope before making changes. Never guess paths from the product name.

1. Prefer the host's documented Agent Skills directory. The [shared discovery convention](https://agentskills.io/client-implementation/adding-skills-support) is `.agents/skills` under a project or home directory, where supported. Check for an active package or skill with the same name first. Avoid duplicate registrations.
2. If skills are unsupported but the host reads a persistent Markdown instruction file, use the marked pointer below. A user who only wants one session can read [the GTM skill](skills/gtm/SKILL.md) directly. Its companions are [Meta Ads](skills/meta-ads/SKILL.md) and [Cua Driver](skills/cua-driver/SKILL.md).
3. If the host cannot run local Node.js 22.19+ or the workspace is read-only, use the guides in this conversation. Say that nothing was installed. Never silently fall back to an untracked copy or a global change.

## Register the skills

Use a trusted local checkout. Read the bundled installer before running it. In the commands below, set `HARNESS` to the absolute checkout directory and `SKILLS` to the absolute, real discovery directory. Use equivalent argument passing on the current platform.

```sh
node "$HARNESS/scripts/harness.mjs" status --skills-dir "$SKILLS"
node "$HARNESS/scripts/harness.mjs" install --skills-dir "$SKILLS" --dry-run
node "$HARNESS/scripts/harness.mjs" install --skills-dir "$SKILLS"
node "$HARNESS/scripts/harness.mjs" status --skills-dir "$SKILLS"
```

Inspect the preview before installing. By default the installer links `gtm`, `meta-ads` and `cua-driver` to this checkout. When the host cannot follow links, add `--copy` to both install commands. Keep the checkout at the same path until removal. Update copies by uninstalling unchanged copies and installing again.

The installer records its additions in `.pi-gtm-install.json` in the discovery directory. Keep this machine-specific receipt local. Do not edit it, commit it or replace existing resources. A matching pre-existing link is reported as `manual-link` and left unowned. Resolve a conflict by reviewing it with the user. Do not delete or overwrite a name collision.

## Markdown fallback

Use this option instead of the skills directory when persistent instructions are the supported way to register the guides. Set `FILE` to the absolute path of the documented Markdown instructions in an existing directory. The block includes a proactive GTM greeting. Use it only for a scope intended for GTM work.

```sh
node "$HARNESS/scripts/harness.mjs" install --instructions-file "$FILE" --dry-run
node "$HARNESS/scripts/harness.mjs" install --instructions-file "$FILE"
node "$HARNESS/scripts/harness.mjs" status --instructions-file "$FILE"
```

The installer adds a marked block at the end or creates a file containing only that block. Keep the block intact at the end for exact removal. No other startup configuration, shell profiles, hooks, model settings or MCP servers are needed. Respect all host approvals and restrictions. Use the Cua Driver guide separately for authorized desktop setup.

## Finish

Report the exact path, scope, link or copy mode, any pre-existing entries, and the corresponding uninstall command. Distinguish files registered on disk from successful discovery by the host. Use the host's documented refresh mechanism or suggest a fresh session. Do not start a campaign, open a browser or read client memory as an installation check.
