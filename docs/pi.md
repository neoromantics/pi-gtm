# Native Pi integration

Use the [personal SSH install](../README.md#install-with-ssh) or pick one alternative below. The [manifest](../package.json) targets the extension APIs in Pi 1.10.0. Use Node.js 22.19+ and Git with read access to the repository. The Git source selects the `pi` branch explicitly. The default branch contains the portable toolkit.

## Avoid duplicate skills

Run `pi list` to see configured packages. Check `pi config` for personal resources and `pi config --local` for project overrides. Installing the native package also supplies `gtm`, `meta-ads` and `cua-driver`. Do not register those skills a second time through the portable installer.

Pi can discover user and project skills separately. If a different copy of `meta-ads` or `cua-driver` wins discovery, the extension skips its menu or setup guide. The [source check](../extensions/shared/skills.ts) accepts symlinks to the same file. Disable the conflicting copy for Pi or use [the portable removal guide](../UNINSTALL.md) if it is safe to detach it for every agent sharing that directory. Avoid deleting unrelated skills.

## Installation options

**One invocation over SSH.** Pi can cache a temporary checkout without adding a package to settings.

```sh
pi -e git:git@github.com:neoromantics/pi-gtm.git@pi
```

**One project over SSH.** Run from the intended project. Pi loads project settings only after you trust that project.

```sh
pi install git:git@github.com:neoromantics/pi-gtm.git@pi --local
pi
```

**HTTPS.** If Git has HTTPS access, substitute `git:github.com/neoromantics/pi-gtm@pi` for the SSH source. The [Pi Git parser](https://github.com/earendil-works/pi/blob/v1.10.0/packages/coding-agent/src/utils/git.ts#L154-L211) resolves this shorthand to HTTPS regardless of your local checkout's remote.

**Local development.** Use the absolute root path of a checkout kept on the `pi` branch in place of the Git source. Pi loads it in place, so switching it to `main` drops the extensions on reload. Use a dedicated worktree when developing both branches. Use `/reload` or restart Pi after edits.

For package selection, updates and source formats see [Pi packages](https://docs.pi.dev/latest/packages). A package appearing in `pi list` confirms its registration. In a fresh interactive session, the menu and `/experience` command give separate signs that extensions loaded. Neither verifies model access, Cua Driver permissions or Meta account access.

## Remove the native package

For a single invocation, exit and start Pi without `-e`. For a personal SSH install, run the following.

```sh
pi remove git:git@github.com:neoromantics/pi-gtm.git@pi
```

For a project installation add `--local` from the same project. For HTTPS or a local path, substitute the original source. Check `pi list` and start a new session. This detaches the package and its resources. It leaves separately installed skills, the driver, private experience and shared client state in place.

## Behavior and boundaries

- The menu appears on a fresh interactive start or new session. It stays visible in the transcript. The [Meta Ads skill](../skills/meta-ads/SKILL.md) guides analysis. Live access requires an authorized integration or access to Ads Manager. The package includes no credentials or Marketing API client.
- The [driver setup guide](../skills/cua-driver/SKILL.md) runs through the model on the first interactive request when Pi's built-in MCP manager and the required tools are enabled. Simply opening the TUI starts no setup model call.
- The [Experience extension](experience.md) defaults to private Pi methods. To share procedures, set `GTM_CLIENT` at Pi startup in a trusted, persistent session. Use the same client alias, workspace and state root in the portable command. A CLI `--client` argument alone cannot change an existing Pi session's library. Explicit [task handoffs](../skills/gtm/references/handoffs.md) are separate from Pi's session history.
- The extensions import the menu, procedure library and storage from [the GTM skill's scripts](../skills/gtm/scripts/). Keep those files with the package. You can invoke the bundled command with Node from the client workspace. Pi package installation does not require a global `gtm` shortcut.

The [Meta approval guard](../extensions/meta-ads/approval.ts) prompts for recognized sensitive operations and blocks calls requiring confirmation when no UI is available. It also prompts for recognized direct Cua Driver shell calls that could send input because those calls lack the MCP target context. It cannot recognize every possible action in arbitrary code or desktop input. Review the account, change and spend before approving.

With an installed package, `--no-skills` suppresses the menu and setup guide. The Meta approval guard remains active while its extension is loaded. Pi treats skills supplied explicitly via `-e` as requested even with `--no-skills`.

## Customize

Edit [skills](../skills/) for marketing decisions and setup instructions. Edit [extensions](../extensions/) for tool controls, UI, context and persistence using [Pi's extension API](https://docs.pi.dev/latest/extensions).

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
