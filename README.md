# Roam Extras

**Small, thoughtful add-ons for [Pi Roam](https://pi.dev)** — the ones that make the sidebar feel like *yours*.
One repository, many plugins: every folder under [`plugins/`](plugins/) is an independent plugin you can switch on or
off from Pi Roam's **Plugins** page (in Spanish, *Complementos*).

> **Resumen en español**: add-ons para la página de Pi Roam. Este repositorio contiene varios plugins independientes
> bajo `plugins/`. El primero, **Projects group**, añade un grupo **Proyectos** a la barra lateral: crea proyectos a
> partir de carpetas, agrupa sus conversaciones, colorea sus carpetas, y permite configurarlos, archivarlos o
> eliminarlos con métodos nativos de Pi Roam. Se instala con
> `pi-roam plugin install git:github.com/afar-cmyk/roam-extras`.

---

## What's inside

| Plugin | Title | What it does |
| --- | --- | --- |
| [`roam-extras.projects-group`](plugins/projects-group/) | **Projects group** | A **Projects** group in the coding rail: turn folders into projects, keep each project's conversations together, colour folders, and manage projects (settings, archive, delete) from the rail. |

---

## Quick start

```sh
# install from GitHub
pi-roam plugin install git:github.com/afar-cmyk/roam-extras
```

Or on Pi Roam's page: **Plugins** (Complementos) → **Add plugin** → paste
`git:github.com/afar-cmyk/roam-extras`.

Then open the coding app. The sidebar gets a **Projects** group between *Archive* and *Global*:

```text
+ New
  Search
  Archive
Projects                    +  v
  [folder] pi-roam-addons     +  v
    My first conversation
    Another conversation
    ... Mostrar 3 más v
Global
  AGENTS.md files
  ...
```

---

## Projects group — what it does

### Projects from folders
- **+** in the **Projects** header opens a small window: pick an existing folder or type a new path (Pi Roam's own folder
  picker can even create it), and the project is named after the folder. You can edit the name before creating it.
- A project is a native `pi.coding.project` workspace with its own `Session defaults` thing: new conversations started
  in it work in that folder and inherit its defaults (model, reasoning, folder, sharing).
- **+** on a project row starts a conversation already pointing at that project (and its folder).

### A sidebar that reads well
- Conversations live **under their project**; Global's own conversations stay at the top as always.
- Projects are **foldable** (the folder icon shows open/closed; the caret `v` / `>` shows the state). Clicking the
  project's name folds or unfolds it — it never navigates away by accident.
- Only the **5 most recently active** conversations of a project are shown; the rest wait behind a quiet
  `── Mostrar N más v ──` line (which becomes `Mostrar menos ^` when all are shown).
- **Hierarchy at a glance**: project rows sit back (≈40 % opacity) while conversations stay at full strength; pointing
  at or focusing a project brings it to 100 %. On a desktop, the **+** and **⋯** buttons appear on hover/focus and fade
  away ~350 ms after you leave; carets are always visible. Touch screens show everything full.
- **Folder colour**: click a project's folder icon to pick a colour from a small grid (Pi Roam's own palette: default,
  blue, orange, red, teal, green, yellow, pink, salmon, brown). It is a **personal mark** — only you see it, and it
  follows you across devices. The pencil tooltip on hover says *Cambiar color*.

### Managing a project — the ⋯ menu
Each project has **⋯** with three actions:

| Action | What it does |
| --- | --- |
| **Configuración** (Settings) | Opens the project settings window (below). |
| **Archivar proyecto** | Native archive: the project and its conversations move to *Archive*, where clicking the project restores it (expanded) back into **Projects**. |
| **Eliminar** | Native delete, with a safety net (below). |

### The project settings window
A clean modal headed by the **project's name** with a **pencil**:

- **Rename**: click the pencil → the whole name is selected → type → **Enter** or click outside ends editing;
  **Escape** cancels just the edit. *Clicking the name itself does nothing.*
- **Folder colour**: the same 10-swatch grid.
- **Session defaults** (in one grouped card, with a two-line italic note):
  - **Modelo** and **Razonamiento** (Pi Roam's `ModelPicker`),
  - **Carpeta** (session folder choice, native `LocationPicker`),
  - **Compartida con las personas de aquí** (shared switch).
- **Borradores**: name, colour *and* the Session defaults above are **drafts** until you press **Guardar**
  (`setFields`, `setName`, mark write — native calls). **Cancelar**, Escape or clicking outside discards everything.
- At the foot: **Eliminar** (quiet, red) on the left; **Cancelar** and **Guardar** on the right. Configuración is
  *Settings*; *Archive* and *Delete* live in the ⋯ menu and act at once.

### Deleting safely
Press **Eliminar** (from ⋯ or from the settings window) and Pi Roam's native confirm sheet appears:

- **By default only the project is deleted**: its conversations (and any other space inside) are **moved up to Global**
  using the native `moveWorkspace` — nothing is lost. They keep working, now under Global.
- Tick **«Eliminar también sus N conversaciones»** and the native warning appears: everything inside is deleted with
  the project (irreversible), in one native `removeWorkspace` commit.
- No permission to move spaces inside? The sheet says so and offers the checkbox.

### Archive behaves like Pi Roam
Archiving a project archives its subtree (its conversations travel with it). In the **Archive** fold only the project
appears (Pi Roam lists archived workspaces whose parent is live); clicking it **restores** it — expanded — into
**Projects** (and opens the group), without navigating anywhere. Archived **conversations** keep the stock Pi Roam
behaviour: click restores and opens.

---

## Good to know

- **Nothing lives outside Pi Roam.** Projects are native `pi.coding.project` workspaces; conversations are native
  sessions; colours are personal marks (`roam-extras.projects-group.folder-color`); everything else is derived.
- **Turning the plugin off / uninstalling it does not lose data.** The rail simply returns to stock Pi Roam; projects
  and conversations stay exactly where they were (you still see them in Pi Roam's own tree). Turn it back on and your
  colours come back.
- **Small screens and keyboards**: every control is a real `<button>` with visible focus, `aria-expanded`/`aria-pressed`
  where it applies, and tooltips/aria labels in Spanish and English.
- **Pi Roam's own UI is reused** wherever possible: folder picker, model/thinking picker, location picker, switches,
  headers, icons, design tokens. This plugin only replaces the rail's *view*.

---

## Install, update, turn off

| What | How |
| --- | --- |
| Install | `pi-roam plugin install git:github.com/afar-cmyk/roam-extras` or **Add plugin** on the Plugins page |
| Update | **Check updates / Update** on the Plugins page, or `pi-roam plugin update` |
| Turn one plugin off | The switch next to its row on the Plugins page (Complementos) — instant, no restart |
| Remove the source | Remove it on the Plugins page; data stays |

Requirements: a Pi Roam installation with its shipped `pi.coding` and `pi.sessions` plugins. For development you also
need Node 26.15.1+ (the `pi-roam` CLI checks it) and npm.

---

## Repository layout

```text
roam-extras/
├─ package.json              # "chord": { "plugins": ["plugins/*"] } — one repository, many plugins
├─ package-lock.json
├─ tsconfig.json             # extends @earendil-works/pi-roam/tsconfig.plugin.json
├─ biome.json                # extends Pi Roam's Biome rules
├─ CHANGELOG.md
├─ README.md                 # this file
└─ plugins/
   └─ projects-group/        # plugin roam-extras.projects-group
      ├─ plugin.json         # manifest: name, version, title, description, icon, requires
      ├─ plugin.ts           # plugin maker + FolderColor mark declaration
      ├─ messages.ts         # every text people read (en + es)
      ├─ web.tsx             # page facet: contributes the rail replacement
      ├─ rail.tsx            # rail frame: + New, registered sections, PlacesTree
      ├─ places.tsx          # custom tree: conversations, Archive, Projects group, Global things
      ├─ projects.tsx        # project rows, colour popover, ⋯ menu, settings modal, delete sheet
      ├─ rail.module.css     # styles, Elanor tokens only
      ├─ names.ts            # pure helpers (folder → project name)
      ├─ server.ts           # server facet: serveMarks([FolderColor])
      └─ test/names.test.ts
```

---

## How it works (for maintainers and LLMs)

**Stack**: Pi Roam plugins are plain ESM TypeScript/TSX source — no build step for you. A plugin has a `plugin.json`,
a maker `plugin.ts` and facets by filename (`web.tsx`, `server.ts`, …). Web facets import from
`@earendil-works/pi-roam/v1/web` and the shipped plugins' contracts (`…/v1/web/coding`, `…/v1/web/sessions`,
`…/v1/sessions`, …).

**Extension points used**
- `Components` + `componentOf(RailView, ProjectsRail, { replaces: true })` from `@earendil-works/pi-roam/v1/web/coding`
  replaces the coding app's rail view. The replacement still renders every registered section from `model.sections`
  (Search, Pinned, any third-party) and draws its own tree where `pi.coding.places` would be.
- Native `RailRowView` draws session rows and Global's things (so their menus, rename-in-place, pin, drag and status
  marks stay intact). Project rows and the Projects header are custom, built with the same Elanor primitives and
  tokens.
- `RailModel` (`model.level(held)`, `model.source.useLevel/useRowLevel/usePathLevel/useThings/useGrouping`,
  `model.toggle`, `model.state.useOpening`, `model.look`, `model.linkOf`, `model.press`) drives everything.
  Project folds use Pi Roam's own fold state; Archive, Projects group and thing-group folds are stored per device in
  `localStorage` (`roam-extras.projects-group.fold:*`) and synchronised across components with a window event.
- Icons: only the set exported by `/v1/web` (Elanor Material icons) — no emojis, no external assets.

**Writes (all native Pi Roam calls)**
- Create project: root's `makeWorkspace({ kind: "pi.coding.project", name, input: { folder, machine } })`
  (the project kind's `making` generates its fixed `Session defaults` thing).
- Rename project: `Workspace` tick `rename.setName({ name })`.
- Colour: `MyMarks.set({ workspace, row, mark: "roam-extras.projects-group.folder-color", value })` — mark declared in
  `plugin.ts` with `str({ max: 20 }), fallback "default"`, served by `server.ts` via `serveMarks`. Values are
  `default` or the palette ids `100`..`900`; legacy names `information/positive/warning/negative` still map to their
  nearest colour on read.
- Session defaults: `useThing(SessionDefaultsKind, home, thing, ["defaults"])` → `held.can.edit.setFields(partial, ctx)`
  (only changed fields are sent; values are drafted in the modal).
- Archive / Delete / Move conversations: `archiveWorkspace`, `removeWorkspace`, `moveWorkspace` on the parent
  place's `can.move` tick; the project's own `can.move` moves its children to Global before deleting the project.
- Delete confirm: the native `ConfirmSheet` + `RowList`/`CheckRow` with Pi Roam's own `pi.coding` delete wording
  (`removeTitle`, `removeWorkspace`, `removeHere`).

**Visual rules worth knowing**
- Only Elanor semantic tokens (`--semantic-*`) — theme-aware (light/dark).
- Conversations inside a project start at 0.4375 of the rail's step (~14 px), between the folder and the project's
  name, so names fit more text. Conversation names inside projects clamp at `20.8ch`; Global's are untouched.
- Project rows fade to 0.4 opacity on hover-capable viewports ≥48rem unless hovered/focused/open; `+`/`⋯` reveal on
  interaction (350 ms linger); carets always visible.
- Settings modal uses Elanor's `Modal` directly (40rem, blur backdrop) because the sheet's title had to be the
  editable project name; it does not push a browser history entry.

**Add a new plugin to this repository**
1. `plugins/<short-name>/` with `plugin.json` (`"name": "roam-extras.<short-name>"`, version, title, description,
   icon, optional `requires`), `plugin.ts` (`export const <x>Plugin = plugin("roam-extras.<short-name>")`),
   `messages.ts`, `web.tsx` (and `server.ts` if needed), tests.
2. Root `package.json` already discovers `plugins/*`; no root change needed.
3. `npm run format && npm run check && npm test && npm run test:page`.
4. It appears as its own switch on Pi Roam's Plugins page, under the same source.

---

## Development

```sh
npm install --ignore-scripts   # restore node_modules (types, Biome, tests)
npm run format                 # biome check --write .
npm run check                  # tsc + Biome (warnings as errors) + pi-roam plugin check .
npm test                       # server/unit tests (node:test)
npm run test:page              # page tests on stand-ins (jsdom)
```

`pi-roam plugin check .` expects Node 26.15.1+ (the Node bundled with Pi Roam works; the `pi-roam` command from the
PATH is enough if your Node is new enough). Formatter/linter configs extend Pi Roam's own
(`@earendil-works/pi-roam/biome.plugin.json`, `tsconfig.plugin.json`).

When the plugin lives in a folder source, Pi Roam watches it: edit, then **Apply** (or `pi-roam apply`, or
`pi__control__plugins__apply`) reloads server, workers and pages. After a page-facet change, reload the page.

---

## License

No license has been chosen yet.
