import {
	assertionTheme as theme,
	getAssertionHighlighter,
	hasScope,
	isDiffChange,
} from "./assertion-highlighter.js";

export function renderPythonAssertion(text: string, lines: string[]) {
	const headline = lines.findIndex((line) => line.trim() !== "");
	const expression = lines[headline]
		?.trimStart()
		.replace(/^AssertionError: /, "");
	if (!expression?.startsWith("assert ")) return undefined;

	const highlighter = getAssertionHighlighter();
	const [expressionTokens] = highlighter.codeToTokensBase(expression, {
		lang: "python",
		theme,
		includeExplanation: "scopeName",
	});
	if (!hasScope(expressionTokens[0], "keyword.control.flow.python"))
		return undefined;

	const fullDiff = lines.findIndex(
		(line, index) => index > headline && line.startsWith("  Full diff:"),
	);
	const diffStart = fullDiff === -1 ? headline + 2 : fullDiff + 1;
	const diffLines =
		fullDiff !== -1 || lines[headline + 1]?.trim() === ""
			? lines.slice(diffStart)
			: [];
	const normalized = diffLines.map((line) => line.replace(/^ {2}/, ""));
	// TextMate uses "!" for changed lines. Python ndiff uses "?" for intraline hints.
	const grammarLines = normalized.map((line, index) => {
		const followsChange = /^[+-] /.test(normalized[index - 1] ?? "");
		return followsChange && /^\? [ \t+^-]+$/.test(line)
			? `!${line.slice(1)}`
			: line;
	});
	const diffTokens = highlighter.codeToTokensBase(grammarLines.join("\n"), {
		lang: "diff",
		theme,
		includeExplanation: "scopeName",
	});

	return highlighter.codeToHtml(text, {
		lang: "text",
		theme,
		transformers: [
			{
				tokens(tokens) {
					const prefix = lines[headline].slice(0, -expression.length);
					const offset = tokens[headline][0].offset;
					tokens[headline] = [
						{ content: prefix, offset },
						...expressionTokens.map((token) => ({
							...token,
							offset: offset + prefix.length + token.offset,
						})),
					];
				},
				line(node, lineNumber) {
					const index = lineNumber - diffStart - 1;
					if (!diffLines[index]?.startsWith("  ")) return;

					const tokens = diffTokens[index];
					const hint = grammarLines[index] !== normalized[index];
					if (
						isDiffChange(tokens) ||
						(hint && hasScope(tokens[0], "markup.changed.diff"))
					) {
						node.properties.style = `color:${tokens[0].color}`;
					}
				},
			},
		],
	});
}
