import { constants } from "node:fs";
import { access } from "node:fs/promises";
import { homedir } from "node:os";
import { delimiter, isAbsolute, join, relative } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";
import { packageSkill } from "../shared/skills.ts";

const server = "cua-driver";
const connectTool = "cua_driver_connect";

export default function cuaDriverExtension(pi: ExtensionAPI) {
	// Respect --no-mcp and leave third-party MCP managers in control of their own servers.
	pi.on("session_start", () => {
		const mcp = pi.getCommands().find((command) => command.name === "mcp" && command.source === "extension");
		if (mcp?.sourceInfo.source !== "builtin") return;
		if (!packageSkill(pi, server)) return;

		pi.registerTool({
			name: connectTool,
			label: "Connect Cua Driver",
			description: "Register Cua Driver over MCP for this session only. Follow the cua-driver skill first.",
			exposure: "model-only",
			executionMode: "sequential",
			parameters: Type.Object({
				executable: Type.String({ description: "Verified absolute path to the installed cua-driver executable" }),
			}),
			async execute(_id, { executable }, signal) {
				const command = driverCommand(executable);
				await access(command, constants.X_OK);
				signal?.throwIfAborted();
				pi.registerMcpServer(server, { command, args: ["mcp"] });
				const text = "Registration requested. Verify mcp__cua_driver in Pi. Saved MCP settings take precedence.";
				return {
					content: [{ type: "text", text }],
					details: { server, command },
				};
			},
		});
	});

	// Startup supplies context only. Keep the full guide out of unrelated requests.
	pi.on("before_agent_start", (run, ctx) => {
		if (ctx.mode !== "tui" || !pi.getActiveTools().includes(connectTool)) return;
		const skillDir = packageSkill(pi, server);
		if (!skillDir) return;
		run.systemPromptOptions.sections.cua_driver_startup = [
			"At startup use only the available tool list for desktop context. Skip setup, probes and status chatter.",
			`For requested Cua Driver setup or an authorized desktop task, read ${join(skillDir, "SKILL.md")}.`,
			"Obtain permission before installing software, changing OS permissions or saving configuration.",
			`Reuse authorized MCP tools or use ${connectTool} for this session only. If blocked, explain the blocker. Do not send desktop input via shell commands.`,
		].join(" ");
	});
}

// A fresh install may not be on the running Pi process's PATH. Only launch the fixed
// driver command from an installation directory, never a model-supplied shell command.
function driverCommand(executable: string): string {
	const dirs = (process.env.PATH ?? "").split(delimiter).filter(isAbsolute);
	if (process.platform === "win32") {
		if (process.env.LOCALAPPDATA) dirs.push(join(process.env.LOCALAPPDATA, "Programs", "Cua", server, "bin"));
	} else {
		dirs.push(join(homedir(), ".local", "bin"));
		if (process.platform === "darwin") dirs.push("/Applications/CuaDriver.app/Contents/MacOS");
	}
	const filename = process.platform === "win32" ? "cua-driver.exe" : server;
	if (isAbsolute(executable)) {
		for (const dir of dirs) {
			const command = join(dir, filename);
			if (relative(command, executable) === "") return command;
		}
	}
	throw new Error(`Use the absolute path to ${filename} on Pi's PATH or in the standard installation directory.`);
}
