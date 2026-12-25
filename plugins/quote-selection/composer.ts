// The way from a selection in an answer to the composer of its conversation: the transcript's `AttachDrop` token
// receives the composer's ref (`to`), and our replacement keeps each placed drop zone's ref by its element. A selection
// finds its zone by walking up the DOM; the zone's ref gives the composer handle whose `quote` inserts the quote.

import type { ComposerHandle } from "@earendil-works/pi-roam/v1/web/transcript";
import type { RefObject } from "react";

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
