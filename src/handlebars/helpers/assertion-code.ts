export function fenceAssertionCode(
	language: "diff" | "python" | "text",
	text: string,
): string {
	// Prevent backticks in the original assertion from closing the code block.
	let fenceLength = 3;
	for (const [run] of text.matchAll(/`{3,}/g)) {
		fenceLength = Math.max(fenceLength, run.length + 1);
	}
	const fence = "`".repeat(fenceLength);
	return `${fence}${language}\n${text}\n${fence}`;
}
