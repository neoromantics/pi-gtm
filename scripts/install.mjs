// Only these three immediate children can be managed. Paths in a receipt
// are checked against the caller's destination, never used as deletion targets.
import { lstat, mkdir, open, readlink, realpath, rmdir, symlink, unlink } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { readJson } from "../skills/gtm/scripts/storage.mjs";
import { copySkill, removeCopy, treeDigest } from "./copy.mjs";

export const source = await realpath(fileURLToPath(new URL("../skills/", import.meta.url)));
const skills = ["gtm", "meta-ads", "cua-driver"];
const receiptName = ".pi-gtm-install.json";

export async function stat(path) {
	try {
		return await lstat(path, { bigint: true });
	} catch (error) {
		if (error.code === "ENOENT") return undefined;
		throw error;
	}
}

function identity(info) {
	return [info.dev, info.ino, info.birthtimeNs].join("/");
}

export async function checkDirectory(dir) {
	if (!(await stat(dir))?.isDirectory() || relative(await realpath(dir), dir)) {
		throw new Error("Choose the real directory rather than a redirected path: " + dir);
	}
}

async function missingDirectories(dir) {
	if (!isAbsolute(dir) || dir === dirname(dir) || dir === source || dir.startsWith(source + sep)) {
		throw new Error("Choose an absolute discovery directory outside the source skill tree.");
	}
	const missing = [];
	while (!(await stat(dir))) {
		if (missing.length === 2) throw new Error("Select a skills directory inside an existing project or user directory.");
		missing.unshift(dir);
		dir = dirname(dir);
	}
	await checkDirectory(dir);
	return missing;
}

async function readReceipt(dir) {
	const file = join(dir, receiptName);
	const info = await stat(file);
	if (!info) return undefined;
	if (!info.isFile() || info.nlink !== 1n || info.size > 8192n) throw new Error("Unexpected installation receipt.");
	const record = await readJson(file);
	if (record?.version !== 1 || record.dir !== dir || record.source !== source ||
		record.directoryId !== identity(await stat(dir)) ||
		!Array.isArray(record.created) || record.created.length > 2 ||
		!record.created.every((id) => typeof id === "string") ||
		!Array.isArray(record.entries) || record.entries.length < 1 || record.entries.length > skills.length ||
		!record.entries.every((entry) => skills.includes(entry?.name) && typeof entry.id === "string" &&
			(entry.mode === "link" || (entry.mode === "copy" && /^[a-f0-9]{64}$/.test(entry.digest)))) ||
		new Set(record.entries.map((entry) => entry.name)).size !== record.entries.length) {
		throw new Error("Invalid receipt or different checkout or destination. Inspect " + file + " before continuing.");
	}
	return record;
}

async function matchesLink(path, name) {
	const expected = join(source, name);
	if (relative(resolve(dirname(path), await readlink(path)), expected)) return false;
	try {
		return relative(await realpath(path), expected) === "";
	} catch (error) {
		if (error.code === "ENOENT" || error.code === "ELOOP") return false;
		throw error;
	}
}

async function classify(dir, name, owner) {
	const path = join(dir, name);
	const info = await stat(path);
	if (!info) return { name, state: "absent" };
	const id = identity(info);
	if (owner && owner.id !== id) return { name, state: "replaced" };
	if (info.isSymbolicLink() && await matchesLink(path, name)) {
		if (!owner) return { name, state: "manual-link", id, mode: "link" };
		if (owner.mode === "link") return { ...owner, state: "managed" };
	}
	if (owner?.mode === "copy" && info.isDirectory() && await treeDigest(path) === owner.digest) {
		return { ...owner, state: "managed" };
	}
	return { name, state: owner ? "modified" : "unrelated" };
}

async function inspect(dir) {
	const receipt = await readReceipt(dir);
	const entries = [];
	for (const name of skills) {
		const owner = receipt?.entries.find((entry) => entry.name === name);
		entries.push(await classify(dir, name, owner));
	}
	return { receipt, entries };
}

async function detach(dir, entry) {
	await checkDirectory(dir);
	const current = await classify(dir, entry.name, entry);
	if (current.state !== "managed") throw new Error("Entry changed during removal: " + entry.name);
	const path = join(dir, entry.name);
	if (entry.mode === "copy") await removeCopy(path, entry.digest);
	else await unlink(path);
}

async function install(dir, names, copy, created) {
	const entries = [];
	const path = join(dir, receiptName);
	try {
		for (const name of names) {
			const src = join(source, name);
			const dest = join(dir, name);
			if (!(await stat(join(src, "SKILL.md")))?.isFile()) throw new Error("Missing skill: " + name);
			const digest = copy ? await treeDigest(src) : undefined;
			if (copy) await copySkill(src, dest, digest);
			else await symlink(src, dest, "dir");
			entries.push({ name, id: identity(await stat(dest)), mode: copy ? "copy" : "link", digest });
		}
		const record = { version: 1, dir, source, directoryId: identity(await stat(dir)), created, entries };
		const payload = JSON.stringify(record, null, 2) + "\n";
		if (Buffer.byteLength(payload) > 8192) throw new Error("Installation paths are too long to record safely.");
		const handle = await open(path, "wx", 0o600);
		try {
			await handle.writeFile(payload);
			await handle.sync();
		} catch (error) {
			if (identity(await stat(path)) === identity(await handle.stat({ bigint: true }))) await unlink(path);
			throw error;
		} finally {
			await handle.close();
		}
	} catch (error) {
		for (const entry of entries.toReversed()) await detach(dir, entry);
		throw error;
	}
}

async function prune(dir, created) {
	for (const id of created) {
		const info = await stat(dir);
		if (!info?.isDirectory() || identity(info) !== id || relative(await realpath(dir), dir)) break;
		try {
			await rmdir(dir);
		} catch (error) {
			if (error.code === "ENOTEMPTY" || error.code === "EEXIST") break;
			throw error;
		}
		dir = dirname(dir);
	}
}

export async function manageSkills(action, dir, { copy, manual, preview }) {
	const missing = await missingDirectories(dir);
	const write = action !== "status" && !preview && (!missing.length || action === "install");
	const created = [];
	const lock = join(dir, ".pi-gtm-install.lock");
	let locked = false;
	let pruneIds = created;
	try {
		if (write) {
			for (const path of missing) {
				await mkdir(path, { mode: 0o700 });
				created.unshift(identity(await stat(path)));
			}
			await checkDirectory(dir);
			await mkdir(lock, { mode: 0o700 });
			locked = true;
		} else if (await stat(lock)) {
			throw new Error("Installation lock present. Check for a running installer: " + lock);
		}
		const { receipt, entries } = await inspect(dir);
		const report = { action, dir, preview, before: entries.map(({ name, state, mode }) => ({ name, state, mode })) };
		if (action === "status") return { ...report, receipt: Boolean(receipt) };
		const conflict = entries.find(({ state }) => state === "modified" || state === "replaced" ||
			(action === "install" && state === "unrelated"));
		if (conflict) throw new Error(conflict.name + " is " + conflict.state + ". Preserve or move it before continuing.");
		if (action === "install") {
			const names = entries.filter(({ state }) => state === "absent").map(({ name }) => name);
			if (receipt && names.length) throw new Error("Partial installation. Uninstall its remaining entries before reinstalling.");
			if (write && names.length) {
				await install(dir, names, copy, created);
				pruneIds = [];
			}
			return { ...report, ...(names.length && { mode: copy ? "copy" : "link" }), [preview ? "wouldCreate" : "created"]: names };
		}
		const targets = entries.filter(({ state }) => state === "managed" || (manual && state === "manual-link"));
		if (write) {
			for (const entry of targets) await detach(dir, entry);
			if (receipt) {
				if (!isDeepStrictEqual(await readReceipt(dir), receipt)) throw new Error("Receipt changed during removal.");
				await unlink(join(dir, receiptName));
				pruneIds = receipt.created;
			}
		}
		return { ...report, [preview ? "wouldRemove" : "removed"]: targets.map(({ name }) => name) };
	} finally {
		if (locked) await rmdir(lock);
		await prune(dir, pruneIds);
	}
}
