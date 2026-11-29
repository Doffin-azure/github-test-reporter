import { fenceAssertionCode } from "./assertion-code.js";

const junitValues =
	/^([^\n]*? ==> )?(expected: <[^\n]*?>) (but was: <[^\n]*>)$/;
const xunitFailure = /^Assert\.[A-Za-z][A-Za-z0-9]*\(\) Failure(?::|$)/;
const xunitComparisons = [
	[/^Expected:[ \t]+/, /^Actual:[ \t]+/],
	[/^Expected type:[ \t]+/, /^Actual type:[ \t]+/],
	[/^Expected count:[ \t]+/, /^Actual count:[ \t]+/],
	[/^Range:[ \t]+/, /^Actual:[ \t]+/],
	[/^Expected (?:start|end):[ \t]+/, /^String:[ \t]+/],
	[/^Regex:[ \t]+/, /^Value:[ \t]+/],
	[/^RegEx:[ \t]+/, /^String:[ \t]+/],
	[/^Not found:[ \t]+/, /^(?:Collection|Keys|Set|Memory|Span|String):[ \t]+/],
	[/^Expected:[ \t]+/, /^(?:Collection|In):[ \t]+/],
	[/^Unexpected:[ \t]+/, /^Actual:[ \t]+/],
] as const;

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
	const body = lines.slice(first + 1);
	for (const [expectedField, actualField] of xunitComparisons) {
		const expected = body.findIndex((line) => expectedField.test(line));
		const actual = body.findIndex((line) => actualField.test(line));
		if (expected === -1 || actual === -1) continue;

		body[expected] = `- ${body[expected]}`;
		body[actual] = `+ ${body[actual]}`;
		return fenceAssertionCode(
			"diff",
			[...lines.slice(0, first + 1), ...body].join("\n"),
		);
	}

	return undefined;
}
