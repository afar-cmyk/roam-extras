# Projects group

Roam Extras add-on (`roam-extras.projects-group`): a **Projects** group in the coding app's rail, between Archive and
Global. Part of the [Roam Extras](../../README.md) repository.

- **Projects** header: **+** picks a folder (existing or newly created) and makes a `pi.coding.project` named after it;
  the caret folds/unfolds the group.
- **Project rows**: folder icon (click it to pick a colour; personal mark), name (click it to fold/unfold; the folder
  icon shows open/closed), **+** (new conversation at that project), **⋯** (Configuración / Archivar proyecto /
  Eliminar), caret.
- **Configuración**: a modal headed by the project's name with a pencil (inline rename), folder colour grid, and the
  project's Session defaults (model, reasoning, folder, shared) as drafts saved together with **Guardar**;
  **Cancelar**/Escape discards them.
- **Eliminar** defaults to deleting only the project and moving its conversations to Global (native `moveWorkspace`);
  tick the checkbox to delete everything inside (native confirm wording).
- Only the five most recently active conversations show; the rest sit behind a quiet **Mostrar N más** line.
- Global's things and conversations outside projects keep Pi Roam's stock look and behaviour.
