// Pi describes its tool arguments and decides whether persistence is allowed.
// Storage, validation, ranking and counters are shared with the portable skill.
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { type ExtensionAPI, type ExtensionContext, getAgentDir } from "@earendil-works/pi-coding-agent";
import { type Static, Type } from "typebox";
import { MethodLibrary } from "../../skills/gtm/scripts/methods.mjs";
import { sharedPaths } from "../../skills/gtm/scripts/storage.mjs";

const line = (maxLength: number) => Type.String({ minLength: 3, maxLength, pattern: "\\S" });

export const procedureSchema = Type.Object(
	{
		goal: line(100),
		when: line(180),
		steps: Type.Array(line(200), { minItems: 2, maxItems: 8 }),
		why: line(200),
		verify: line(200),
		exceptions: line(200),
	},
	{ additionalProperties: false },
);

export const idSchema = Type.String({ pattern: "^[a-f0-9]{12}$" });
export interface Procedure {
	id: string;
	method: Static<typeof procedureSchema>;
	worked: number;
	failed: number;
	lastFailed: boolean;
	updated: number;
}

const SESSION_METHOD = "gtm-experience-method";
type MethodChange = { scope: string; id: string; item: Procedure | null };

function* branchChanges(ctx: ExtensionContext, scope: string) {
	for (const entry of ctx.sessionManager.getBranch()) {
		if (entry.type !== "custom" || entry.customType !== SESSION_METHOD) continue;
		const change = entry.data as MethodChange | undefined;
		if (change?.scope === scope) yield change;
	}
}

export class ExperienceLibrary extends MethodLibrary {
	readonly scope: string;
	readonly label: string;
	readonly shared: boolean;
	readonly sessionOnly: boolean;
	private readonly pi: ExtensionAPI;

	constructor(pi: ExtensionAPI, ctx: ExtensionContext, label: string) {
		const client = process.env.GTM_CLIENT;
		if (client !== undefined && label && label !== client) {
			throw new Error("Conflicting GTM_CLIENT and --experience-scope. Choose one client for this session.");
		}
		// Sharing is opt-in. Never move or implicitly import an existing private library.
		const paths = client === undefined ? undefined : sharedPaths(ctx.cwd, client);
		const scope = paths?.scope ?? createHash("sha256").update(ctx.cwd).update("\0").update(label).digest("hex");
		const canSave = ctx.isProjectTrusted() && Boolean(ctx.sessionManager.getSessionFile());
		let file: string | undefined;
		if (canSave) {
			const privateFile = join(getAgentDir(), "experience", scope + ".json");
			// Keep older default libraries accessible. New unscoped work stays in Pi's own session.
			file = paths?.methods ?? (label || existsSync(privateFile) ? privateFile : undefined);
		}
		super(file);
		this.pi = pi;
		this.label = client ?? label;
		this.scope = scope;
		this.shared = canSave && Boolean(paths);
		this.sessionOnly = canSave && !file;
		this.restoreBranch(ctx);
	}

	get location() {
		if (this.shared) return "shared GTM library";
		if (this.persistent) return "workspace library";
		return this.sessionOnly ? "this Pi session" : "memory only";
	}

	// Keep a single change per operation. Never import another branch or scope on /tree.
	restoreBranch(ctx: ExtensionContext) {
		if (this.persistent) return;
		const skipped = this.restoreLocal(this.sessionOnly ? branchChanges(ctx, this.scope) : []);
		if (skipped) ctx.ui.notify(`Skipped ${skipped} invalid method changes on this branch.`, "warning");
	}

	async add(method: Procedure["method"], signal?: AbortSignal): Promise<Procedure> {
		const item = await super.add(method, signal);
		this.recordChange(item.id, item);
		return item;
	}

	async report(
		id: string,
		result: "worked" | "failed" | "forget",
		signal?: AbortSignal,
		expectedUpdate?: number,
	): Promise<Procedure> {
		const item = await super.report(id, result, signal, expectedUpdate);
		this.recordChange(id, result === "forget" ? null : item);
		return item;
	}

	private recordChange(id: string, item: Procedure | null) {
		if (this.sessionOnly) this.pi.appendEntry<MethodChange>(SESSION_METHOD, { scope: this.scope, id, item });
	}
}
