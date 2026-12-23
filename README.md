# pi-gtm

A [Pi package](https://docs.pi.dev/latest/packages) for Meta Ads work. Stock Pi loads four TypeScript extensions and two skills from [package.json](package.json). Pi owns the CLI, model, sessions, tool execution and MCP connections.

## Run locally

Use stock Pi 1.10.0 and Node.js 22.19 or newer. Use your usual Pi provider and model. If you have a fresh checkout, install dependencies once from the package directory. Pi supplies the host libraries at runtime.

```sh
npm ci --ignore-scripts --legacy-peer-deps
```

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
- **Experience** lets you save a successful procedure with `/experience save`, recall one with `/experience load` and inspect the library with `/experience`. Use separate sessions and `--experience-scope <client-alias>` for different clients. Existing methods use the same Pi agent directory, working directory and scope. See [Experience](docs/experience.md) for storage and privacy details.

The [Meta approval guard](extensions/meta-ads/approval.ts) prompts for recognized sensitive operations and blocks calls requiring confirmation when no UI is available. It cannot recognize every possible action in arbitrary code or desktop input. Review the account, change and spend before approving.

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
