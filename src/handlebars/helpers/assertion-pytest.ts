import { fenceAssertionCode } from "./assertion-code.js";

const pytestExpression = /^(?:AssertionError: )?assert[ \t]+\S/;
const pytestChange = /^ {2}[+-] /;

export function formatPytestAssertion(lines: string[]): string | undefined {
	const first = lines.findIndex((line) => line.trim() !== "");
	if (first === -1 || !pytestExpression.test(lines[first].trimStart())) {
		return undefined;
	}

	const expression = fenceAssertionCode("python", lines[first]);
	const explanation = lines.slice(first + 1);
	if (!explanation.some((line) => line.trim() !== "")) return expression;
	if (!explanation.some((line) => pytestChange.test(line))) {
		return `${expression}\n\n${fenceAssertionCode("text", explanation.join("\n"))}`;
	}

	// pytest indents its explanations, but the diff grammar expects signs in column one.
	const diff = explanation
		.map((line) => (pytestChange.test(line) ? line.slice(2) : line))
		.join("\n");
	return `${expression}\n\n${fenceAssertionCode("diff", diff)}`;
}
