import { stripAnsi } from "../../ctrf/helpers.js";

const nodeLegend =
	/^\+ actual - expected(?:[ \t]+(?:\.\.\.|…) Lines skipped)?$/;
const expectedLegend = /^- Expected(?:[ \t]+-[ \t]+\d+)?$/;
const receivedLegend = /^\+ Received(?:[ \t]+\+[ \t]+\d+)?$/;
const change = /^[+-][ \t]/;

export function formatAssertionDiff(message: unknown): string | undefined {
	if (typeof message !== "string") return undefined;

	const text = stripAnsi(message).replace(/\r\n?/g, "\n");
	const lines = text.split("\n");
	const legend = lines.findIndex(
		(line, index) =>
			nodeLegend.test(line) ||
			(expectedLegend.test(line) &&
				receivedLegend.test(lines[index + 1] ?? "")),
	);
	if (legend === -1) return undefined;

	const body = legend + (nodeLegend.test(lines[legend]) ? 1 : 2);
	if (!lines.slice(body).some((line) => change.test(line))) return undefined;

	// Prevent backticks in the original assertion from closing the code block.
	let fenceLength = 3;
	for (const [run] of text.matchAll(/`{3,}/g)) {
		fenceLength = Math.max(fenceLength, run.length + 1);
	}
	const fence = "`".repeat(fenceLength);
	return `${fence}diff\n${text}\n${fence}`;
}
