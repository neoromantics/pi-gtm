# Native Pi integration

Stock Pi 1.10.0 loads the same skills and four extensions via the [Pi package manifest](../package.json). Pi supplies the host libraries. No build or separate npm install is needed. See [Pi package discovery](https://docs.pi.dev/latest/packages).

Use a checkout of `codex/pi` that will stay at a stable path. Load the package once from your intended workspace. Substitute the absolute path to the repository root.

```sh
pi -e /absolute/path/to/pi-gtm
```

To keep it enabled in that project, run the following from the project directory and accept Pi's project trust prompt if appropriate.

```sh
pi install /absolute/path/to/pi-gtm --local
pi
```

Pi loads the local directory in place. After edits, use `/reload` or restart Pi. Omit `--local` for a personal installation across projects. Use only one copy of these extensions per session.

## Remove the native package

If you used `pi -e`, close the session and start Pi without that flag. For an installed package, remove the same source at the original scope.

```sh
pi remove /absolute/path/to/pi-gtm --local
```

For a personal install omit `--local`. Restart the session. This detaches the native extensions and package-provided skills. If the [portable installer](../UNINSTALL.md) also registered a separate copy, handle that installation independently. Preserve private and shared client data unless the operator explicitly requests its deletion.

## What to expect

- **Meta Ads** shows a persistent menu in a fresh interactive session. Pick a number or describe a goal. The [skill](../skills/meta-ads/SKILL.md) directs the model to the relevant guides as questions arise. The extension adds available connection details when the model reads the access guide. Bring an authorized integration, a signed-in Ads Manager session or reports. This package includes no Meta credentials or API client.
- **Cua Driver** gives the model the [setup guide](../skills/cua-driver/SKILL.md) on the first interactive request. Opening the TUI alone makes no setup model call. The model can install the driver, check permissions and request a session-only MCP connection. You grant any required OS permissions. The helper requires Pi's built-in MCP manager. Use `--no-mcp` to skip this automatic setup and disable Pi's MCP manager.
- **Loop Guard** catches repeated calls and limits tool calls per request and per script. When interrupted, you can steer the model, allow it to continue or stop it.
- **Experience** lets you save a successful procedure with `/experience save`, recall one with `/experience load` and inspect the library with `/experience`. Set `GTM_CLIENT` when starting a trusted, persistent Pi session to share procedures with the CLI. Without it, existing private Pi libraries and `--experience-scope` still work. Use the GTM skill for explicit task handoffs. [Experience](experience.md) explains the distinction.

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
