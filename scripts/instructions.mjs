// Fallback for hosts that read a Markdown instruction file but cannot discover skills.
// Only append and truncate an exact suffix. Never regenerate the user's file.
import { constants } from "node:fs";
import { mkdir, open, readFile, rmdir, unlink } from "node:fs/promises";
import { dirname, extname, join } from "node:path";
import { checkDirectory, source, stat } from "./install.mjs";

const marker = "<!-- pi-gtm:";

function block(created) {
	return (created ? "" : "\n\n") + [
		marker + "begin:v1:" + (created ? "created" : "appended") + " -->",
		"For GTM work or a GTM handoff, read " + join(source, "gtm", "SKILL.md") + ".",
		"For Meta Ads, read " + join(source, "meta-ads", "SKILL.md") + ".",
		"For authorized desktop setup, read " + join(source, "cua-driver", "SKILL.md") + ".",
		"On a greeting in this GTM workspace, offer the GTM menu. Respect the host's permission checks.",
		marker + "end -->",
		"",
	].join("\n");
}

async function snapshot(file) {
	const info = await stat(file);
	if (!info) return { text: "", state: "absent" };
	if (!info.isFile() || info.nlink !== 1n || info.size > 2097152n) {
		throw new Error("Choose a regular unlinked Markdown instruction file under 2 MiB.");
	}
	const bytes = await readFile(file);
	const text = bytes.toString("utf8");
	if (!Buffer.from(text).equals(bytes) || text.includes("\0")) throw new Error("Expected UTF-8 Markdown.");
	let state = "unmanaged";
	if (text === block(true)) state = "created";
	else if (text.endsWith(block(false)) && !text.slice(0, -block(false).length).includes(marker)) state = "appended";
	else if (text.includes(marker) || text.includes(join(source, "gtm", "SKILL.md"))) state = "conflict";
	return { info, text, state };
}

export async function manageInstructions(action, file, { preview }) {
	if (extname(file).toLowerCase() !== ".md" || /[\r\n<>]/.test(source)) throw new Error("Use a Markdown instruction path.");
	await checkDirectory(dirname(file));
	const lock = file + ".pi-gtm.lock";
	const write = action !== "status" && !preview;
	if (write) await mkdir(lock, { mode: 0o700 });
	try {
		const { info, text, state } = await snapshot(file);
		const report = { action, file, before: state, preview };
		if (action === "status") return report;
		if (state === "conflict") throw new Error("Existing GTM instructions were edited, moved or installed separately. Review the block manually.");
		const managed = state === "created" || state === "appended";
		if ((action === "install") === managed) return { ...report, change: "none" };
		const change = action === "install" ? (info ? "append" : "create") : (state === "created" ? "delete" : "truncate");
		if (action === "install" && Buffer.byteLength(text + block(!info)) > 2097152) {
			throw new Error("The added block would exceed the instruction file size limit.");
		}
		if (!write) return { ...report, change };
		if (!info) {
			const handle = await open(file, "wx", 0o600);
			try {
				await handle.writeFile(block(true));
			} finally {
				await handle.close();
			}
		} else {
			const flags = constants.O_RDWR | (constants.O_NOFOLLOW ?? 0) | (change === "append" ? constants.O_APPEND : 0);
			const handle = await open(file, flags);
			try {
				const live = await handle.stat({ bigint: true });
				if (live.dev !== info.dev || live.ino !== info.ino || live.nlink !== 1n || (await handle.readFile("utf8")) !== text) {
					throw new Error("Instruction file changed. Recheck it before continuing.");
				}
				if (change === "append") await handle.appendFile(block(false));
				else if (change === "truncate") await handle.truncate(Buffer.byteLength(text) - Buffer.byteLength(block(false)));
				else {
					const current = await stat(file);
					if (current?.dev !== live.dev || current.ino !== live.ino || current.mtimeNs !== live.mtimeNs) {
						throw new Error("Instruction file was replaced or edited during removal.");
					}
					await unlink(file);
				}
			} finally {
				await handle.close();
			}
		}
		return { ...report, change };
	} finally {
		if (write) await rmdir(lock);
	}
}
