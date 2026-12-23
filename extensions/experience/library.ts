// Pi describes its tool arguments and decides whether persistence is allowed.
// Storage, validation, ranking and counters are shared with the portable skill.
import { createHash } from "node:crypto";
import { join } from "node:path";
import { type ExtensionContext, getAgentDir } from "@earendil-works/pi-coding-agent";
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

export class ExperienceLibrary extends MethodLibrary {
	readonly scope: string;
	readonly label: string;
	readonly shared: boolean;

	constructor(ctx: ExtensionContext, label: string) {
		const client = process.env.GTM_CLIENT;
		if (client !== undefined && label && label !== client) {
			throw new Error("Conflicting GTM_CLIENT and --experience-scope. Choose one client for this session.");
		}
		// Sharing is opt-in. Never move or implicitly import an existing private library.
		const paths = client === undefined ? undefined : sharedPaths(ctx.cwd, client);
		const scope = paths?.scope ?? createHash("sha256").update(ctx.cwd).update("\0").update(label).digest("hex");
		const persistent = ctx.isProjectTrusted() && Boolean(ctx.sessionManager.getSessionFile());
		const file = persistent ? (paths?.methods ?? join(getAgentDir(), "experience", scope + ".json")) : undefined;
		super(file);
		this.label = client ?? label;
		this.scope = scope;
		this.shared = persistent && Boolean(paths);
	}
}
