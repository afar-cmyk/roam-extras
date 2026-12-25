// The way from a selection in an answer to the composer of its conversation: the transcript's `AttachDrop` token
// receives the composer's ref (`to`), and our replacement keeps each placed drop zone's ref by its element. A selection
// finds its zone by walking up the DOM; the zone's ref gives the composer handle we quote into.

import type { ComposerHandle, ComposerSegment } from "@earendil-works/pi-roam/v1/web/transcript";
import type { RefObject } from "react";
import { quoteKey, type SelectedQuote } from "./selection.ts";

/** The composer ref each mounted `AttachDrop` zone holds (the zone is the element, the ref the composer's handle). */
const zones = new WeakMap<Element, RefObject<ComposerHandle | null>>();

/** Keeps `to` for `zone` while it is mounted; returns the cleanup. */
export function registerComposerZone(zone: Element, to: RefObject<ComposerHandle | null>): () => void {
	zones.set(zone, to);
	return () => {
		if (zones.get(zone) === to) zones.delete(zone);
	};
}

/** The composer of the conversation `zone` (an `[data-attach-drop]` element) belongs to, if it has one. */
export function composerOfZone(zone: Element | null): ComposerHandle | null {
	return zone === null ? null : (zones.get(zone)?.current ?? null);
}

/**
 * A quote chip as the transcript's composer holds and draws it: "Quoted response:" with `label`, `text` its
 * Markdown (sent as a blockquote), removed by Backspace like any chip, and read back from a stored draft.
 */
type QuoteChip = {
	readonly kind: "quote";
	readonly id: string;
	readonly label: string;
	readonly text: string;
};

/**
 * The transcript's own rule for when a whole-answer quote goes in the field as text instead of a chip: up to 200
 * characters in up to 3 lines (`QUOTED_IN_TEXT` in its `chips.tsx`).
 */
const QUOTED_IN_TEXT = { characters: 200, lines: 3 } as const;

function shortInText(markdown: string): boolean {
	const text = markdown.trim();
	return text.length <= QUOTED_IN_TEXT.characters && text.split("\n").length <= QUOTED_IN_TEXT.lines;
}

/** A quote chip for `quote`, with a fresh editor id (one per chip in a draft, as the composer's own chips). */
function quoteChip(quote: SelectedQuote): QuoteChip {
	return {
		kind: "quote",
		id: `quote:${quoteKey(quote.markdown)}:${crypto.randomUUID()}`,
		label: quote.label,
		text: quote.markdown.trim(),
	};
}

/**
 * Quotes `quote` into `composer`. A selection longer than the transcript's in-text rule uses the composer's own
 * `quote`, which inserts its quote chip (with its own label and new-line placement). A shorter one would go in as a
 * plain `> …` blockquote in the field by that rule; here it goes in as the same chip through `insert`, so a selection
 * quote is always the quote chip artifact, of every length, never loose text.
 */
export function quoteInComposer(composer: ComposerHandle, quote: SelectedQuote): void {
	const markdown = quote.markdown.trim();
	if (markdown === "") return;
	if (!shortInText(markdown)) {
		composer.quote({ kind: "answer", key: quoteKey(markdown), markdown });
		return;
	}
	// The transcript's `ComposerSegment` type lists mentions only, but its composer, its chip renderer, its
	// `toParts` and its draft store all take a quote chip of this shape (`chips.tsx`).
	composer.insert([quoteChip(quote) as unknown as ComposerSegment, "\n"]);
}
