// Finding a quote's text in an answer's rendered DOM: the quote's Markdown was turned to plain text when the message
// was written, so the answer's DOM text is read as that same plain text (blocks and line breaks as spaces) with a map
// back to the DOM positions a highlight Range needs.

const ELEMENT_NODE = 1;
const TEXT_NODE = 3;

/** A position in a text node (what `Range.setStart` / `setEnd` take). */
export type TextPosition = { readonly node: Text; readonly offset: number };

/** An element's text as one line, and where each character came from. */
export type MappedText = {
	/** The collapsed text: whitespace runs as one space, trimmed. */
	readonly text: string;
	/** `positions[i]` is the start of `text[i]`; one more entry is the end just after the last character. */
	readonly positions: readonly TextPosition[];
};

/** Elements whose text stays out of what an answer says (controls, hidden things, the answer's foot). */
const SKIP_TAGS = new Set([
	"BUTTON",
	"HEAD",
	"INPUT",
	"NOSCRIPT",
	"SCRIPT",
	"SELECT",
	"STYLE",
	"SVG",
	"TEMPLATE",
	"TEXTAREA",
]);

/** Elements that start a new line of text (a space in the collapsed text). */
const BLOCK_TAGS = new Set([
	"ADDRESS",
	"ARTICLE",
	"ASIDE",
	"BLOCKQUOTE",
	"DD",
	"DETAILS",
	"DIALOG",
	"DIV",
	"DL",
	"DT",
	"FIELDSET",
	"FIGCAPTION",
	"FIGURE",
	"FOOTER",
	"FORM",
	"H1",
	"H2",
	"H3",
	"H4",
	"H5",
	"H6",
	"HEADER",
	"HGROUP",
	"HR",
	"LI",
	"MAIN",
	"NAV",
	"OL",
	"P",
	"PRE",
	"SECTION",
	"SUMMARY",
	"TABLE",
	"TBODY",
	"TD",
	"TFOOT",
	"TH",
	"THEAD",
	"TR",
	"UL",
]);

function elementOf(node: Node): Element | null {
	if (node.nodeType === ELEMENT_NODE) return node as Element;
	return (node as Node).parentElement ?? null;
}

function skipped(element: Element): boolean {
	if (SKIP_TAGS.has(element.tagName.toUpperCase())) return true;
	if (element.getAttribute("aria-hidden") === "true") return true;
	// The answer's foot (copy, quote, its time) is not part of what it says.
	return element.hasAttribute("data-transcript-answer-foot");
}

/**
 * `root`'s text collapsed as plain prose (whitespace runs and block boundaries as one space, trimmed), with where each
 * character is in the DOM.
 */
export function mappedText(root: Element): MappedText {
	let text = "";
	const positions: TextPosition[] = [];
	let pendingSpace = false;
	/** Where the whitespace run that `pendingSpace` turns into a space starts (the space is mapped there). */
	let spaceAt: TextPosition | null = null;
	let last: TextPosition | null = null;

	const add = (char: string, position: TextPosition): void => {
		if (pendingSpace && text !== "" && !text.endsWith(" ")) {
			text += " ";
			positions.push(spaceAt ?? position);
		}
		pendingSpace = false;
		spaceAt = null;
		text += char;
		positions.push(position);
		last = position;
	};

	const space = (): void => {
		pendingSpace = true;
	};

	const visit = (node: Node): void => {
		if (node.nodeType === TEXT_NODE) {
			const textNode = node as Text;
			for (let offset = 0; offset < textNode.data.length; offset++) {
				const char = textNode.data[offset]!;
				if (/\s/.test(char)) {
					space();
					spaceAt ??= { node: textNode, offset };
					continue;
				}
				add(char, { node: textNode, offset });
			}
			return;
		}
		if (node.nodeType !== ELEMENT_NODE) return;
		const element = node as Element;
		if (skipped(element)) return;
		const tag = element.tagName.toUpperCase();
		if (tag === "BR") {
			space();
			return;
		}
		const block = BLOCK_TAGS.has(tag);
		if (block) space();
		for (const child of node.childNodes) visit(child);
		if (block) space();
	};

	visit(root);
	const end = last as TextPosition | null;
	if (end !== null) positions.push({ node: end.node, offset: end.offset + 1 });
	return { text, positions };
}

/** `text` with whitespace collapsed to single spaces and trimmed, as `mappedText` reads an element. */
export function collapse(text: string): string {
	return text.replace(/\s+/g, " ").trim();
}

function rangeAt(positions: readonly TextPosition[], start: number, end: number): Range | null {
	if (start < 0 || end <= start || end >= positions.length) return null;
	const startAt = positions[start];
	const endAt = positions[end];
	if (startAt === undefined || endAt === undefined) return null;
	const document = startAt.node.ownerDocument;
	if (document === null) return null;
	const range = document.createRange();
	range.setStart(startAt.node, startAt.offset);
	range.setEnd(endAt.node, endAt.offset);
	if (range.collapsed) return null;
	return range;
}

/** `range` covering the first occurrence of `needle` (collapsed) in `root`'s collapsed text. */
export function findTextRange(root: Element, needle: string): Range | null {
	const wanted = collapse(needle);
	if (wanted === "") return null;
	const { text, positions } = mappedText(root);
	const at = text.indexOf(wanted);
	if (at === -1) return null;
	return rangeAt(positions, at, at + wanted.length);
}

/**
 * A range in `root` for `quote` (the plain text a quote shows): the whole quote where the rendered answer holds it,
 * else the longest opening of it that does (a quote whose Markdown rendered differently, such as a link whose label
 * the quote kept or emphasis that spans a code span).
 */
export function findQuoteRange(root: Element, quote: string): Range | null {
	const wanted = collapse(quote);
	if (wanted === "") return null;
	const whole = findTextRange(root, wanted);
	if (whole !== null) return whole;
	const { text, positions } = mappedText(root);
	if (text === "") return null;
	// Try the longest opening of the quote (up to a readable length) that the rendered answer holds, word by word.
	const head = wanted.slice(0, 160);
	const words = head.split(" ");
	for (let end = words.length; end > 0; end--) {
		const candidate = words.slice(0, end).join(" ");
		if (candidate.length < 8) break;
		const at = text.indexOf(candidate);
		if (at !== -1) return rangeAt(positions, at, at + candidate.length);
	}
	return null;
}

/** `element`'s element ancestor (for the range a jump made): kept for callers that walk nodes themselves. */
export function closestElement(node: Node, selector: string): Element | null {
	return elementOf(node)?.closest(selector) ?? null;
}
