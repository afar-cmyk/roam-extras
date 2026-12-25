// The page hold: the Quote button over a text selection in an answer, and the way back from a quote in the chat to
// the answer it quotes. It renders for the page's life (a `pageHold`); the button itself is portalled to the body so no
// conversation's layout can clip it.

import { Button } from "@earendil-works/elanor-react";
import { messages as transcriptMessages } from "@earendil-works/pi-roam/v1/transcript";
import { createPortal, ReplyIcon, useMessages } from "@earendil-works/pi-roam/v1/web";
import { useCallback, useEffect, useRef, useState } from "react";
import { composerForQuote, quoteInComposer } from "./composer.ts";
import styles from "./quote-hold.module.css";
import { jumpToQuote, jumpToQuoteText, quoteChipHostOf, quoteChipLabel, quoteElementOf } from "./quotes.ts";
import { rangeRect, type SelectedQuote, selectedQuote } from "./selection.ts";

/** Where the Quote button goes: beside `quote`, anchored at its selection's end (above it when there is room). */
type Placed = {
	readonly quote: SelectedQuote;
	readonly x: number;
	readonly y: number;
	readonly below: boolean;
};

/** Room above a selection under which the button goes above it (else below it). */
const ROOM_ABOVE = 56;

function place(quote: SelectedQuote): Placed {
	const rect = rangeRect(quote.range);
	const above = rect.top >= ROOM_ABOVE;
	return { quote, x: rect.right, y: above ? rect.top - 8 : rect.bottom + 8, below: !above };
}

/** One animation frame (a short timer where the environment has none, as a test DOM). */
function nextFrame(callback: () => void): number {
	return typeof window.requestAnimationFrame === "function"
		? window.requestAnimationFrame(() => callback())
		: window.setTimeout(callback, 0);
}

function cancelFrame(frame: number): void {
	if (typeof window.cancelAnimationFrame === "function") window.cancelAnimationFrame(frame);
	else window.clearTimeout(frame);
}

export function QuoteSelectionHold() {
	const { t } = useMessages(transcriptMessages);
	const [shown, setShown] = useState<Placed | null>(null);
	// Set while the button is pressed: the click may collapse the selection before it reaches our handler.
	const pressing = useRef(false);

	// Watch the page's selection: a non-empty one inside an answer shows the button, anywhere else hides it.
	useEffect(() => {
		let frame = 0;
		const refresh = (): void => {
			if (pressing.current) return;
			cancelFrame(frame);
			frame = nextFrame(() => {
				if (pressing.current) return;
				const quote = selectedQuote(window.getSelection());
				setShown(quote === null ? null : place(quote));
			});
		};
		const hide = (): void => {
			if (pressing.current) return;
			setShown(null);
		};
		const onPointerUp = (): void => {
			const wasPressing = pressing.current;
			pressing.current = false;
			// A press on the button is followed by its click: keep the button there for it.
			if (!wasPressing) refresh();
		};
		document.addEventListener("selectionchange", refresh);
		document.addEventListener("pointerup", onPointerUp);
		window.addEventListener("scroll", hide, true);
		window.addEventListener("resize", hide, true);
		return () => {
			cancelFrame(frame);
			document.removeEventListener("selectionchange", refresh);
			document.removeEventListener("pointerup", onPointerUp);
			window.removeEventListener("scroll", hide, true);
			window.removeEventListener("resize", hide, true);
		};
	}, []);

	// A click on a quote in a message, or on the quote chip in the composer while writing, goes back to the answer's
	// words it quotes.
	useEffect(() => {
		const onClick = (event: MouseEvent): void => {
			const quote = quoteElementOf(event.target);
			if (quote !== null) {
				const selection = window.getSelection();
				if (selection !== null && !selection.isCollapsed) return;
				jumpToQuote(quote, quote.textContent ?? "");
				return;
			}
			const chip = quoteChipHostOf(event.target);
			if (chip === null) return;
			const text = quoteChipLabel(chip);
			if (text.trim() === "") return;
			const scope =
				chip.closest("[data-coding-session]") ?? chip.closest("[data-attach-drop]") ?? chip.ownerDocument;
			jumpToQuoteText(scope, text);
		};
		document.addEventListener("click", onClick);
		return () => document.removeEventListener("click", onClick);
	}, []);

	const quote = useCallback(() => {
		if (shown !== null) {
			const composer = composerForQuote(shown.quote);
			if (composer !== null) quoteInComposer(composer, shown.quote);
		}
		setShown(null);
	}, [shown]);

	return shown === null
		? null
		: createPortal(
				<div
					className={styles.anchor}
					data-quote-selection-anchor=""
					data-below={shown.below ? "" : undefined}
					style={{ left: shown.x, top: shown.y }}
				>
					<Button
						className={styles.button}
						data-quote-selection=""
						hierarchy="secondary"
						iconStart={<ReplyIcon />}
						onClick={quote}
						onMouseDown={(event) => event.preventDefault()}
						onPointerDown={(event) => {
							pressing.current = true;
							// A mouse's press must not move the text selection before the click reads it.
							if (event.pointerType === "mouse") event.preventDefault();
						}}
						type="button"
					>
						{t("quote")}
					</Button>
				</div>,
				document.body,
			);
}
