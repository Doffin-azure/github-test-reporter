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

it.each(["+   id: 111", "-   id: 222"])(
	"colors one-sided diffs: %s",
	(line) => {
		expect(render(`+ actual - expected\n\n${line}`)).toContain('class="shiki');
	},
);

it("applies the diff grammar to Jest messages and escapes markup", () => {
	const output = render(
		"- Expected\n+ Received\n\n- <em>old</em>\n+ <b>new</b>",
	);
	expect(output).toContain('class="shiki');
	expect(output).toMatch(/(?:&lt;|&#x3C;)b/);
	expect(output).not.toMatch(/<em>|<b>/);
});

it.each([
	["JUnit", "response ==> expected: <new <value>> but was: <old <value>>"],
	[
		"xUnit",
		'Assert.Equal() Failure: Strings differ\nExpected: "old"\n  ↓ (pos 0)\nActual:   "new"',
	],
])("colors %s expected and actual values", (_name, message) => {
	const output = render(message);
	expect(output).toContain('data-assertion-role="expected"');
	expect(output).toContain('data-assertion-role="actual"');
	expect(output).not.toContain("<value>");
});
