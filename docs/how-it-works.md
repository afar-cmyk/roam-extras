# How Roam Extras works (maintainers & LLMs)

Technical reference for the [Roam Extras](../README.md) plugins. The plugin-level docs live in each plugin's
`README.md`; as Pi Roam docs they are also readable by agents through the docs tools.

## Stack

Pi Roam plugins are plain ESM TypeScript/TSX source — no build step. A plugin folder has:

- `plugin.json` — manifest (name, version, title, description, icon, `requires`);
- `plugin.ts` — `plugin("<name>")`, the maker of every name the plugin declares;
- facets by filename — `web.tsx` (page), `server.ts` (server), `worker.ts` (session worker);
- `messages.ts` — every text people read, one catalog per language Pi Roam's page speaks (`en`, `es`, `de`, `fr`, `ja`, `ko`, `zh-Hans`, `zh-Hant`; English first defines the keys and falls back);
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

## Add a new plugin to this repository

1. `plugins/<short-name>/` with `plugin.json` (`"name": "roam-extras.<short-name>"`, version, title, description,
   icon, optional `requires`), `plugin.ts` (`export const <x>Plugin = plugin("roam-extras.<short-name>")`),
   `messages.ts`, `web.tsx` (and `server.ts` if needed), tests.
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
