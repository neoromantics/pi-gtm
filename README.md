# GTM for Pi

This branch is a native [Pi package](https://docs.pi.dev/latest/packages). It bundles four extensions and three skills for Meta Ads work. Use it with stock Pi, your existing model and Node.js 22.19 or later. Pi supplies the host libraries.

## Install with SSH

With Git and SSH access to this repository, run the following for a personal installation.

```sh
pi install git:git@github.com:neoromantics/pi-gtm.git@pi
pi
```

Keep the final `@pi` to select the native branch. No fork, separate build, manual npm install or portable skill installer is needed. If you have an earlier skill-only installation, see [avoiding duplicates](docs/pi.md#avoid-duplicate-skills) first.

[Try once, install per project, use HTTPS or a checkout, or remove the package](docs/pi.md)

## What you get

- **Meta Ads** shows five starting points in a fresh interactive session. Choose one or describe the decision you need to make. Bring reports or an authorized account connection.
- **Cua Driver** gives the model setup instructions on the first interactive request. You control OS grants. Launch with `pi --no-mcp` to disable Pi's MCP manager and skip automatic driver setup.
- **Loop Guard** lets you steer or stop repeated tool calls.
- **Experience** offers `/experience save` and `/experience load`. Use `/experience` to inspect the current library. [Private and shared experience](docs/experience.md) explains how to opt in to sharing.

The [native guide](docs/pi.md) covers approval limits and settings. For other agents, use the [portable branch](https://github.com/neoromantics/pi-gtm/tree/main). Both branches share the [skills](skills/) and [handoff format](skills/gtm/references/handoffs.md).
