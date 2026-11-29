import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import Handlebars from "handlebars";
import { beforeAll, expect, it } from "vitest";
import { registerAllHelpers } from "../../src/handlebars/helpers/index.js";

const template = Handlebars.compile(
	readFileSync(
		new URL("../../src/reports/failed-folded.hbs", import.meta.url),
		"utf8",
	),
	{ preventIndent: true },
);

beforeAll(() => {
	const { loadHelpers } = createRequire(import.meta.url)(
		"handlebars-helpers-ctrf",
	) as typeof import("handlebars-helpers-ctrf");
	registerAllHelpers();
	loadHelpers(Handlebars);
});

function render(message?: string, trace?: string): string {
	return template({
		ctrf: {
			summary: { failed: 1 },
			tests: [{ name: "assertion failure", status: "failed", message, trace }],
		},
	});
}

it("colors a real Node assertion and retains its trace", () => {
	const { message } = new assert.AssertionError({
		actual: { id: 111 },
		expected: { id: 222 },
		operator: "deepStrictEqual",
	});
	const output = render(message, "at example (test.ts:3:1)");
	expect(output).toContain('<span style="color:#22863A">+   id: 111');
	expect(output).toContain('<span style="color:#B31D28">-   id: 222');
	expect(output).toContain("<pre><code>at example (test.ts:3:1)</code></pre>");
});
