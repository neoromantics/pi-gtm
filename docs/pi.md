# Native Pi integration

The [package manifest](../package.json) registers four extensions and three skills with stock Pi. It uses the APIs in Pi 1.10 and 1.11. Pi supplies the runtime libraries and handles the Git checkout. Use [Pi](https://pi.dev), Node.js 22.19+, npm and Git. Keep `@pi` in the source to select this branch.

## First use

Follow [Install](../README.md#install) for a personal installation. Pi saves the package declaration in your agent settings. On a new machine, connect a model with `/login` or your provider's supported environment variable. The harness supplies no model keys or Meta credentials. You can work from an exported report.

Look for the GTM menu in a fresh interactive session. The `/experience` command shows the active storage mode. Run `pi list` in the terminal to check the package registration. A listing alone cannot confirm that every extension loaded or that account access works.

To update a personal install, close Pi, run the following and restart Pi.

```sh
pi update git:github.com/neoromantics/pi-gtm@pi
```

## Disposable profile

To keep even the temporary Git checkout outside your usual Pi profile, run this from a clean working directory in a macOS or Linux shell.

```sh
trial=$(mktemp -d) &&
  printf 'Disposable Pi directory: %s\n' "$trial" &&
  pi --agent-dir "$trial" --no-session -e git:github.com/neoromantics/pi-gtm@pi
```

Exit Pi, then discard only the newly created directory printed above. Pi keeps the temporary checkout there. With `--no-session` the transcript and experience stay in memory. This profile has separate Pi credentials. Use a provider environment variable or sign in for the trial. [Pi's CLI](https://docs.pi.dev/latest/cli) documents both flags.

This isolates Pi's agent directory. Project resources, system tools, Git and npm caches, external services and files you ask the model to create can still exist outside it. Skip desktop installation and shared handoffs for a disposable run.

## Other ways to install

- For **one project**, run `pi install git:github.com/neoromantics/pi-gtm@pi --local` there. Pi writes the declaration in `.pi/settings.json` and loads project resources after you trust the project.
- For **SSH**, use `git:git@github.com:neoromantics/pi-gtm.git@pi` wherever the HTTPS source appears. [Pi's Git parser](https://github.com/earendil-works/pi/blob/v1.10.0/packages/coding-agent/src/utils/git.ts#L154-L211) resolves the shorter GitHub form to HTTPS.
- For **local development**, substitute the absolute root path of a dedicated checkout on `pi`. Pi loads it in place. Switching it to `main` drops the native extensions on reload. Use `/reload` or restart after edits.

## Remove the native package

Exit sessions running the package. Use the original source and installation scope. For the default personal install, run these commands in the terminal.

```sh
pi remove git:github.com/neoromantics/pi-gtm@pi
pi list
```

For a project install run `pi remove git:github.com/neoromantics/pi-gtm@pi --local` from that project. Use the same SSH source or local path for those alternatives. Start a fresh session to leave the old conversation behind.

- [Pi removes](https://github.com/earendil-works/pi/blob/v1.10.0/packages/coding-agent/src/core/package-manager.ts#L2112-L2138) the managed Git checkout and detaches its resources. Pi retains its settings file, shared metadata and session history. A local development checkout remains yours.
- For [one invocation](../README.md#try-once), exit and omit `-e` next time. There is no package registration to remove. Pi keeps the separate `-e` cache under its agent directory in `tmp/extensions/`.
- The package has no install scripts or background service. It doesn't edit shell profiles, global skills, project instructions or saved MCP settings. The extensions use Pi hooks and session registrations. Any separately installed driver, OS grants, existing or named experience libraries, shared handoffs and manual settings remain. See [experience storage](experience.md#boundaries) for paths.
- If you explicitly want to erase shared client data, see [optional data erasure](../UNINSTALL.md#optional-permanent-data-erasure) **before** removing your only copy of the bundled command. Never delete a whole Pi profile to remove one package.

## Avoid duplicate skills

Run `pi list` to see configured packages. Check `pi config` for personal resources and `pi config --local` for project overrides. Installing the native package also supplies `gtm`, `meta-ads` and `cua-driver`. Do not register those skills a second time through the portable installer.

Pi can discover user and project skills separately. If a different copy of `meta-ads` or `cua-driver` wins discovery, the extension skips its menu or desktop guidance. The [source check](../extensions/shared/skills.ts) accepts symlinks to the same file. Disable the conflicting copy for Pi or use [the portable removal guide](../UNINSTALL.md) if it is safe to detach it for every agent sharing that directory. Avoid deleting unrelated skills.

## Behavior and boundaries

- The menu appears on a fresh interactive start or new session. It stays visible in the transcript. The [Meta Ads skill](../skills/meta-ads/SKILL.md) guides analysis. Live actions need an authorized integration or access to Ads Manager.
- The model sees a brief desktop note from the first interactive request. The [driver guide](../skills/cua-driver/SKILL.md) is for requested setup or a task that needs it. The extension registers a [session-only MCP server](https://docs.pi.dev/latest/mcp) on demand. Launching `pi --no-mcp` disables Pi's entire built-in MCP manager, including this connector. The guide instructs the model to ask before installing software or changing permissions. This cannot constrain arbitrary shell commands.
- On a fresh install in a trusted workspace, [experience](experience.md) uses Pi session entries by default. For a private library across sessions, launch with `--experience-scope <alias>`. For shared storage start Pi with `GTM_CLIENT` set to the agreed alias. Use the same client, workspace and state root in the portable command. An explicit [task handoff](../skills/gtm/references/handoffs.md) is separate from session history.
- The extensions import the menu, procedure library and storage from [the GTM skill's scripts](../skills/gtm/scripts/). Keep those files with the package. A global `gtm` command is unnecessary.

The [Meta approval guard](../extensions/meta-ads/approval.ts) prompts for recognized sensitive operations and blocks calls requiring confirmation when no UI is available. It also prompts for recognized direct Cua Driver shell calls that could send input because those calls lack the MCP target context. It cannot recognize every possible action in arbitrary code or desktop input. Review the account, change and spend before approving.

With an installed package, `--no-skills` suppresses the menu and desktop guidance. The Meta approval guard remains active while its extension is loaded. Pi treats skills supplied explicitly via `-e` as requested even with `--no-skills`.

## Customize

In a development checkout, edit [skills](../skills/) for marketing decisions and setup instructions. Edit [extensions](../extensions/) for tool controls, UI, context and persistence using [Pi's extension API](https://docs.pi.dev/latest/extensions).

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
