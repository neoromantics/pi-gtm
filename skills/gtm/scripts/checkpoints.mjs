import { isDeepStrictEqual } from "node:util";
import { readJson, updateJson, withLockedJson } from "./storage.mjs";

// This is a summary for another operator. It can never carry authorization.
const unsafe = /[\p{Cc}\p{Cf}]|https?:\/\/|[\w.+-]+@[\w.-]+\.\w+|\b(?:bearer|access[_ -]?token|authorization|api[_ -]?key|password|cookie|secret)\b|\d{10,}|\b[\w-]{40,}\b/iu;

function text(value, name, max) {
	if (typeof value !== "string" || !value.trim() || value.length > max || unsafe.test(value)) {
		throw new Error(name + " must be a short, nonempty line up to " + max + " characters without credentials, URLs or personal identifiers.");
	}
}

export function fields(obj, allowed) {
	if (!obj || typeof obj !== "object" || Array.isArray(obj) || Object.keys(obj).some((key) => !allowed.includes(key))) {
		throw new Error("Expected one JSON object using only " + allowed.join(", ") + ".");
	}
}

function observation(value) {
	fields(value, ["source", "finding"]);
	text(value.source, "source", 160);
	text(value.finding, "finding", 400);
}

const keys = ["revision", "goal", "status", "progress", "evidence", "questions", "next", "pending"];
function validate(value, stored) {
	fields(value, [...keys, ...(stored ? ["version", "updated"] : ["resolution"])]);
	if (stored && (value.version !== 1 || !Number.isSafeInteger(value.updated) || value.updated < 0)) {
		throw new Error("Unknown checkpoint format. The file was left unchanged.");
	}
	if (!Number.isSafeInteger(value.revision) || value.revision < (stored ? 1 : 0)) {
		throw new Error("Supply the current revision, starting at 0.");
	}
	text(value.goal, "goal", 240);
	text(value.progress, "progress", 600);
	if (!["active", "blocked", "complete"].includes(value.status)) throw new Error("Use active, blocked or complete for status.");
	if (!Array.isArray(value.evidence) || value.evidence.length > 12) throw new Error("Supply an evidence array with up to 12 observations.");
	for (const entry of value.evidence) observation(entry);
	if (value.questions !== undefined) {
		if (!Array.isArray(value.questions) || value.questions.length > 5) throw new Error("Supply at most 5 questions.");
		for (const question of value.questions) text(question, "question", 240);
	}
	if (value.status === "complete") {
		if ((!value.evidence.length && !value.resolution) || value.pending !== undefined || value.questions?.length || value.next !== undefined) {
			throw new Error("A completed task needs evidence and no outstanding work.");
		}
	} else {
		text(value.next, "next", 300);
	}
	if (value.pending !== undefined) text(value.pending, "pending", 300);
}

function current(data) {
	if (data === undefined) return null;
	validate(data, true);
	return data;
}

export async function resume(file) {
	return current(await readJson(file));
}

function expectRevision(previous, revision) {
	if (revision !== (previous?.revision ?? 0)) {
		throw new Error("Checkpoint changed. Resume again and reconcile your observations before saving.");
	}
}

// Always take the task lock before the methods lock. A concurrent checkpoint
// cannot invalidate the stated evidence while a save or report is in progress.
export function withEvidence(file, revision, change) {
	return withLockedJson(file, undefined, (data) => {
		const state = current(data);
		expectRevision(state, revision);
		if (!state?.evidence.length || state.pending) {
			throw new Error("First checkpoint the observed result and resolve any uncertain action.");
		}
		return change();
	});
}

// A checkpoint is a complete replacement. Preserve an uncertain side effect
// until a subsequent read establishes its outcome. Never replay it on resume.
export function checkpoint(file, input) {
	validate(input, false);
	return updateJson(file, undefined, (data) => {
		const previous = current(data);
		expectRevision(previous, input.revision);
		const { resolution, ...snapshot } = input;
		if (previous?.pending && input.pending !== previous.pending) {
			if (input.pending !== undefined || !resolution) {
				throw new Error("Keep the exact pending action or clear it with an independent resolution before starting another.");
			}
			observation(resolution);
			snapshot.evidence = [...input.evidence, resolution];
		} else if (resolution !== undefined) {
			throw new Error("Use resolution only to clear an existing pending action.");
		}
		if (previous && keys.every((key) => isDeepStrictEqual(previous[key], snapshot[key]))) {
			throw new Error("Checkpoint unchanged. Stop repeating this write and check the last verified state.");
		}
		const next = { ...snapshot, version: 1, revision: input.revision + 1, updated: Date.now() };
		validate(next, true);
		return { data: next, result: { revision: next.revision, status: next.status, needsVerification: Boolean(next.pending) } };
	});
}
