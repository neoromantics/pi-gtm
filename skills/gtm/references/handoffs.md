# Save a handoff or a method

Run the skill's command from the same working directory for a given client. Use the same `--client` and `--task` options throughout. Choose short aliases of 1–64 lowercase letters, digits, underscores or hyphens starting with a letter or digit. The default task is `main`. Methods are shared across that client's tasks in this workspace.

Read JSON from stdout. A nonzero exit with a JSON error on stderr means stop and review the cause. Send writes as a single JSON object on standard input, never as command arguments. Use a safe input channel, with no shell interpolation. Keep credentials, URLs, customer data, raw tool results, scripts and identifiers out. The host may log tool input.

## Current work

`gtm resume` returns the full checkpoint or `null` with revision zero. `gtm context [query]` omits the evidence and suggests up to three methods based on the query or current goal. If a handoff is missing, compare the returned `scopeId`, task and storage root across agents before starting over. Recheck sources and dates before acting. Use separate tasks for unrelated goals.

`gtm checkpoint` replaces the whole snapshot. Carry forward evidence still needed for the next decision. Supply only these fields.

| Field | Meaning |
| --- | --- |
| `revision` | Number from the latest read, zero for a new task. Use the new revision returned after saving. |
| `goal` | Decision or outcome, up to 240 characters. |
| `status` | `active`, `blocked` or `complete`. |
| `progress` | Last confirmed state, constraints and what is still uncertain, up to 600 characters. |
| `evidence` | Array of up to 12 objects with `source` (up to 160 characters, include period or observation time) and `finding` (up to 400). Empty is allowed for unfinished work. |
| `next` | Next useful step, up to 300 characters. Required until complete. |
| `questions` | Optional array of up to five unresolved questions, each up to 240 characters. |
| `pending` | Optional description of a possible side effect, up to 300 characters. |
| `resolution` | Only to clear a previous pending action. Supply a fresh `source` and `finding` object. It becomes another evidence entry. |

Use short single-line text. A complete task needs evidence and no outstanding work. Omit `next`, `pending` and open questions when complete. If another writer advanced the revision, read again and reconcile. Never force a stale replacement.

When tracking a consequential change, save `pending` before issuing it. If this fails, resolve the conflict before proceeding. Before acting, verify the target and obtain the required user confirmation. A checkpoint cannot grant it. Afterward, read the current state independently. Clear `pending` only with a resolution explaining the observed outcome. Leave room for that entry in the 12 observations. If uncertain, preserve the exact pending text and ask for help. Never replace it with another action.

## Reusable procedures

Keep client-specific evidence in the checkpoint. Only generalize an observed, repeatable success. The CLI has no access to the conversation or tool trace and cannot prove what happened.

- `gtm experience search [words]` lists recent titles or ranks matches. Explicit searches include methods whose latest attempt failed. `gtm experience load <id>` retrieves a method for review. Recheck its conditions and exceptions before using it.
- `gtm experience save` takes `revision` and `method`. Supply the latest task revision with supporting evidence and no unresolved action. The method needs `goal` (100 characters), `when` (180), `steps` (2–8 ordered steps, at least two distinct), `why`, `verify` and `exceptions`. Limits are maxima. Each step and remaining field allows 200 characters. All strings need at least three characters. Use generic prose without names, paths, coordinates, IDs or commands.
- `gtm experience report` takes `revision`, `id`, `updated` from the loaded method and `result` of `worked` or `failed`. Checkpoint fresh evidence of an actual application first. A failure suppresses automatic suggestions until a reported success. Record execution separately from business impact. Never vote twice or resubmit after an uncertain write.
