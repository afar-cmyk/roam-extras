// A text selection in an answer as a Markdown quote and where it belongs: the selection's own Markdown, its answer
// box and the drop zone (conversation) it is in. What "Quote" on a selection hands to the composer's `quote`.

/** What a selection quotes. */
export type SelectedQuote = {
	/** The selected text as Markdown (plain text, or a fenced block when the selection is inside code). */
	readonly markdown: string;
	/** The quote chip's label: the selected words on one line, cut short (as the composer's quote chip shows them). */
	readonly label: string;
	/** A copy of the selection range, to place the Quote button beside it. */
	readonly range: Range;
	/** The conversation's drop zone (`[data-attach-drop]`): the composer's way in. */
	readonly zone: Element | null;
};

/** A quote chip's label holds this many characters at most (as the transcript's own quote chips: `LABEL_CHARACTERS`). */
const LABEL_CHARACTERS = 200;

/** `text` cut after `max` code points, with "…", never inside a surrogate pair. */
function cut(text: string, max: number): string {
	let end = 0;
	let count = 0;
	for (const point of text) {
		if (count === max) return `${text.slice(0, end)}…`;
		end += point.length;
		count += 1;
	}
	return text;
}

/** A selection's label for its quote chip: its words on one line, cut short. */
export function quoteLabel(text: string): string {
	return cut(text.replace(/\s+/g, " ").trim(), LABEL_CHARACTERS);
}

const ELEMENT_NODE = 1;

/** `node` as an element (itself, or its parent for a text node). */
export function elementOf(node: Node | null | undefined): Element | null {
	if (node === null || node === undefined) return null;
	if (node.nodeType === ELEMENT_NODE) return node as Element;
	return (node as Node).parentElement ?? null;
}

/** The answer's Markdown box `node` is in (`[data-transcript-markdown]`), if any. */
export function markdownOf(node: Node | null | undefined): Element | null {
	return elementOf(node)?.closest("[data-transcript-markdown]") ?? null;
}

/** The `[data-attach-drop]` conversation zone `node` is in. */
export function zoneOf(node: Node | null | undefined): Element | null {
	return elementOf(node)?.closest("[data-attach-drop]") ?? null;
}

/** The `<pre>` of a selection when both ends are in the same code block; `null` otherwise. */
function sameCodeBlock(range: Range): Element | null {
	const start = elementOf(range.startContainer)?.closest("pre") ?? null;
	if (start === null) return null;
	const end = elementOf(range.endContainer)?.closest("pre") ?? null;
	return end === start ? start : null;
}

/** A backtick fence that fences `text` (longer than any run of backticks in it). */
export function fenceFor(text: string): string {
	let longest = 0;
	for (const run of text.match(/`+/g) ?? []) longest = Math.max(longest, run.length);
	return "`".repeat(Math.max(3, longest + 1));
}

/**
 * `text` as the Markdown a quote carries: plain text as selected (trimmed); a code selection fenced in a code block
 * (its language left out: the answer's rendered code block has none to read).
 */
export function markdownOfSelection(text: string, code: boolean): string {
	const selected = text.replace(/\r\n?/g, "\n").trim();
	if (selected === "") return "";
	if (!code) return selected;
	const fence = fenceFor(selected);
	return `${fence}\n${selected}\n${fence}`;
}

/** The steps view (`[data-transcript-steps]` holding a run's spot) `node` is in, if any. */
function stepsRootOf(node: Node | null | undefined): Element | null {
	const root = elementOf(node)?.closest("[data-transcript-steps]") ?? null;
	return root !== null && (root.getAttribute("data-transcript-steps") ?? "") !== "" ? root : null;
}

/** Whether both ends of `range` are in one answer's Markdown body (not dragged from one answer into another). */
function inAnswerBody(range: Range): boolean {
	const start = markdownOf(range.startContainer);
	const end = markdownOf(range.endContainer);
	if (start === null || end === null) return false;
	const answer = start.closest("[data-transcript-answer]");
	return answer !== null && answer === end.closest("[data-transcript-answer]");
}

/** Whether both ends of `range` are in one run's steps view (its thoughts, notes and calls opening to their text). */
function inStepsView(range: Range): boolean {
	const start = stepsRootOf(range.startContainer);
	return start !== null && start === stepsRootOf(range.endContainer);
}

/**
 * The quote `selection` asked for, or `null` when there is none to quote: an empty selection, or one not inside a
 * transcript answer's Markdown or a run's steps view (so selecting a message, a rail row, or outside those does
 * nothing).
 */
export function selectedQuote(selection: Selection | null): SelectedQuote | null {
	if (selection === null || selection.rangeCount === 0 || selection.isCollapsed) return null;
	const range = selection.getRangeAt(0);
	if (range.collapsed) return null;
	const text = selection.toString();
	if (text.trim() === "") return null;
	if (!inAnswerBody(range) && !inStepsView(range)) return null;
	const markdown = markdownOfSelection(text, sameCodeBlock(range) !== null);
	if (markdown === "") return null;
	return {
		markdown,
		label: quoteLabel(text),
		range: range.cloneRange(),
		zone: zoneOf(range.commonAncestorContainer),
	};
}

/** The selection's box in the viewport (all zero where the environment lays no text out, as a test DOM). */
export function rangeRect(range: Range): { readonly top: number; readonly bottom: number; readonly right: number } {
	const measured = range as Range & { getBoundingClientRect?: () => DOMRect };
	if (typeof measured.getBoundingClientRect === "function") {
		const rect = measured.getBoundingClientRect();
		return { top: rect.top, bottom: rect.bottom, right: rect.right };
	}
	const listed = range as Range & { getClientRects?: () => ArrayLike<DOMRect> };
	const rect = typeof listed.getClientRects === "function" ? listed.getClientRects()[0] : undefined;
	return rect === undefined
		? { top: 0, bottom: 0, right: 0 }
		: { top: rect.top, bottom: rect.bottom, right: rect.right };
}

/**
 * The composer's key for a selection quote: derived from its Markdown, so quoting the same selection twice keeps its
 * one quote chip in the draft (as quoting an answer twice does).
 */
export function quoteKey(markdown: string): string {
	let hash = 0x811c9dc5;
	for (let index = 0; index < markdown.length; index++) {
		hash ^= markdown.charCodeAt(index);
		hash = Math.imul(hash, 0x01000193) >>> 0;
	}
	return `selection:${hash.toString(16).padStart(8, "0")}`;
}
