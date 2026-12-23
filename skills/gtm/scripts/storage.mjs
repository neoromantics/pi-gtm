// Local, per-workspace state. No session scanning and no directory enumeration.
import { createHash, randomUUID } from "node:crypto";
import { constants, realpathSync } from "node:fs";
import { lstat, mkdir, open, rename, rmdir, unlink } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, dirname, isAbsolute, join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const MAX_BYTES = 2 * 1024 * 1024;

function alias(value, name) {
	if (typeof value !== "string" || !/^[a-z0-9][a-z0-9_-]{0,63}$/.test(value)) {
		throw new Error("Supply a " + name + " alias of 1–64 lowercase letters, numbers, _ or -, starting with a letter or number.");
	}
	return value;
}

export function sharedPaths(cwd, client, task = "main") {
	alias(client, "client");
	alias(task, "task");
	const scope = createHash("sha256").update("gtm-v1\0").update(realpathSync(cwd)).update("\0").update(client).digest("hex");
	const dir = scopeDirectory(scope);
	return {
		scope,
		methods: join(dir, "methods.json"),
		checkpoint: join(dir, "tasks", "task-" + task + ".json"),
	};
}

export function scopeDirectory(scope) {
	if (!/^[a-f0-9]{64}$/.test(scope)) throw new Error("Invalid workspace scope.");
	const root = process.env.GTM_HOME ?? join(homedir(), ".local", "state", "pi-gtm");
	if (!isAbsolute(root)) throw new Error("GTM_HOME must be an absolute path.");
	return join(root, "scopes", scope);
}

export async function readJson(file) {
	let handle;
	try {
		handle = await open(file, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
	} catch (error) {
		if (error.code === "ENOENT") return undefined;
		throw error;
	}
	try {
		const info = await handle.stat();
		if (!info.isFile() || info.size > MAX_BYTES) throw new Error("Invalid state file type or size.");
		try {
			return JSON.parse(await handle.readFile("utf8"));
		} catch (error) {
			if (error instanceof SyntaxError) throw new Error("Invalid saved JSON. The file was left unchanged.");
			throw error;
		}
	} finally {
		await handle.close();
	}
}

// Directory creation is exclusive. Don't steal a lock from a paused writer.
// A crash before rename leaves the previous complete snapshot in place.
async function acquire(file, signal) {
	const lock = file + ".lock";
	await mkdir(dirname(file), { recursive: true, mode: 0o700 });
	for (let attempt = 0; ; attempt++) {
		signal?.throwIfAborted();
		try {
			await mkdir(lock, { mode: 0o700 });
			return () => rmdir(lock);
		} catch (error) {
			if (error.code !== "EEXIST") throw error;
			if (attempt >= 6) throw new Error("State is busy. Check for an active writer before inspecting " + lock);
			await delay(25 * (attempt + 1), undefined, { signal });
		}
	}
}

export async function withLockedJson(file, signal, visit) {
	signal?.throwIfAborted();
	const release = await acquire(file, signal);
	try {
		// Check inside our own lock. Cleanup either sees this writer and stops
		// or claims the whole scope first and prevents a new task appearing.
		const parent = dirname(file);
		const scope = basename(parent) === "tasks" ? dirname(parent) : parent;
		try {
			await lstat(join(scope, ".cleanup.lock"));
			throw new Error("Client state cleanup in progress. No write was made.");
		} catch (error) {
			if (error.code !== "ENOENT") throw error;
		}
		return await visit(await readJson(file));
	} finally {
		await release();
	}
}

export function updateJson(file, signal, change) {
	return withLockedJson(file, signal, async (previous) => {
		const { data, result } = change(previous);
		const json = JSON.stringify(data);
		if (Buffer.byteLength(json) > MAX_BYTES) throw new Error("State exceeds the file size limit.");
		const temp = file + "." + randomUUID() + ".tmp";
		const handle = await open(temp, "wx", 0o600);
		try {
			try {
				await handle.writeFile(json, { signal });
				await handle.sync();
			} finally {
				await handle.close();
			}
			signal?.throwIfAborted();
			await rename(temp, file);
		} catch (error) {
			await unlink(temp).catch(() => {});
			throw error;
		}
		return result;
	});
}
