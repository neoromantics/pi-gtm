# Experience

When a later step fails, Pi can remind the model which earlier steps worked. A saved method describes how to repeat the useful part. Run `/experience` to see where methods live. Use one session per client.

| Start Pi | Where you can reuse a method |
| --- | --- |
| `pi` on a fresh install | The current Pi session. Resume it from the same workspace to continue. |
| `pi --experience-scope <alias>` | Other sessions with that private label in the same workspace and Pi profile. |
| Set `GTM_CLIENT` before starting Pi | Other agents using that client, workspace and state root. |
| `pi --no-session` | Memory only. Exit to discard. |

Keep `GTM_CLIENT` unset for private work. If both options are supplied the labels must match. Choose a stable, non-sensitive alias before starting. The extension preserves existing private libraries, including older unlabelled ones. It never copies them into a new scope. Switching modes leaves original records where they were saved.

With default session storage, Pi records changes using [custom entries](https://docs.pi.dev/latest/extensions). On resume or `/tree` navigation it rebuilds methods from the selected branch. A method saved or forgotten on another branch does not change this branch. Named and shared libraries work across branches.

The transcript, tool evidence and branch notes stay in Pi. For another agent to pick up a task, explicitly request a [GTM handoff](../skills/gtm/references/handoffs.md). The CLI sees only submitted summaries and observations. Avoid reporting the same result through both interfaces.

## What happens during work

1. On a user prompt, Pi searches saved goals and conditions locally. The model sees up to three titles, IDs and execution counts. It can read a method for its conditions, steps, rationale, verification and exceptions.
2. Pi reconstructs recent actions from the active session branch. It folds repeated observations, skips tool discovery and simple shell waits, and keeps up to twelve steps. An error, unfinished nested call or incomplete script trace breaks the sequence, even when the outer tool returned normally.
3. After two distinct steps, Pi can remind the model once per request to check the effect. The model decides whether the evidence warrants a checkpoint, a reusable procedure or neither. A checkpoint keeps the observation, optional next step, tool names and source entry IDs in the session.
4. A later failure can bring the last checkpoint back into view. After compaction, branch navigation or resume, Pi supplies a short account of prior progress. It labels unconfirmed tool sequences separately. The model must check the current state before continuing.

If a useful sequence went unrecorded, run `/experience save` immediately after that request. This can recover a clean segment before an interruption or turn a session checkpoint into a procedure. It does not mine older sessions.

## Inspect and manage

| Command | Result |
| --- | --- |
| `/experience` | Show recent progress, the latest reported business outcome, the active scope and recent methods. |
| `/experience save [focus]` | Ask the model to save what worked in the last run as a procedure. Pi checks first that the run has a clean sequence of two distinct steps. Run it before starting new work. |
| `/experience load [id or words]` | Pick a method and have the model read it. `/experience load <id> <task>` also applies it to the task. Without arguments, choose from the list. |
| `/experience search <words>` | Look up methods, including ones whose last reported attempt failed. |
| `/experience show <id>` | Read the method and any recent execution evidence for it on this branch. |
| `/experience forget <id>` | Remove a method after confirmation. Existing session history stays intact. |

Both `save` and `load` require an idle session and an active `experience` tool. Each sends an ordinary user message and asks the model to call the tool. Use `show` to inspect a procedure locally without a model call.

After reading a method, the model can report `record` or `failed` with its ID and fresh evidence. A failure hides the method from automatic suggestions until a later reported success. Execution counts break ties in search. A separate `outcome` records business results on this branch and leaves execution counts unchanged. The counts reflect model reports, which can be wrong.

## Boundaries

- The extension adds context to scheduled requests. It starts no background model calls, replays no actions, grants no permissions and creates no skills. Using the memory tool takes ordinary agent turns and remains subject to Pi's tool controls.
- Up to 100 methods are available per library. In a trusted, persistent session, named or pre-existing private libraries live in `<agent-dir>/experience/<hash>.json`. Shared libraries live in `<GTM_HOME>/scopes/<hash>/methods.json` with `~/.local/state/pi-gtm` as the default root. With `--no-session` or without project trust, methods stay in memory and reset on branch navigation. Normal Pi history can still contain tool calls in a persistent session.
- Removing the package preserves Pi transcripts and separately saved libraries. Use `/experience forget <id>` before removal to remove an individual method from the active library. Prior history stays intact.
- Only general method text, IDs, counts, last result and update time belong in the library. Pi filters common sensitive patterns. Free text can still contain private information. Keep account identifiers, customer details, credentials and client-specific evidence out of reusable methods.
- A scope separates procedure lookups. Pi still has the conversation and tool history of any session you resume. Use separate sessions for separate clients. `--no-experience` disables native capture and recall without deleting history. A separately invoked CLI cannot see Pi's session flags.

See [Pi's extension API](https://docs.pi.dev/latest/extensions) for session state, tool registration and request context hooks.
