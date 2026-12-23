// Only real files and directories belong in a managed skill copy. The caller
// checks the destination parent and holds the installation lock.
import { createHash } from "node:crypto";
import { constants } from "node:fs";
import { chmod, lstat, mkdir, open, readdir, rmdir, unlink } from "node:fs/promises";
import { join, resolve } from "node:path";

const statOptions = { bigint: true };
const readFlags = constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0);

function checkIdentity(entry, current) {
	const { info } = entry;
	if (
		info.dev !== current.dev || info.ino !== current.ino || info.mode !== current.mode ||
		(info.isFile() && (info.size !== current.size || info.mtimeNs !== current.mtimeNs))
	) {
		throw new Error("Skill entry changed during the operation: " + entry.path);
	}
}

// Check ancestors too. A replaced directory must never redirect cleanup.
async function verify(entry) {
	if (entry.parent) await verify(entry.parent);
	checkIdentity(entry, await lstat(entry.path, statOptions));
}

async function snapshot(root, capture = false) {
	const hash = createHash("sha256");
	const entries = [];

	async function visit(name, parent) {
		if (parent) await verify(parent);
		const path = join(root, name);
		const info = await lstat(path, statOptions);
		if (!info.isDirectory() && (!parent || !info.isFile())) {
			throw new Error("Expected a real skill tree without links or special files: " + path);
		}
		const entry = { path, name, parent, info, execute: Number(info.mode & 0o111n) };
		entries.push(entry);
		// A length-delimited file body keeps arbitrary bytes distinct from headers.
		hash.update(JSON.stringify([name, entry.execute, info.isFile() ? String(info.size) : null]) + "\n");
		if (info.isDirectory()) {
			for (const child of (await readdir(path)).sort()) {
				await visit(name ? name + "/" + child : child, entry);
			}
		} else {
			const handle = await open(path, readFlags);
			try {
				checkIdentity(entry, await handle.stat(statOptions));
				if (capture) entry.chunks = [];
				for await (const chunk of handle.createReadStream({ autoClose: false })) {
					hash.update(chunk);
					if (capture) entry.chunks.push(chunk);
				}
			} finally {
				await handle.close();
			}
		}
		await verify(entry);
	}

	await visit("", undefined);
	return { entries, digest: hash.digest("hex") };
}

export async function treeDigest(root) {
	return (await snapshot(resolve(root))).digest;
}

async function removeEntries(entries) {
	// Parent-first enumeration makes this a leaf-first removal. rmdir refuses
	// any extra files that appeared after the snapshot.
	for (const entry of entries.toReversed()) {
		await verify(entry);
		if (entry.info.isDirectory()) await rmdir(entry.path);
		else await unlink(entry.path);
	}
}

export async function removeCopy(target, expectedDigest) {
	const { entries, digest } = await snapshot(resolve(target));
	if (digest !== expectedDigest) throw new Error("Refusing to remove a changed skill copy: " + target);
	await removeEntries(entries);
}

export async function copySkill(source, target, expectedDigest) {
	// Capture only the trusted source, before creating anything at the destination.
	const { entries, digest } = await snapshot(resolve(source), true);
	if (digest !== expectedDigest) throw new Error("Skill source changed before installation: " + source);
	const created = new Map();
	try {
		for (const entry of entries) {
			const parent = created.get(entry.parent);
			if (parent) await verify(parent);
			const path = resolve(target, entry.name);
			const mode = 0o600 | entry.execute;
			if (entry.info.isDirectory()) {
				await mkdir(path, { mode });
				const dir = { path, parent, info: await lstat(path, statOptions) };
				if (!dir.info.isDirectory()) throw new Error("New directory was replaced: " + path);
				created.set(entry, dir);
				if (Number(dir.info.mode & 0o111n) !== entry.execute) {
					await chmod(path, mode);
					dir.info = await lstat(path, statOptions);
				}
			} else {
				const handle = await open(path, "wx", mode);
				try {
					await handle.chmod(mode);
					await handle.writeFile(entry.chunks);
				} finally {
					try {
						created.set(entry, { path, parent, info: await handle.stat(statOptions) });
					} finally {
						await handle.close();
					}
				}
			}
		}
		if (await treeDigest(target) !== expectedDigest) throw new Error("Skill copy changed during installation: " + target);
	} catch (error) {
		try {
			await removeEntries([...created.values()]);
		} catch (cleanupError) {
			throw new AggregateError([error, cleanupError], "Copy failed and cleanup stopped at a changed entry: " + target);
		}
		throw error;
	}
}
