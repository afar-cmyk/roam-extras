# Roam Extras

Small add-ons for **Pi Roam** that make it feel more yours.

One repository, many independent plugins under [`plugins/`](plugins/) — switch each one on or off from Pi Roam's
**Plugins** page, no restart needed.

---

## Plugins

### [Projects group](plugins/projects-group/) · `roam-extras.projects-group`

A **Projects** group in the coding rail, between *Archive* and *Global*.

![Roam Extras: the Projects group in the Pi Roam sidebar, with my-project expanded showing its conversations and a "Show 1 more" line, and mobile-app, pi-roam-addons and website-redesign folded](docs/sidebar.png)

*Real screenshot of Pi Roam with Roam Extras: four projects in the sidebar under **Projects** — `my-project` expanded (five most recent conversations plus the quiet "Show 1 more" line) and the others folded. Each folder has its own colour; the ⋯ menu, + and caret sit at the end of each row.*

- **Projects from folders** — press **+** in *Projects*, pick an existing folder or create one with Pi Roam's folder
  picker, and the project takes its name. Its conversations start in that folder and inherit its Session defaults.
- **Grouped conversations** — each project shows the 5 most recently active conversations; the rest wait behind a quiet
  *Show N more* line.
- **A calm sidebar** — projects are foldable (click the name; the folder icon shows open/closed), sit back at 40 %
  opacity until you hover or focus them, and their **+** / **⋯** buttons appear only when needed.
- **Folder colours** — click a project's folder icon to pick from Pi Roam's 10-colour palette. Your choice, your mark.
- **⋯ menu** — *Settings*, *Archive project* and *Delete*.
- **Settings window** — rename in place with the pencil beside the title, change the folder colour, and edit the
  project's Session defaults (model, reasoning, folder, shared) as drafts; **Save** applies them, **Cancel** discards
  them.
- **Safe delete** — by default only the project goes and its conversations **move to Global** (native move); tick the
  checkbox to delete everything inside, with Pi Roam's own warning.
- **Archive like Pi Roam** — archived projects keep their conversations; clicking one in *Archive* restores it,
  expanded, back into *Projects*.

### [Quote selection](plugins/quote-selection/) · `roam-extras.quote-selection`

Quote just the part of an answer you select, and jump back to it from the quote.

![Roam Extras: Quote selection in Pi Roam — a selected sentence in an answer with the floating Quote button, and the quote chip with a draft reply in the composer](docs/quote-selection.png)

*Real screenshot of Pi Roam with Roam Extras: the sentence "Deploy to one region as a canary." selected in an agent's answer, the floating **Quote** button at its end, and the **Quoted response** chip with a draft reply in the composer.*

- **Quote a selection** — select text in the agent's answer, or in a run's **Steps** view (a thought, a note, a
  call's opened output), and a **Quote** button appears beside it. It quotes only the selected text into the
  conversation's composer as Pi Roam's quote chip (`Quoted response: …`), of every length, which removes with
  Backspace and becomes a quote in the sent message. A selection inside a code block is quoted as a fenced code block.
- **Back to the source** — click a quote in a chat message, or the quote chip in the composer while writing, to
  scroll to the words it quotes in the answer or opened step and highlight them for a moment (the built-in
  whole-answer quotes do this too).

---

## Install

```sh
pi-roam plugin install git:github.com/afar-cmyk/roam-extras
```

Or on Pi Roam's page: **Plugins → Add plugin** → `git:github.com/afar-cmyk/roam-extras`.

Update, turn off or remove it from the same **Plugins** page. Turning a plugin off restores Pi Roam's stock look
and **never loses data** — projects and conversations are native Pi Roam workspaces and sessions, and quotes are
plain message text.

[**Projects group guide →**](plugins/projects-group/README.md) · [**Quote selection guide →**](plugins/quote-selection/README.md) · [**Technical guide (maintainers & LLMs) →**](docs/how-it-works.md) · [`llms.txt`](llms.txt)

---

## Development

```sh
npm install --ignore-scripts
npm run format && npm run check && npm test && npm run test:page
```

Needs Node 26.15.1+ for the `pi-roam` CLI. Each plugin lives in `plugins/<name>/` with its `plugin.json`, maker and
facets; the root `package.json` discovers `plugins/*` automatically.
