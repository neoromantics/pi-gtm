#!/usr/bin/env node
import { isAbsolute, resolve, sep } from "node:path";
import { parseArgs } from "node:util";
import { manageSkills, source } from "./install.mjs";
import { manageInstructions } from "./instructions.mjs";

const help = [
	"node scripts/harness.mjs <install|status|uninstall> --skills-dir <absolute directory> [--dry-run]",
	"  install --copy                   Copy instead of linking skills",
	"  uninstall --include-manual-links Also unlink exact links into this checkout",
	"node scripts/harness.mjs <install|status|uninstall> --instructions-file <absolute Markdown file> [--dry-run]",
	"Choose one mode. No command edits client data, software, account access or MCP settings.",
].join("\n");

async function main() {
	const { values, positionals, tokens } = parseArgs({
		allowPositionals: true,
		tokens: true,
		options: {
			"skills-dir": { type: "string" },
			"instructions-file": { type: "string" },
			copy: { type: "boolean" },
			"include-manual-links": { type: "boolean" },
			"dry-run": { type: "boolean" },
			help: { type: "boolean", short: "h" },
		},
	});
	if (values.help || !process.argv.slice(2).length) return console.log(help);
	const [action] = positionals;
	const options = tokens.filter((t) => t.kind === "option").map((t) => t.name);
	const directory = values["skills-dir"];
	const file = values["instructions-file"];
	const manual = values["include-manual-links"];
	if (positionals.length !== 1 || !["install", "status", "uninstall"].includes(action) ||
		options.length !== new Set(options).size || (file === undefined) === (directory === undefined) ||
		!isAbsolute(file ?? directory) || (values.copy && (!directory || action !== "install")) ||
		(manual && (!directory || action !== "uninstall"))) throw new Error(help);
	const target = resolve(file ?? directory);
	if (target === source || target.startsWith(source + sep)) throw new Error("The source skills cannot be an installation target.");
	const flags = { preview: Boolean(values["dry-run"]), copy: Boolean(values.copy), manual: Boolean(manual) };
	const manage = directory ? manageSkills : manageInstructions;
	console.log(JSON.stringify(await manage(action, target, flags), null, 2));
}

main().catch((error) => {
	console.error(JSON.stringify({ error: error.message }));
	process.exitCode = 1;
});
