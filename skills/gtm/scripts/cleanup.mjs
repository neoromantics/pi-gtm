// Erasure is deliberately separate from detaching skills. A scope may be used by several hosts.
import { createHash } from "node:crypto";
import { lstat, mkdir, readdir, realpath, rmdir, unlink } from "node:fs/promises";
import { join, relative } from "node:path";
import { resume } from "./checkpoints.mjs";
import { MethodLibrary } from "./methods.mjs";
import { scopeDirectory } from "./storage.mjs";

async function inspect(path, directory) {
	const info = await lstat(path, { bigint: true });
	if (!(directory ? info.isDirectory() : info.isFile() && info.nlink === 1n) || relative(await realpath(path), path)) {
		throw new Error("Refusing linked or unexpected client state.");
	}
	return [info.dev, info.ino, info.size, info.mtimeNs].join("/");
}

async function inventory(dir) {
	await inspect(dir, true);
	const files = new Map();
	let methods = 0;
	let tasks = 0;
	let hasTasksDir = false;
	for (const name of (await readdir(dir)).sort()) {
		const path = join(dir, name);
		if (name === "methods.json") {
			files.set(path, await inspect(path, false));
			methods = (await new MethodLibrary(path).list()).length;
		} else if (name === "tasks") {
			await inspect(path, true);
			hasTasksDir = true;
			for (const task of (await readdir(path)).sort()) {
				if (!/^task-[a-z0-9][a-z0-9_-]{0,63}\.json$/.test(task)) {
					throw new Error("A writer or an unexpected task file is present. Cleanup stopped.");
				}
				const file = join(path, task);
				files.set(file, await inspect(file, false));
				const state = await resume(file);
				if (!state || state.pending) throw new Error("Resolve the pending action or changed task before cleanup.");
				tasks++;
			}
		} else if (name !== ".cleanup.lock") {
			throw new Error("A writer or an unexpected entry is present. Cleanup stopped.");
		}
	}
	// Bind the preview to this scope and these exact file revisions, without returning client contents.
	const token = createHash("sha256").update(JSON.stringify([dir, hasTasksDir, ...files])).digest("hex");
	return { files, methods, tasks, token, hasTasksDir };
}

export async function cleanup(scope, confirmation) {
	const dir = scopeDirectory(scope);
	const lock = join(dir, ".cleanup.lock");
	try {
		await inspect(dir, true);
	} catch (error) {
		if (error.code === "ENOENT") return { present: false, erased: false };
		throw error;
	}
	if (confirmation === undefined) {
		if ((await readdir(dir)).includes(".cleanup.lock")) throw new Error("Cleanup already in progress.");
		const { methods, tasks, token } = await inventory(dir);
		return { present: true, tasks, methods, token, erased: false };
	}
	if (!/^[a-f0-9]{64}$/.test(confirmation)) throw new Error("Supply the token from data preview.");
	await mkdir(lock, { mode: 0o700 });
	try {
		const { files, token, hasTasksDir } = await inventory(dir);
		if (confirmation !== token) throw new Error("Wrong scope or changed state. Run data preview again.");
		for (const [file, fingerprint] of files) {
			if (await inspect(file, false) !== fingerprint) throw new Error("State changed during cleanup. Inspect remaining files.");
			await unlink(file);
		}
		if (hasTasksDir) await rmdir(join(dir, "tasks"));
	} finally {
		await rmdir(lock);
	}
	await rmdir(dir);
	return { erased: true };
}
