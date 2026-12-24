# GTM for Pi

A native [Pi package](https://docs.pi.dev/latest/packages) for Meta Ads work. Use stock Pi, Git and Node.js 22.19+ with npm. No fork, build, SSH key or separate skill installer is required.

## Install

```sh
pi install git:github.com/neoromantics/pi-gtm@pi
pi
```

Keep the final `@pi`. It selects the native branch. On a new computer, use Pi’s `/login` if you haven't connected a model. Pick a number from the GTM menu or describe your goal. You can start from a report without desktop access or Meta credentials.

## Uninstall

Close Pi, then run the following in your terminal.

```sh
pi remove git:github.com/neoromantics/pi-gtm@pi
```

Start a fresh `pi` session. Pi removes the package registration and managed Git checkout. Normal Pi history, settings and separately authorized software or data stay yours.

## Try once

```sh
pi --no-session -e git:github.com/neoromantics/pi-gtm@pi
```

Exit to stop using the harness. Pi skips package registration and session storage but caches the checkout. Use a [disposable Pi directory](docs/pi.md#disposable-profile) to isolate that cache too.

## What loads

- **Meta Ads** offers five starting points, from account audits to experiment reviews.
- **Cua Driver** supplies desktop guidance at startup. Setup waits for a request or a task that requires desktop access. Persistent changes require permission.
- **Loop Guard** lets you steer or stop repeated tool calls.
- **Experience** keeps methods in the current Pi session on a fresh install. Use `/experience save` and `/experience load`. For reuse across sessions, launch `pi --experience-scope <alias>` in the same workspace.

See the [native guide](docs/pi.md) for updates, SSH, project installs and approval limits, or [experience](docs/experience.md) for storage options. For other agents, use the [portable branch](https://github.com/neoromantics/pi-gtm/tree/main).
