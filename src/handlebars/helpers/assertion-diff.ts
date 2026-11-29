import { stripAnsi } from "../../ctrf/helpers.js";
import { fenceAssertionCode } from "./assertion-code.js";
import { formatPytestAssertion } from "./assertion-pytest.js";
import { formatAssertionValues } from "./assertion-values.js";

const nodeLegend =
	/^\+ actual - expected(?:[ \t]+(?:\.\.\.|…) Lines skipped)?$/;
const expectedLegend = /^- Expected(?:[ \t]+-[ \t]+\d+)?$/;
const receivedLegend = /^\+ Received(?:[ \t]+\+[ \t]+\d+)?$/;
const change = /^[+-][ \t]/;

export function formatAssertionMessage(message: unknown): string | undefined {
	if (typeof message !== "string") return undefined;

	const text = stripAnsi(message).replace(/\r\n?/g, "\n");
	const lines = text.split("\n");
	const legend = lines.findIndex(
		(line, index) =>
			nodeLegend.test(line) ||
			(expectedLegend.test(line) &&
				receivedLegend.test(lines[index + 1] ?? "")),
	);
	if (legend === -1) {
		return formatPytestAssertion(lines) ?? formatAssertionValues(lines);
	}

	const body = legend + (nodeLegend.test(lines[legend]) ? 1 : 2);
	if (!lines.slice(body).some((line) => change.test(line))) return undefined;

	return fenceAssertionCode("diff", text);
}
