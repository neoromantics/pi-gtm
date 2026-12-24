import { randomUUID } from "node:crypto";
import { readJson, updateJson } from "./storage.mjs";

/** @typedef {{goal: string, when: string, steps: string[], why: string, verify: string, exceptions: string}} Method */
/** @typedef {{id: string, method: Method, worked: number, failed: number, lastFailed: boolean, updated: number}} Procedure */

const LIMIT = 100;
const fields = { goal: 100, when: 180, why: 200, verify: 200, exceptions: 200 };
const privateData =
	/[\p{Cc}\p{Cf}<>\x60]|https?:\/\/|www\.|@|(?:^|\s)(?:[~.]?\/|[A-Za-z]:\\)|\d{5,}|\b(?:pid|window_id|element_token|session_id|account_id|access_token|api[_ -]?key|bearer|password|secret|cookie)\b|\b(?:x|y)\s*[:=]\s*\d|\b\d+\s*,\s*\d+\b|\b[\w-]{32,}\b/iu;

function exactFields(value, keys) {
	return value !== null && typeof value === "object" && !Array.isArray(value)
		&& Object.keys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key));
}

function line(value, name, limit) {
	const length = typeof value === "string" && value.length <= 2 * limit ? [...value].length : 0;
	if (length < 3 || length > limit || !value.trim()) {
		throw new Error(name + " must contain 3 to " + limit + " characters.");
	}
	if (privateData.test(value)) {
		throw new Error("Use generic single-line prose without identifiers, URLs, credentials, paths or coordinates.");
	}
}

function checkMethod(method) {
	if (!exactFields(method, [...Object.keys(fields), "steps"])) {
		throw new Error("Supply exactly goal, when, steps, why, verify and exceptions.");
	}
	for (const [key, limit] of Object.entries(fields)) line(method[key], key, limit);
	if (!Array.isArray(method.steps) || method.steps.length < 2 || method.steps.length > 8) {
		throw new Error("Supply two to eight steps.");
	}
	for (const step of method.steps) line(step, "Each step", 200);
}

const normalize = (value) => value.normalize("NFKC").toLowerCase().trim().replace(/\s+/gu, " ");

/** Require distinct steps on new saves, while keeping existing version 1 methods readable. */
export function validateMethod(method) {
	checkMethod(method);
	if (new Set(method.steps.map(normalize)).size < 2) throw new Error("Describe at least two distinct steps.");
	return method;
}

/** @returns {Procedure[]} */
function unpack(data) {
	if (data === undefined) return [];
	const invalid = "Invalid experience library. The file was left unchanged.";
	if (!exactFields(data, ["version", "items"]) || data.version !== 1
		|| !Array.isArray(data.items) || data.items.length > LIMIT) throw new Error(invalid);
	const ids = new Set();
	for (const item of data.items) {
		if (!exactFields(item, ["id", "method", "worked", "failed", "lastFailed", "updated"])
			|| typeof item.id !== "string" || !/^[a-f0-9]{12}$/.test(item.id) || ids.has(item.id)
			|| !Number.isSafeInteger(item.worked) || item.worked < 1
			|| !Number.isSafeInteger(item.failed) || item.failed < 0
			|| !Number.isSafeInteger(item.updated) || item.updated < 0
			|| typeof item.lastFailed !== "boolean") throw new Error(invalid);
		checkMethod(item.method);
		ids.add(item.id);
	}
	return data.items;
}

const words = new Intl.Segmenter("und", { granularity: "word" });
const filler = new Set("a an and are can do for from how i in is it me my of on or please the to we with you".split(" "));
function tokens(text) {
	const result = new Set();
	for (const { segment, isWordLike } of words.segment(normalize(text))) {
		if (isWordLike && !filler.has(segment)) result.add(segment);
	}
	return result;
}

/** One caller-selected workspace and client. An absent file path keeps all changes in memory. */
export class MethodLibrary {
	#file;
	/** @type {Procedure[]} */
	#local = [];

	/** @param {string | undefined} file */
	constructor(file) {
		this.#file = file;
	}

	get persistent() {
		return this.#file !== undefined;
	}

	/**
	 * Replay a host session in order, preserving forgets and evictions. Validate each change
	 * before it can displace a valid record. Return the number of ignored changes.
	 * @param {Iterable<{id: string, item: Procedure | null}>} changes
	 */
	restoreLocal(changes) {
		if (this.persistent) throw new Error("Cannot replace a file-backed library with session data.");
		const items = new Map();
		let skipped = 0;
		for (const { id, item } of changes) {
			if (item === null && typeof id === "string") {
				items.delete(id);
				continue;
			}
			try {
				unpack({ version: 1, items: [item] });
				if (item.id !== id) throw new Error("Mismatched method ID.");
			} catch {
				skipped++;
				continue;
			}
			items.delete(id);
			items.set(id, item);
			if (items.size > LIMIT) items.delete(items.keys().next().value);
		}
		this.#local = structuredClone([...items.values()].reverse());
		return skipped;
	}

	async list() {
		return this.persistent ? unpack(await readJson(this.#file)) : structuredClone(this.#local);
	}

	/**
	 * Match the goal and conditions only. Explicit search can surface a previously failed method.
	 * @param {string} query
	 * @param {"search" | "suggest"} mode
	 * @returns {Promise<Procedure[]>}
	 */
	async search(query, mode) {
		if (mode !== "search" && mode !== "suggest") throw new Error("Unknown search mode.");
		const terms = tokens(query);
		if (!terms.size) return [];
		const ranked = [];
		for (const item of await this.list()) {
			if (mode === "suggest" && item.lastFailed) continue;
			const goal = tokens(item.method.goal);
			const when = tokens(item.method.when);
			let score = terms.has(item.id) ? 1000 : 0;
			for (const term of terms) score += goal.has(term) ? 2 : when.has(term) ? 1 : 0;
			if (score) ranked.push({ score, item, balance: item.worked - item.failed });
		}
		ranked.sort((a, b) => b.score - a.score || b.balance - a.balance || b.item.updated - a.item.updated);
		return ranked.slice(0, 3).map(({ item }) => item);
	}

	/** @param {Method} method @param {AbortSignal} [signal] */
	async add(method, signal) {
		const snapshot = structuredClone(validateMethod(method));
		return this.#update(signal, (items) => {
			const existing = items.find(({ method: other }) =>
				normalize(other.goal) === normalize(snapshot.goal) && normalize(other.when) === normalize(snapshot.when));
			if (existing) throw new Error("Procedure " + existing.id + " already exists. Keep this result as a checkpoint.");
			const id = randomUUID().replaceAll("-", "").slice(0, 12);
			if (items.some((item) => item.id === id)) throw new Error("Procedure ID collision. Retry the save.");
			const item = { id, method: snapshot, worked: 1, failed: 0, lastFailed: false, updated: Date.now() };
			items.unshift(item);
			if (items.length > LIMIT) items.pop();
			return item;
		});
	}

	/** @param {string} id @param {"worked" | "failed" | "forget"} result @param {AbortSignal} [signal] @param {number} [expectedUpdate] */
	async report(id, result, signal, expectedUpdate) {
		if (!["worked", "failed", "forget"].includes(result)) throw new Error("Unknown procedure result.");
		return this.#update(signal, (items) => {
			const index = items.findIndex((item) => item.id === id);
			if (index < 0) throw new Error("Unknown procedure in this workspace and scope.");
			const [item] = items.splice(index, 1);
			if (expectedUpdate !== undefined && item.updated !== expectedUpdate) {
				throw new Error("Method changed since load. Check its current results before reporting.");
			}
			if (result !== "forget") {
				if (item[result] === Number.MAX_SAFE_INTEGER || item.updated === Number.MAX_SAFE_INTEGER) {
					throw new Error("Procedure counter limit reached.");
				}
				item[result]++;
				item.lastFailed = result === "failed";
				item.updated = Math.max(Date.now(), item.updated + 1);
				items.unshift(item);
			}
			return item;
		});
	}

	/** @param {AbortSignal | undefined} signal @param {(items: Procedure[]) => Procedure} change */
	async #update(signal, change) {
		signal?.throwIfAborted();
		if (!this.persistent) {
			const items = structuredClone(this.#local);
			const result = change(items);
			this.#local = items;
			return structuredClone(result);
		}
		return updateJson(this.#file, signal, (data) => {
			const items = unpack(data);
			const result = change(items);
			return { data: { version: 1, items }, result };
		});
	}
}
