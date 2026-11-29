import { fenceAssertionCode } from "./assertion-code.js";

const junitValues =
	/^([^\n]*? ==> )?(expected: <[^\n]*?>) (but was: <[^\n]*>)$/;
const xunitFailure = /^Assert\.(?:Equal|True|False)\(\) Failure(?::|$)/;

export function formatAssertionValues(lines: string[]): string | undefined {
	const first = lines.findIndex((line) => line.trim() !== "");
	if (first === -1) return undefined;

	const junit = junitValues.exec(lines[first]);
	if (junit) {
		const [, context, expected, actual] = junit;
		const diff = [context?.trimEnd(), `- ${expected}`, `+ ${actual}`]
			.filter(Boolean)
			.join("\n");
		const tail = lines.slice(first + 1);
		return fenceAssertionCode("diff", [diff, ...tail].join("\n"));
	}

	if (!xunitFailure.test(lines[first])) return undefined;
	const expected = lines.findIndex((line) => /^Expected:[ \t]+/.test(line));
	const actual = lines.findIndex((line) => /^Actual:[ \t]+/.test(line));
	if (expected <= first || actual <= expected) return undefined;

	const diff = lines.map((line, index) => {
		if (index === expected) return `- ${line}`;
		if (index === actual) return `+ ${line}`;
		return line;
	});
	return fenceAssertionCode("diff", diff.join("\n"));
}
