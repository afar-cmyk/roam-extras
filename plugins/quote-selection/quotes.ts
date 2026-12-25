// From a quote in the chat back to the answer it quotes: clicked, its plain text is looked up in the rendered answers
// (the closest answer before the message first, where the same words appear in more than one), the answer is scrolled
// to its place and that place is highlighted for a moment (the CSS Custom Highlight API, `::highlight` in the
// stylesheet).

import { elementOf } from "./selection.ts";
import { findQuoteRange } from "./text.ts";

const DOCUMENT_POSITION_FOLLOWING = 4;
const HIGHLIGHT_NAME = "roam-extras-quote-selection";
const HIGHLIGHT_MS = 2600;

let highlightTimer: number | undefined;

/** The clicked `[data-transcript-quoted]` quote element, if a click landed in one. */
export function quoteElementOf(target: EventTarget | null): HTMLElement | null {
	const node = target as Node | null;
	if (node === null || typeof node.nodeType !== "number") return null;
	return (elementOf(node)?.closest("[data-transcript-quoted]") as HTMLElement | null) ?? null;
}

/**
 * The composer's quote chip host (`[data-chip-id]` around a `[data-chip-kind="quote"]` chip) a click landed in, if
 * any: clicking the quote chip while writing goes back to the answer it quotes too. Other chips (mentions, pastes,
 * uploads) are left alone.
 */
export function quoteChipHostOf(target: EventTarget | null): HTMLElement | null {
	const node = target as Node | null;
	if (node === null || typeof node.nodeType !== "number") return null;
	const host = elementOf(node)?.closest<HTMLElement>("[data-chip-id]") ?? null;
	if (host === null || host.querySelector('[data-chip-kind="quote"]') === null) return null;
	return host;
}

/** A quote chip's label as the composer draws it: the words inside its `<q>`, without the "Quoted response:" lead. */
export function quoteChipLabel(host: Element): string {
	return host.querySelector("q")?.textContent ?? "";
}

/** Whether `a` stands before `b` in the document. */
function isBefore(a: Element, b: Element): boolean {
	return (a.compareDocumentPosition(b) & DOCUMENT_POSITION_FOLLOWING) !== 0;
}

/**
 * The range a quote in a chat message quotes: answers before the message's bubble first (nearest first, the answer
 * that came just before it is the one it most likely answers), then any after it; failing an answer, the steps view
 * of the message's session (a quote of a thought lives there, not in an answer).
 */
export function quoteSourceRange(quote: Element, quoteText: string): Range | null {
	const owner = quote.closest("[data-transcript-user]");
	const document = quote.ownerDocument;
	const answers = Array.from(document.querySelectorAll<HTMLElement>("[data-transcript-answer]"));
	if (owner === null) {
		for (const answer of answers) {
			const range = rangeInAnswer(answer, quoteText);
			if (range !== null) return range;
		}
	} else {
		const before = answers.filter((answer) => isBefore(answer, owner)).reverse();
		const after = answers.filter((answer) => !isBefore(answer, owner));
		for (const answer of [...before, ...after]) {
			const range = rangeInAnswer(answer, quoteText);
			if (range !== null) return range;
		}
	}
	return rangeInSteps(quote.closest("[data-coding-session]") ?? document, quoteText);
}

function rangeInAnswer(answer: Element, quoteText: string): Range | null {
	const markdown = answer.querySelector<HTMLElement>("[data-transcript-markdown]");
	return markdown === null ? null : findQuoteRange(markdown, quoteText);
}

/** The range `text` covers in a run's steps view (a thought, a note, a call's opened text) within `scope`. */
function rangeInSteps(scope: ParentNode, text: string): Range | null {
	const roots = Array.from(scope.querySelectorAll<HTMLElement>("[data-transcript-steps]")).filter(
		(root) => (root.getAttribute("data-transcript-steps") ?? "") !== "",
	);
	// Shown ones first, then the kept hidden ones (a tab not showing): the one the person reads is the one found.
	const ordered = new Set([...roots.filter((root) => root.closest("[data-pane-kept]") === null), ...roots]);
	for (const root of ordered) {
		const range = findQuoteRange(root, text);
		if (range !== null) return range;
	}
	return null;
}

/**
 * The range in `scope` that `text` quotes: its answers, latest first (a quote chip in the composer points at a
 * recent answer most often), else its steps views (a quoted thought).
 */
export function quoteRangeInScope(scope: ParentNode, text: string): Range | null {
	const answers = Array.from(scope.querySelectorAll<HTMLElement>("[data-transcript-answer]")).reverse();
	for (const answer of answers) {
		const range = rangeInAnswer(answer, text);
		if (range !== null) return range;
	}
	return rangeInSteps(scope, text);
}

/** Scrolls the place `range` covers to the middle of its scroller (no smooth scroll when the reader asked for less). */
export function scrollToRange(range: Range): void {
	const view = range.startContainer.ownerDocument?.defaultView;
	if (view === null || view === undefined) return;
	const element = elementOf(range.startContainer);
	const target = element?.closest("p, li, h1, h2, h3, h4, h5, h6, pre, blockquote, td, th, tr") ?? element;
	if (target === null || target === undefined || typeof target.scrollIntoView !== "function") return;
	const reduce = typeof view.matchMedia === "function" && view.matchMedia("(prefers-reduced-motion: reduce)").matches;
	target.scrollIntoView({ block: "center", inline: "nearest", behavior: reduce ? "auto" : "smooth" });
}

/** Highlights `range` for a moment; nothing where the browser has no CSS Custom Highlight API. */
export function highlightRange(range: Range): void {
	const view = range.startContainer.ownerDocument?.defaultView;
	if (view === null || view === undefined) return;
	const api = view as unknown as {
		readonly CSS?: { readonly highlights?: Map<string, unknown> };
		readonly Highlight?: new (...ranges: Range[]) => unknown;
	};
	const highlights = api.CSS?.highlights;
	const HighlightConstructor = api.Highlight;
	if (highlights === undefined || HighlightConstructor === undefined) return;
	highlights.set(HIGHLIGHT_NAME, new HighlightConstructor(range));
	if (highlightTimer !== undefined) view.clearTimeout(highlightTimer);
	highlightTimer = view.setTimeout(() => {
		highlights.delete(HIGHLIGHT_NAME);
		highlightTimer = undefined;
	}, HIGHLIGHT_MS);
}

/** Scrolls to and highlights the answer `quote` quotes; false when nothing matched it. */
export function jumpToQuote(quote: Element, quoteText: string): boolean {
	const range = quoteSourceRange(quote, quoteText);
	if (range === null) return false;
	scrollToRange(range);
	highlightRange(range);
	return true;
}

/** Scrolls to and highlights the answer or step `text` quotes in `scope`; false when nothing matched it. */
export function jumpToQuoteText(scope: ParentNode, text: string): boolean {
	const range = quoteRangeInScope(scope, text);
	if (range === null) return false;
	scrollToRange(range);
	highlightRange(range);
	return true;
}
