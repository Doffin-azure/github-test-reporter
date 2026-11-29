import {
	assertionTheme as theme,
	getAssertionHighlighter,
} from "./assertion-highlighter.js";

const junit =
	/^(?:[^\S\n]*\n)*(?:[^\n]*? ==> )?(expected: <[^\n]*?>) (but was: <[^\n]*>)(?=\n|$)/d;
const xunit =
	/^(?:[^\S\n]*\n)*Assert\.Equal\(\) Failure(?:: [^\n]+)?\n(?:[^\n]*\n)*?(Expected:[ \t]+\S[^\n]*)\n(?:[^\n]*\n)*?(Actual:[ \t]+\S[^\n]*)/d;

export function renderAssertionLabels(text: string) {
	const [, expected, actual] =
		(junit.exec(text) ?? xunit.exec(text))?.indices ?? [];
	if (!expected || !actual) return undefined;

	return getAssertionHighlighter().codeToHtml(text, {
		lang: "text",
		theme,
		decorations: [
			{
				start: expected[0],
				end: expected[1],
				properties: {
					style: "color:#B31D28",
					"data-assertion-role": "expected",
				},
			},
			{
				start: actual[0],
				end: actual[1],
				properties: { style: "color:#22863A", "data-assertion-role": "actual" },
			},
		],
	});
}
