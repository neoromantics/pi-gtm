# Experience

When one step fails late in a task, Pi can remind the model which earlier steps worked. When a similar task comes up in another session, Pi can suggest a saved method and let the model decide whether it still applies.

After [installing the package](../README.md), start `pi` in your working directory. Use a fresh session per client. Choose where reusable methods belong before starting the session.

- For a private Pi library, keep `GTM_CLIENT` unset. Launch `pi --experience-scope <client-alias>` with a stable, non-sensitive label. Existing libraries from the fork remain available with the same Pi agent directory, working directory and scope.
- To share procedures across agents, set `GTM_CLIENT` to the client's alias for this invocation of Pi. Use that same alias with the portable CLI in the same workspace. Pi and the CLI now search and update the same methods. If `--experience-scope` is also supplied it must match. No private library is migrated. Unset the variable to return to private storage.

Run `/experience` to see the active mode and scope. Pi's transcript, tool evidence and branch notes stay in the session in both modes. For another agent to pick up the actual task, explicitly request a [GTM handoff](../skills/gtm/references/handoffs.md). The CLI records only submitted summaries and observations. The CLI cannot independently inspect tool history. Avoid reporting the same result through both interfaces.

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
- In a trusted project with session persistence, the latest 100 methods per scope live in `<agent-dir>/experience/<hash>.json` for private Pi use or `<GTM_HOME>/scopes/<hash>/methods.json` for shared use. The shared root defaults to `~/.local/state/pi-gtm`. The private default label is shared across sessions in the same directory. With `--no-session` or without project trust, the extension keeps its library in memory.
- Only general method text, IDs, counts, last result and update time belong in the library. Pi filters common sensitive patterns. Free text can still contain private information. Keep account identifiers, customer details, credentials and client-specific evidence out of reusable methods.
- A scope separates procedure lookups. Pi still has the conversation and tool history of any session you resume. Use separate sessions for separate clients. `--no-experience` disables native capture and recall without deleting history. A separately invoked CLI cannot see Pi's session flags.

See [Pi's extension API](https://docs.pi.dev/latest/extensions) for session state, tool registration and request context hooks.
