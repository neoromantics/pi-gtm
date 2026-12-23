import { homedir } from "node:os";
import { join, resolve } from "node:path";
import {
	type ExtensionAPI,
	type ExtensionContext,
	getDocsPath,
	isReadToolResult,
} from "@earendil-works/pi-coding-agent";
import { Text } from "@earendil-works/pi-tui";
import { packageSkill, sameFile } from "../shared/skills.ts";
import { MetaAdsGuard } from "./approval.ts";

const START_ENTRY_TYPE = "meta-ads-start";

interface StartMenuEntryData {
	lines: readonly string[];
}

// The start entry isn't part of the LLM conversation. Give the model the same choices so a number alone works.
const startingPoints = [
	"1. Audit a Meta Ads account and prioritize opportunities",
	"2. Find out why acquisition costs or lead quality changed",
	"3. Check conversion tracking and attribution",
	"4. Turn a customer need into ad hooks and a creative brief",
	"5. Plan the next experiment or review a completed test",
];

const startingMenuLines = [
	"What GTM work should we tackle?",
	...startingPoints,
	"Pick a number or describe your goal.",
];

export default function metaAdsExtension(pi: ExtensionAPI) {
	let accessGuide: string | undefined;
	const guard = new MetaAdsGuard();
	let confirmTail: Promise<void> = Promise.resolve();

	const enqueueConfirm = <T>(fn: () => Promise<T>): Promise<T> => {
		const run = confirmTail.then(fn, fn);
		confirmTail = run.then(
			() => undefined,
			() => undefined,
		);
		return run;
	};

	const appendStartMenuIfFresh = (ctx: ExtensionContext) => {
		const hasConversation = ctx.sessionManager
			.getBranch()
			.some(
				(entry) =>
					(entry.type === "message" && entry.message.role === "user") ||
					entry.type === "custom_message" ||
					entry.type === "compaction" ||
					entry.type === "branch_summary" ||
					(entry.type === "custom" && entry.customType === START_ENTRY_TYPE),
			);
		if (hasConversation) return;
		pi.appendEntry<StartMenuEntryData>(START_ENTRY_TYPE, { lines: startingMenuLines });
	};

	pi.registerEntryRenderer<StartMenuEntryData>(START_ENTRY_TYPE, (entry, _options, theme) => {
		const lines =
			entry.data && Array.isArray(entry.data.lines) && entry.data.lines.every((line) => typeof line === "string")
				? entry.data.lines
				: undefined;
		if (!lines || lines.length === 0) return undefined;
		const [heading, ...rest] = lines;
		const promptLine = rest.at(-1);
		const items = promptLine !== undefined ? rest.slice(0, -1) : rest;
		const formatted = [
			theme.bold(theme.fg("accent", heading)),
			...items,
			...(promptLine !== undefined ? [theme.fg("muted", promptLine)] : []),
		].join("\n");
		return new Text(formatted, 1, 0);
	});

	pi.on("session_start", (event, ctx) => {
		guard.reset();
		const skillDir = packageSkill(pi, "meta-ads");
		accessGuide = skillDir && join(skillDir, "references", "access.md");
		if (skillDir && ctx.mode === "tui" && (event.reason === "startup" || event.reason === "new")) {
			appendStartMenuIfFresh(ctx);
		}
	});

	pi.on("before_agent_start", (event, ctx) => {
		if (!accessGuide || ctx.mode !== "tui") return;
		const hasStartMenu = ctx.sessionManager
			.getBranch()
			.some((entry) => entry.type === "custom" && entry.customType === START_ENTRY_TYPE);

		event.systemPromptOptions.sections.meta_ads_welcome = (
			hasStartMenu
				? [
						"The opening chat message offered the user these GTM choices:",
						...startingPoints,
						"On a greeting or capabilities question, lead with GTM work. Invite the user to pick a number or describe a goal without repeating the full menu unless asked.",
						"Treat a bare number as a menu choice unless it answers a more recent question or list.",
						"Use the meta-ads skill for a chosen GTM task. Handle specific requests directly.",
					]
				: [
						"On a greeting or capabilities question, lead with GTM work and offer these starting points or invite the user to describe a goal:",
						...startingPoints,
						"Use the meta-ads skill for a chosen GTM task. Handle specific requests directly.",
					]
		).join("\n");
	});

	// Approval prompts remain active even if the user filters out the skill.
	pi.on("tool_call", async (event, ctx) => {
		const toolInfo = pi.getAllTools().find((tool) => tool.name === event.toolName);
		const decision = guard.evaluateToolCall(event, toolInfo);
		if (decision.kind === "allow") return undefined;
		if (decision.kind === "block") return { block: true, reason: decision.reason };

		if (!ctx.hasUI) {
			return {
				block: true,
				reason: `${decision.title}: explicit user confirmation is required (no interactive UI available).`,
			};
		}

		if (ctx.signal?.aborted) {
			return { block: true, reason: `${decision.title} aborted.` };
		}

		const approved = await enqueueConfirm(() => {
			if (ctx.signal?.aborted) return Promise.resolve(false);
			return ctx.ui.confirm(decision.title, decision.message, ctx.signal ? { signal: ctx.signal } : undefined);
		});

		if (!approved || ctx.signal?.aborted) {
			return {
				block: true,
				reason: `${decision.title} was not approved. Stop this change. Do not retry through another tool.`,
			};
		}

		return undefined;
	});

	// Discovery can change after startup. Track CUA observations and supplement direct reads of our access guide.
	pi.on("tool_result", (event, ctx) => {
		const toolInfo = pi.getAllTools().find((tool) => tool.name === event.toolName);
		guard.recordToolResult(event, toolInfo);

		if (!accessGuide || !isReadToolResult(event) || event.isError || event.parentToolCallId) return;
		const { path, offset, limit } = event.input;
		if (typeof path !== "string" || (offset !== undefined && offset !== 1) || limit !== undefined) return;
		const file = path.startsWith("~/") ? join(homedir(), path.slice(2)) : resolve(ctx.cwd, path);
		if (!sameFile(file, accessGuide)) return;

		return {
			content: [...event.content, { type: "text" as const, text: describeDiscovery(pi) }],
			structuredContent: event.structuredContent,
		};
	});
}

function describeDiscovery(pi: ExtensionAPI): string {
	const active = pi.getActiveTools();
	const tools = pi.getAllTools();
	const discovery = ["tool_search", "codemode"].filter(
		(name) => active.includes(name) && tools.some((tool) => tool.name === name && tool.reachesTools),
	);
	const mcp = pi.getCommands().find((command) => command.source === "extension" && command.name === "mcp");
	const lines = [
		"\n[Pi session when this guide was read]",
		discovery.length
			? `Tool discovery is available via ${discovery.join(" and ")}.`
			: "Neither tool_search nor codemode is active for discovery.",
	];
	if (mcp?.sourceInfo.source === "builtin") {
		lines.push(`Pi's /mcp command is available. Setup details are in ${join(getDocsPath(), "mcp.md")}.`);
	} else {
		lines.push(mcp ? "A third-party extension provides /mcp." : "The /mcp command is unavailable.");
	}
	if (pi.getPendingNamespaces().some(({ namespace }) => namespace.name.startsWith("mcp__"))) {
		lines.push("Some MCP servers are still connecting.");
	}
	return lines.join("\n");
}
