# Offload the GTM harness

For the default native installation, exit Pi and run `pi remove git:github.com/neoromantics/pi-gtm@pi`. Use the [native guide](docs/pi.md#remove-the-native-package) for a different source or scope. **Stop here for Pi.** The skill and Markdown removal steps below apply only to separate portable installations. Optional data erasure also affects Pi sessions that share that client library.

Use the same checkout, destination and scope as installation. Default to the current project when the scope is clear. If both personal and project installs exist and the request is ambiguous, ask which to remove. A shared skills directory can affect several agents. For a preview request, stop before any removal.

**Detach first. Preserve user work.** Offloading removes the registration, preserving client checkpoints, reusable methods, account data and the source checkout. Do not uninstall shared software, revoke OS permissions, edit MCP connections, clear other tools or erase conversations.

## Find the registration

Use the path from the installation report or the host's documented discovery settings. Do not search unrelated directories or private sessions. Set `HARNESS` to the absolute path of the trusted checkout. Set `SKILLS` to the absolute, real directory that contains the installed skills. Use equivalent argument passing for the current platform.

```sh
node "$HARNESS/scripts/harness.mjs" status --skills-dir "$SKILLS"
node "$HARNESS/scripts/harness.mjs" uninstall --skills-dir "$SKILLS" --dry-run
```

Read `before` and `wouldRemove` before proceeding. Check the scope and whether another installation would still supply these skills.

- **Managed links and copies** use the receipt. The installer checks their identities and the contents of copies. Leave unrelated names alone. A replaced link, edited copy or invalid receipt requires review. Preserve user edits. Never force removal or edit the receipt to make it pass.
- **Manual links** predate the receipt or were added independently. If the user requests removal of these harness links too, repeat the preview with `--include-manual-links`. Apply that flag to the actual uninstall only for the same approved set. It matches only the three named symlinks into this checkout. Pre-existing parent directories stay in place.
- **Native packages or an earlier third-party installer** use their own documented removal command for this exact package and scope. Do not remove shared installer directories or other packages. Verify the registration disappeared. For an earlier unmarked instruction, remove only a change supported by the original installation record or an unambiguous diff. Report anything uncertain.
- **Session-only use** leaves no persistent registration. Start a new conversation without loading the guides.

## Apply the selected removal

For managed skills, use the same options as the preview, omitting only `--dry-run`.

```sh
node "$HARNESS/scripts/harness.mjs" uninstall --skills-dir "$SKILLS"
node "$HARNESS/scripts/harness.mjs" status --skills-dir "$SKILLS"
```

Removal deletes the receipt and prunes only empty directories created by this installation. A stale installation lock requires checking that no installer is running. Never delete a directory recursively to fix a lock.

For the Markdown fallback, use the original absolute instruction path as `FILE` instead.

```sh
node "$HARNESS/scripts/harness.mjs" status --instructions-file "$FILE"
node "$HARNESS/scripts/harness.mjs" uninstall --instructions-file "$FILE" --dry-run
node "$HARNESS/scripts/harness.mjs" uninstall --instructions-file "$FILE"
node "$HARNESS/scripts/harness.mjs" status --instructions-file "$FILE"
```

The exact appended block is removed. A file created solely for this block is deleted only while still unchanged. If someone moved or edited the block, preserve the file and report the conflict for review.

Report what was removed and what remains. Refresh the host or start a new conversation so instructions already loaded in the current context cannot influence new work. A previous transcript can still contain instructions if resumed.

## Optional permanent data erasure

Skip this section unless the user separately requests deletion of the specified client's shared data. This affects **all tasks and reusable procedures for that client in this workspace across agents**. Never infer consent to erase from a request to uninstall. Private native session histories and libraries are outside this operation.

Stop active writers. Run in the exact original client workspace with the same state root. Set `CLIENT` to the requested non-sensitive alias.

```sh
node "$HARNESS/skills/gtm/scripts/gtm.mjs" data preview --client "$CLIENT"
```

Review the returned scope and counts with the user and get explicit confirmation before deletion. If the scope is absent, stop. If there is a pending change, resolve it with evidence first. Do not discard a pending action or override locks. Set `TOKEN` to that preview's token only after confirmation.

```sh
node "$HARNESS/skills/gtm/scripts/gtm.mjs" data erase "$TOKEN" --client "$CLIENT"
```

A changed scope or revision needs a new preview. Report any partial failure. Do not erase unrelated files or the entire state root.
