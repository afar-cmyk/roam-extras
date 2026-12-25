// The maker of the plugin's names: each is `<name>.<short>` (writing-plugins.md, step 1). A module of its own that
// imports nothing of the plugin's, so every file declaring a name imports it without a cycle.

import { plugin, str } from "@earendil-works/pi-roam/v1";

// The maker of the plugin's names.
export const projectsGroupPlugin = plugin("roam-extras.projects-group");

/**
 * The color a person picked for a project's folder icon, from the palette of Pi Roam's own colors (`default`: its
 * secondary icon color; else one of the data-visualization colors, by its name). The person's own mark on the
 * project's row; nothing is stored for the default.
 */
export const FolderColor = projectsGroupPlugin.mark("folder-color", str({ max: 20 }), "default");
