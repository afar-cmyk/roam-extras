# Projects group

Roam Extras add-on (`roam-extras.projects-group`): a **Projects** group in the coding app's rail, between Archive and
Global. Part of the [Roam Extras](../../README.md) repository.

- **Projects** header: **+** picks a folder (existing or newly created) and makes a `pi.coding.project` named after it;
  the caret folds/unfolds the group.
- **Project rows**: folder icon (click for the 10-swatch colour grid; a personal mark), name (click to fold/unfold; the
  folder icon shows open/closed), **+** (new conversation at that project), **⋯** (Settings / Archive project /
  Delete), caret.
- **Settings**: a modal headed by the project's name with a pencil (inline rename selecting the whole name), folder
  colour, and the project's Session defaults (model, reasoning, folder, shared) as drafts saved together with
  **Save**; **Cancel** or Escape discards them.
- **Delete**: by default only the project is removed and its conversations move to Global (native `moveWorkspace`);
  tick the checkbox to delete everything inside (native confirm wording).
- **Conversations**: the five most recently active show; the rest sit behind a quiet **Show N more** line.
- Global's things and conversations outside projects keep Pi Roam's stock look and behaviour.

Technical details for maintainers and agents: [docs/how-it-works.md](../../docs/how-it-works.md).
