import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { composerForQuote, quoteInComposer, registerComposerZone } from "../composer.ts";
import { quoteSelectionPlugin } from "../plugin.ts";
import { pluginTexts } from "../plugin-texts.ts";
import { quoteChipHostOf, quoteChipLabel, quoteElementOf, quoteRangeInScope, quoteSourceRange } from "../quotes.ts";
import { fenceFor, markdownOfSelection, quoteKey, quoteLabel, selectedQuote } from "../selection.ts";
import { collapse, findQuoteRange, findTextRange, mappedText } from "../text.ts";

function dom(html: string): { document: Document } {
	const page = new JSDOM(`<!doctype html><html><body>${html}</body></html>`);
	return { document: page.window.document as unknown as Document };
}

function select(document: Document, startNode: Node, startOffset: number, endNode: Node, endOffset: number): Selection {
	const range = document.createRange();
	range.setStart(startNode, startOffset);
	range.setEnd(endNode, endOffset);
	const selection = document.defaultView!.getSelection()!;
	selection.removeAllRanges();
	selection.addRange(range);
	return selection;
}

test("a selected text becomes a trimmed Markdown quote; code gets fenced", () => {
	assert.equal(markdownOfSelection("  Hola mundo\n", false), "Hola mundo");
	assert.equal(markdownOfSelection("  const a = 1;\n", true), "```\nconst a = 1;\n```");
	// A code selection holding backticks gets a longer fence than any run in it.
	assert.equal(fenceFor("a `b` c"), "```");
	assert.equal(fenceFor("a ``` b"), "````");
	assert.ok(markdownOfSelection("a ``` b", true).startsWith("````\n"));
	assert.equal(markdownOfSelection("  ", false), "");
});

test("a quote chip's label is the selected words on one line, cut at 200 characters", () => {
	assert.equal(quoteLabel("  hello\n   world "), "hello world");
	assert.equal(quoteLabel("a".repeat(200)), "a".repeat(200));
	assert.equal(quoteLabel("a".repeat(201)), `${"a".repeat(200)}…`);
	assert.equal(quoteLabel("😀".repeat(201)), `${"😀".repeat(200)}…`);
});

type Composer = Parameters<typeof quoteInComposer>[0];
type Quote = Parameters<typeof quoteInComposer>[1];

function fakeComposer(): { composer: Composer; calls: { kind: string; value: unknown }[] } {
	const calls: { kind: string; value: unknown }[] = [];
	const composer = {
		quote: (value: unknown) => calls.push({ kind: "quote", value }),
		insert: (value: unknown) => calls.push({ kind: "insert", value }),
		fill: (value: unknown) => calls.push({ kind: "fill", value }),
	} as unknown as Composer;
	return { composer, calls };
}

function selectionQuote(markdown: string, label = markdown): Quote {
	return { markdown, label, range: {} as Range, zone: null };
}

test("a short selection quote goes in as the composer's quote chip, never as loose text", () => {
	const { composer, calls } = fakeComposer();
	quoteInComposer(composer, selectionQuote("hello world"));
	assert.equal(calls.length, 1);
	assert.equal(calls[0]?.kind, "insert");
	const segments = calls[0]?.value as unknown[];
	assert.equal(segments.length, 2);
	const chip = segments[0] as { kind: string; id: string; label: string; text: string };
	assert.equal(chip.kind, "quote");
	assert.match(chip.id, /^quote:selection:[0-9a-f]{8}:/);
	assert.equal(chip.label, "hello world");
	assert.equal(chip.text, "hello world");
	assert.equal(segments[1], "\n");
});

test("a long selection quote uses the composer's own quote (which makes its chip)", () => {
	const { composer, calls } = fakeComposer();
	const long = "x".repeat(201);
	quoteInComposer(composer, selectionQuote(long, "x"));
	assert.equal(calls.length, 1);
	assert.equal(calls[0]?.kind, "quote");
	assert.deepEqual(calls[0]?.value, { kind: "answer", key: quoteKey(long), markdown: long });

	const { composer: byLines, calls: lineCalls } = fakeComposer();
	const lines = "one\ntwo\nthree\nfour";
	quoteInComposer(byLines, selectionQuote(lines, "one"));
	assert.equal(lineCalls[0]?.kind, "quote");
	assert.deepEqual(lineCalls[0]?.value, { kind: "answer", key: quoteKey(lines), markdown: lines });
});

test("the plugin's title and description are given in every non-English language Pi Roam speaks", () => {
	assert.deepEqual(
		pluginTexts.map((entry) => entry.locale).sort(),
		["de", "es", "fr", "ja", "ko", "zh-Hans", "zh-Hant"].sort(),
	);
	for (const entry of pluginTexts) {
		const words = entry.plugins[quoteSelectionPlugin.name];
		assert.ok(words?.title && words.title.length > 0, `${entry.locale}: title`);
		assert.ok(words?.description && words.description.length > 0, `${entry.locale}: description`);
	}
});

test("a selection quote's key is derived from its Markdown", () => {
	assert.equal(quoteKey("hello"), quoteKey("hello"));
	assert.notEqual(quoteKey("hello"), quoteKey("world"));
	assert.match(quoteKey("hello"), /^selection:[0-9a-f]{8}$/);
});

test("an answer's DOM text is read as plain prose (blocks and breaks as spaces, controls left out)", () => {
	const { document } = dom(
		`<div data-transcript-markdown>
			<p>Hello <b>world</b>!</p>
			<p>Second line<br>of it</p>
			<button>Copy</button>
			<p aria-hidden="true">Hidden</p>
			<p data-transcript-answer-foot=""><button>Quote</button></p>
		</div>`,
	);
	const root = document.querySelector("[data-transcript-markdown]")!;
	assert.equal(mappedText(root).text, "Hello world! Second line of it");
	const found = findTextRange(root, "world! Second");
	assert.ok(found);
	assert.equal(collapse(found.toString()), "world! Second");
	assert.equal(findTextRange(root, "Hidden"), null);
	assert.equal(findTextRange(root, "Copy"), null);
	assert.equal(findTextRange(root, "   "), null);
});

test("a quote finds its whole text in an answer, or the longest opening that rendered the same", () => {
	const { document } = dom(
		`<div data-transcript-markdown>
			<p>The quick brown fox jumps over the lazy dog and more.</p>
		</div>`,
	);
	const root = document.querySelector("[data-transcript-markdown]")!;
	assert.equal(collapse(findQuoteRange(root, "  The   quick brown fox  ")?.toString() ?? ""), "The quick brown fox");
	// Words the rendered answer dropped (here anything after the DOM text): the opening still highlights.
	const shortened = dom(`<div data-transcript-markdown><p>The quick brown fox jumps over the lazy dog</p></div>`);
	const shortenedRoot = shortened.document.querySelector("[data-transcript-markdown]")!;
	assert.equal(
		collapse(
			findQuoteRange(shortenedRoot, "The quick brown fox jumps over the lazy dog and more.")?.toString() ?? "",
		),
		"The quick brown fox jumps over the lazy dog",
	);
	assert.equal(findQuoteRange(root, "not in the answer at all, no"), null);
});

test("selectedQuote reads a selection inside an answer: its Markdown, its zone; outside an answer it is null", () => {
	const { document } = dom(`
		<div data-attach-drop>
			<article data-transcript-answer="final">
				<div data-transcript-markdown><p>Hello <b>world</b> again</p></div>
			</article>
			<article data-transcript-answer="final">
				<div data-transcript-markdown><pre><code>const x = 1;</code></pre></div>
			</article>
			<p data-outside="">outside the answers</p>
		</div>
	`);
	const zone = document.querySelector("[data-attach-drop]")!;
	const paragraph = document.querySelector("article p")!;
	const bold = paragraph.querySelector("b")!;
	const quote = selectedQuote(select(document, paragraph.firstChild!, 0, bold.firstChild!, 5));
	assert.ok(quote);
	assert.equal(quote?.markdown, "Hello world");
	assert.equal(quote?.zone, zone);

	const code = document.querySelector("pre code")!;
	const codeQuote = selectedQuote(select(document, code.firstChild!, 0, code.firstChild!, 12));
	assert.equal(codeQuote?.markdown, "```\nconst x = 1;\n```");

	const outside = document.querySelector("[data-outside]")!;
	assert.equal(selectedQuote(select(document, outside.firstChild!, 0, outside.firstChild!, 7)), null);
});

test("a selection across two answers is not quoted", () => {
	const { document } = dom(`
		<article data-transcript-answer="final"><div data-transcript-markdown><p>First answer</p></div></article>
		<article data-transcript-answer="final"><div data-transcript-markdown><p>Second answer</p></div></article>
	`);
	const [first, second] = document.querySelectorAll("article p");
	const selection = select(document, first!.firstChild!, 0, second!.firstChild!, 6);
	assert.equal(selectedQuote(selection), null);
});

test("a clicked quote is found from an element or a text node inside it", () => {
	const { document } = dom(`<blockquote data-transcript-quoted="">quoted words</blockquote><p>elsewhere</p>`);
	const quote = document.querySelector("[data-transcript-quoted]")!;
	assert.equal(quoteElementOf(quote), quote);
	assert.equal(quoteElementOf(quote.firstChild), quote);
	assert.equal(quoteElementOf(document.querySelector("p")), null);
	assert.equal(quoteElementOf(document), null);
	assert.equal(quoteElementOf(null), null);
});

test("a quote in a message finds the answer it quotes, the nearest answer before it first", () => {
	const { document } = dom(`
		<main>
			<article data-transcript-answer="final"><div data-transcript-markdown><p>First answer about the server.</p></div></article>
			<article data-transcript-answer="final"><div data-transcript-markdown><p>The file is there and more.</p></div></article>
			<div data-transcript-user="own"><blockquote data-transcript-quoted="">The file is there</blockquote></div>
			<article data-transcript-answer="final"><div data-transcript-markdown><p>Another answer after the message.</p></div></article>
		</main>
	`);
	const articles = document.querySelectorAll("article");
	const quote = document.querySelector("[data-transcript-quoted]")!;
	const range = quoteSourceRange(quote, quote.textContent ?? "");
	assert.ok(range);
	assert.equal(range.toString(), "The file is there");
	assert.equal((range.startContainer.parentElement as Element).closest("article"), articles[1]);
});

test("a quote matches the nearest earlier answer when the same words appear more than once", () => {
	const { document } = dom(`
		<main>
			<article data-transcript-answer="final"><div data-transcript-markdown><p>The file is there.</p></div></article>
			<article data-transcript-answer="final"><div data-transcript-markdown><p>The file is there.</p></div></article>
			<div data-transcript-user="own"><blockquote data-transcript-quoted="">The file is there.</blockquote></div>
		</main>
	`);
	const articles = document.querySelectorAll("article");
	const quote = document.querySelector("[data-transcript-quoted]")!;
	const range = quoteSourceRange(quote, quote.textContent ?? "");
	assert.ok(range);
	assert.equal((range.startContainer.parentElement as Element).closest("article"), articles[1]);
});

test("a click on a quote chip in the composer finds its host and label; other chips are left alone", () => {
	const { document } = dom(`
		<span data-chip-id="quote:selection:123:abc">
			<span data-chip-kind="quote"><q>hello <span>world</span></q></span>
		</span>
		<span data-chip-id="upload:1"><span data-chip-kind="upload">Upload image.png</span></span>
	`);
	const host = document.querySelector("[data-chip-id]")!;
	assert.equal(quoteChipHostOf(host.querySelector("q")), host);
	assert.equal(quoteChipHostOf(host.querySelector("q span")), host);
	assert.equal(quoteChipLabel(host), "hello world");
	assert.equal(quoteChipHostOf(document.querySelector('[data-chip-id="upload:1"]')), null);
	assert.equal(quoteChipHostOf(document.body), null);
	assert.equal(quoteChipHostOf(null), null);
});

test("a quote chip in the composer finds its answer in its own conversation, latest answer first", () => {
	const { document } = dom(`
		<div data-attach-drop="zone-1">
			<article data-transcript-answer="final"><div data-transcript-markdown><p>The file is there.</p></div></article>
			<article data-transcript-answer="final"><div data-transcript-markdown><p>Another answer.</p></div></article>
			<article data-transcript-answer="final"><div data-transcript-markdown><p>The file is there.</p></div></article>
		</div>
		<div data-attach-drop="zone-2">
			<article data-transcript-answer="final"><div data-transcript-markdown><p>Another conversation.</p></div></article>
		</div>
	`);
	const zone = document.querySelector('[data-attach-drop="zone-1"]')!;
	const articles = zone.querySelectorAll("article");
	const range = quoteRangeInScope(zone, "The file is there");
	assert.ok(range);
	assert.equal((range.startContainer.parentElement as Element).closest("article"), articles[2]);
	assert.equal(quoteRangeInScope(zone, "Another conversation"), null);
});

test("a selection in a run's steps view (a thought) is quoted, without an AttachDrop zone of its own", () => {
	const { document } = dom(`
		<div data-transcript-steps="run-1"><p>I think the file is there.</p></div>
		<div data-transcript-steps=""><p>This empty state is not a step.</p></div>
	`);
	const p = document.querySelector('[data-transcript-steps="run-1"] p')!;
	const quote = selectedQuote(select(document, p.firstChild!, 8, p.firstChild!, 25));
	assert.equal(quote?.markdown, "the file is there");
	assert.equal(quote?.label, "the file is there");
	assert.equal(quote?.zone, null);

	const empty = document.querySelector('[data-transcript-steps=""] p')!;
	assert.equal(selectedQuote(select(document, empty.firstChild!, 0, empty.firstChild!, 4)), null);
});

test("a quote from a steps view goes to its session frame's main transcript composer", () => {
	const { document } = dom(`
		<div data-coding-session="s1">
			<div data-pane="transcript">
				<div data-attach-drop="main">
					<article data-transcript-answer="final"><div data-transcript-markdown><p>An answer.</p></div></article>
				</div>
			</div>
			<div data-pane="steps"><div data-transcript-steps="run-1"><p>thought words</p></div></div>
			<div data-pane="subagent"><div data-attach-drop="sub"><p>A subagent's composer.</p></div></div>
		</div>
	`);
	const main = { name: "main" };
	const sub = { name: "sub" };
	registerComposerZone(document.querySelector('[data-attach-drop="main"]')!, { current: main } as never);
	registerComposerZone(document.querySelector('[data-attach-drop="sub"]')!, { current: sub } as never);
	const p = document.querySelector("[data-transcript-steps] p")!;
	const quote = selectedQuote(select(document, p.firstChild!, 0, p.firstChild!, 13));
	assert.ok(quote);
	assert.equal(quote.markdown, "thought words");
	assert.equal(composerForQuote(quote), main);
});

test("a quote chip of a thought finds it in the session's steps view when no answer holds it", () => {
	const { document } = dom(`
		<div data-coding-session="s1">
			<div data-pane="transcript">
				<article data-transcript-answer="final"><div data-transcript-markdown><p>An answer.</p></div></article>
				<div data-transcript-user="own"><blockquote data-transcript-quoted="">the file is there</blockquote></div>
			</div>
			<div data-pane="steps"><div data-transcript-steps="run-1"><p>I think the file is there.</p></div></div>
		</div>
	`);
	const frame = document.querySelector("[data-coding-session]")!;
	const range = quoteRangeInScope(frame, "the file is there");
	assert.ok(range);
	assert.equal(collapse(range.toString()), "the file is there");
	assert.ok((range.startContainer.parentElement as Element).closest("[data-transcript-steps]"));

	const quote = document.querySelector("[data-transcript-quoted]")!;
	const source = quoteSourceRange(quote, quote.textContent ?? "");
	assert.ok(source);
	assert.equal(collapse(source.toString()), "the file is there");
	assert.ok((source.startContainer.parentElement as Element).closest("[data-transcript-steps]"));
});

test("a quote no loaded answer holds finds nothing", () => {
	const { document } = dom(`
		<article data-transcript-answer="final"><div data-transcript-markdown><p>Some answer text.</p></div></article>
		<div data-transcript-user="own"><blockquote data-transcript-quoted="">not there</blockquote></div>
	`);
	const quote = document.querySelector("[data-transcript-quoted]")!;
	assert.equal(quoteSourceRange(quote, quote.textContent ?? ""), null);
});
