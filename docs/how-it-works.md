# How Roam Extras works (maintainers & LLMs)

Technical reference for the [Roam Extras](../README.md) plugins. The plugin-level docs live in each plugin's
`README.md`; as Pi Roam docs they are also readable by agents through the docs tools.

## Stack

Pi Roam plugins are plain ESM TypeScript/TSX source — no build step. A plugin folder has:

- `plugin.json` — manifest (name, version, title, description, icon, `requires`);
- `plugin.ts` — `plugin("<name>")`, the maker of every name the plugin declares;
- facets by filename — `web.tsx` (page), `server.ts` (server), `worker.ts` (session worker);
- `messages.ts` — every text people read, one catalog per language Pi Roam's page speaks (`en`, `es`, `de`, `fr`, `ja`, `ko`, `zh-Hans`, `zh-Hant`; English first defines the keys and falls back); when a plugin has no texts of its own it reuses another plugin's catalog (`quote-selection` reads `transcriptMessages`);
- `README.md` / `CHANGELOG.md` / `docs/` / `test/`.

The repository is one plugin source with several plugins: root `package.json` has
`"chord": { "plugins": ["plugins/*"] }`. Every folder with a `plugin.json` is its own plugin in Pi Roam's Plugins
page and can be switched on/off separately.

Web facets import from `@earendil-works/pi-roam/v1/web` and the shipped plugins' contracts
(`…/v1/web/coding`, `…/v1/web/sessions`, `…/v1/sessions`, …). Host packages (React, Elanor) are provided by Pi Roam
— never list them as plugin dependencies.

## Plugin: projects-group (`roam-extras.projects-group`)

### Extension points used

- **Rail view**: `Components` + `componentOf(RailView, ProjectsRail, { replaces: true })` (token from
  `@earendil-works/pi-roam/v1/web/coding`). The replacement renders every other registered section from
  `model.sections` (Search, Pinned, third-party) and draws its own tree in place of `pi.coding.places`.
- **Rows**: project rows and the Projects header are custom (Elanor primitives); session rows and Global's things use
  the native `RailRowView`, keeping their menus, inline rename, pin, drag and status marks.
- **Model**: `RailModel` drives everything — `model.level(held)`,
  `model.source.useLevel/useRowLevel/usePathLevel/useThings/useGrouping`, `model.toggle`, `model.state.useOpening`,
  `model.look`, `model.linkOf`, `model.press`, `model.offersAny`, `model.facts`…
- **Folds**: project folds use Pi Roam's own fold state; Archive, Projects group and thing-group folds are stored per
  device in `localStorage` (`roam-extras.projects-group.fold:*`) and synchronised across components with a window
  event.
- **Icons**: only the set exported by `/v1/web` (Elanor Material icons). No emojis, no external assets.
- **Styles**: Elanor semantic tokens (`--semantic-*`) only — light/dark aware.

### Native writes

| Feature | Call |
| --- | --- |
| Create project | Root's `makeWorkspace({ kind: "pi.coding.project", name, input: { folder, machine } })` — the project kind's `making` creates its fixed `Session defaults` thing |
| Rename project | `Workspace` tick `rename.setName({ name })` |
| Folder colour | `MyMarks.set({ workspace, row, mark: "roam-extras.projects-group.folder-color", value })` — mark declared in `plugin.ts` (`str({ max: 20 })`, fallback `"default"`), served by `server.ts` through `serveMarks` |
| Session defaults | `useThing(SessionDefaultsKind, home, thing, ["defaults"])` → `held.can.edit.setFields(partial, ctx)` (only changed fields) |
| Archive / Delete place | Parent's `can.move` tick: `archiveWorkspace`, `removeWorkspace` |
| Move conversations | Project's `can.move`: `moveWorkspace({ workspace, to: parent })` per child |
| Delete confirm | Native `ConfirmSheet` + `RowList`/`CheckRow` with `pi.coding` messages (`removeTitle`, `removeWorkspace`, `removeHere`) |

Colour mark values: `default` or palette ids `100`..`900` (the nine `--semantic-color-background-fill-data-viz-*`
hues); legacy names `information/positive/warning/negative` map to their nearest colour on read. Renaming the plugin
changes the mark namespace, so previously picked colours stop showing.

### Visual rules worth knowing

- Conversations inside a project start at 0.4375 of the rail's step (~14 px), between the folder icon and the project
  name. Project conversation names clamp at `20.8ch`; Global's are untouched.
- Project rows fade to 0.4 opacity on hover-capable viewports ≥48rem unless hovered, focused or with an open popup;
  `+` and `⋯` reveal on interaction (350 ms linger); carets stay visible.
- Settings modal uses Elanor's `Modal` directly (40 rem, blur backdrop) because its heading is the editable project
  name; it does not push a browser history entry.
- Deletion defaults to moving child workspaces to Global before removing the project; the checkbox switches to a
  plain native remove of the whole subtree.

### Files

```text
plugins/projects-group/
├─ plugin.json        manifest
├─ plugin.ts          maker + FolderColor mark declaration
├─ messages.ts        texts in every language Pi's page speaks (en first, fallback)
├─ web.tsx            page facet: replaces RailView
├─ rail.tsx           rail frame: + New, registered sections, PlacesTree
├─ places.tsx         custom tree: conversations, Archive, Projects group, Global things
├─ projects.tsx       project rows, colour popover, ⋯ menu, settings modal, delete sheet
├─ rail.module.css    styles (Elanor tokens)
├─ names.ts           pure helpers (folder → project name)
├─ server.ts          server facet: serveMarks([FolderColor])
└─ test/names.test.ts
```

## Plugin: quote-selection (`roam-extras.quote-selection`)

### Extension points used

- **`AttachDrop` replaced** (`Components` + `componentOf(AttachDrop, QuoteDropZone, { replaces: true })`, token from
  `@earendil-works/pi-roam/v1/web/transcript`): every placed conversation view receives the composer's ref as
  `to: RefObject<ComposerHandle | null>`. Our replacement is the transcript's own drop zone (files and mentions dragged
  over a conversation, scrim, drop handling) with each zone registered in a `WeakMap<Element, RefObject<ComposerHandle>>`
  by its `[data-attach-drop]` element. `composerForQuote(quote)` picks the composer: the selection's own zone when
  it has one (an answer), else the main transcript composer of the session frame (a Steps selection — see the table).
- **`pageHold(self, QuoteSelectionHold)`**: mounted for the page's life. Listens to `selectionchange` (and
  `pointerup`), reads the selection `Range`, and shows a **Quote** button (Elanor `Button`, label from
  `transcriptMessages` so it reads *Citar* in Spanish) in a body portal at the selection's end. Its CSS raises the
  `--button-fill*` variables over the Elanor secondary button's ghost fill (with the surface, an inset border and
  the popup shadow) so it is an opaque pill over the selection; the type, icon, gap and padding are scaled ×1.15
  and the corner is `--semantic-dimension-radius-medium` (the owner asked to keep that radius). A click on an
  element carrying `[data-transcript-quoted]` (the `Message.Quote` the transcript's `SaidText` draws for a Markdown
  blockquote in a person's message) jumps back to the answer or step it quotes. A click on a composer quote chip —
  the editor's `[data-chip-id]` around a `[data-chip-kind="quote"]` host (Elanor's composer view keeps the chip
  object's id there) — reads the label from its `<q>` and searches the session frame's answers (latest first) and
  then its steps views. Other chip kinds (mentions, pastes, uploads) are left alone.

### How the pieces work

| Piece | File | What it does |
| --- | --- | --- |
| Selection → Markdown | `selection.ts` | `selectedQuote(selection)`: both ends inside the same `[data-transcript-answer]`'s `[data-transcript-markdown]`, or inside one run's Steps view (`[data-transcript-steps]` with a run spot, so a thought, a note or an opened call's text); plain selections as trimmed text, selections whose ends are in the same `<pre>` as a fenced code block. `quoteKey(markdown)` is an FNV-1a hash used as the quote's key; `quoteLabel(text)` is the chip's one-line label, cut at 200 characters. |
| Composer for a quote | `composer.ts` | `composerForQuote(quote)`: the selection's own `[data-attach-drop]` zone when it has one (an answer); else the session frame's (`[data-coding-session]`) main transcript composer — `[data-pane="transcript"]` or kept `[data-pane-kept="transcript"]`, else any zone in the frame — so a selection in the Steps pane goes to the main conversation's composer. A steps sheet outside the frame falls back to the page's transcript composer. |
| Quote into composer | `composer.ts`, `quote-hold.tsx` | `quoteInComposer(composer, quote)`. The transcript's `quotedValue` puts a quote of at most 200 characters and 3 lines into the field as a `> …` blockquote and only a longer one as a `quote` chip. So a selection longer than that rule calls `composer.quote({ kind: "answer", key: "selection:<hash>", markdown })` (the native chip, deduplicated by its key); a shorter selection does not go through `quote` at all: it is inserted with `composer.insert([chip, "\n"])`, the same `{ kind: "quote", id, label, text }` chip shape the transcript's `chips.tsx` renders, stores and turns into a blockquote on send (`ComposerSegment`'s type omits it; the runtime accepts it as the composer's own quote chip does). Either way the composer shows the `Quoted response: …` chip; Backspace selects/removes it; sent, it becomes a blockquote in the user message (`Message.Quote`, `data-transcript-quoted`), which is what the click-to-jump handler matches. |
| Quote → answer or step | `quotes.ts` + `text.ts` | `quoteSourceRange(quote, text)` (a quote in a message) looks in the answers before the message first (nearest first), then after it, then in the session frame's steps views; `quoteRangeInScope(scope, text)` (the composer's quote chip) looks in the scope's answers, latest first, then its steps views (shown ones before ones kept hidden in a tab). The scope of a composer chip is its `[data-coding-session]` frame when it has one, else its zone. `findQuoteRange` on a `[data-transcript-steps]` root matches the plain text the same way as on answer Markdown. In each `[data-transcript-markdown]`, `mappedText` rebuilds the text the way the chat showed it when the quote was written (whitespace runs and block boundaries collapsed to spaces; `<button>`, `aria-hidden`, the answer foot and SVG left out) with a map back to text-node offsets; a matching range is built from the map (the whole quote, else the longest word-aligned opening found). `scrollToRange` scrolls its block into view; `highlightRange` uses the CSS Custom Highlight API (`::highlight(roam-extras-quote-selection)` in `quote-hold.module.css`), cleared after 2.6 s; nothing shows where the API is missing. |
| Drop zone | `attachments.tsx` | Copy of the transcript's `AttachDropZone` logic and messages (`dropFiles`, `dropMentions` via `transcriptMessages`), with a ref to the zone for `registerComposerZone`. |
| Plugin words (i18n) | `plugin-texts.ts` | `PluginTexts` contribution: the plugin's title and description in `es`, `de`, `fr`, `ja`, `ko`, `zh-Hans` and `zh-Hant` (English comes from `plugin.json`), so the Plugins page shows them in the reader's language. The plugin has no `messages.ts` of its own: `quote`, `dropFiles` and `dropMentions` are the transcript's translated catalog (`useMessages(transcriptMessages)`), and the chip's words are the transcript's too. |

DOM attributes this plugin relies on (the transcript's, layout's and coding's, not its own): `data-transcript-answer`
(the answer's `<article>`), `data-transcript-markdown` (`AnswerMarkdown`'s root), `data-transcript-steps` (a run's
Steps view, holding its spot as the value), `data-transcript-user` (a message's `Message.Root`),
`data-transcript-quoted` (a quote in a message), `data-attach-drop` (the zone), `data-chip-id` /
`data-chip-kind="quote"` (a composer quote chip and its `<q>` label), `data-coding-session` (the session frame),
`data-pane="transcript"` / `data-pane-kept="transcript"` and `data-pane-kept` (which pane is shown).

### Files

```text
plugins/quote-selection/
├─ plugin.json           manifest
├─ plugin.ts             maker
├─ web.tsx               page facet: replaces AttachDrop, pageHold, PluginTexts
├─ plugin-texts.ts       plugin title/description in the seven other languages
├─ attachments.tsx       AttachDrop replacement (drop zone + composer ref)
├─ attachments.module.css
├─ composer.ts           zones by element → composer ref; composerForQuote(); quoteInComposer()
├─ selection.ts          Selection (answer or Steps) → Markdown quote, label, zone, quoteKey
├─ text.ts               DOM text mapping and quote range lookup (answers and steps)
├─ quotes.ts             quote/chip click → source range (answers, then steps), scroll, highlight
├─ quote-hold.tsx        page hold: Quote button + quote/chip click handler
├─ quote-hold.module.css  button pill, ::highlight, quote spacing before the box
├─ test/quote-selection.test.ts   DOM tests (jsdom)
└─ test/jsdom.d.ts       local jsdom typings (no @types/jsdom installed)
```

Tests use jsdom (the `jsdom` devDependency) and a local `test/jsdom.d.ts` (no `@types/jsdom` is installed); run them
with the Node bundled with Pi Roam (26.15.1+) if the system Node is older (Node 24.7 fails to load jsdom under the
test register). The README screenshot is `docs/quote-selection.png`, a real English capture from the owner's Pi UI
(a selected sentence with the floating Quote button and the quote chip with a draft reply in the composer).

The transcript's message rendering is not ours to change: a sent quote chip becomes a Markdown blockquote and the
transcript draws it as a `Message.Quote` box; `SaidText`/`messageParts` trims the blank lines around quotes. The
stylesheet gives a quote a blank-line `margin-block-start` **before** the box (`:not(:first-child)`) and nothing
after it, so a quote at the top of a message stays tight on both sides and a comment right under a quote keeps the
transcript's normal paragraph gap.

## Add a new plugin to this repository

1. `plugins/<short-name>/` with `plugin.json` (`"name": "roam-extras.<short-name>"`, version, title, description,
   icon, optional `requires`), `plugin.ts` (`export const <x>Plugin = plugin("roam-extras.<short-name>")`),
   `messages.ts` (when it has texts of its own), `web.tsx` (and `server.ts` if needed), tests.
2. Root `package.json` already discovers `plugins/*`; no root change needed.
3. `npm run format && npm run check && npm test && npm run test:page`.
4. It appears as its own switch on Pi Roam's Plugins page, under the same source.

## Development

```sh
npm install --ignore-scripts   # restore node_modules (types, Biome, tests)
npm run format                 # biome check --write .
npm run check                  # tsc + Biome (warnings as errors) + pi-roam plugin check .
npm test                       # server/unit tests (node:test)
npm run test:page              # page tests on stand-ins (jsdom)
```

`pi-roam plugin check .` expects Node 26.15.1+ (the Node bundled with Pi Roam works). Configs extend Pi Roam's own
(`@earendil-works/pi-roam/biome.plugin.json`, `tsconfig.plugin.json`).

When the plugin lives in a folder source, Pi Roam watches it: edit, then **Apply** (`pi-roam apply` or
`pi__control__plugins__apply`) reloads server, workers and pages; after a page-facet change, reload the page.
