// Resolve guides from this package only when Pi actually loaded them.
import { realpathSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const skills = fileURLToPath(new URL("../../skills/", import.meta.url));

export function packageSkill(pi: ExtensionAPI, name: "cua-driver" | "meta-ads" | "gtm"): string | undefined {
	const skill = pi.getCommands().find((entry) => entry.source === "skill" && entry.name === `skill:${name}`);
	if (!skill) return undefined;
	const file = join(skills, name, "SKILL.md");
	// A personal or project skill can shadow a package skill with the same name.
	return sameFile(skill.sourceInfo.path, file) ? dirname(file) : undefined;
}

export function sameFile(left: string, right: string): boolean {
	if (relative(left, right) === "") return true;
	try {
		return relative(realpathSync(left), realpathSync(right)) === "";
	} catch {
		return false;
	}
}
