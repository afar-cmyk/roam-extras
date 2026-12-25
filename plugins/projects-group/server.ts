// The plugin's server facet: its mark (a project's folder color) declared while the plugin is installed.

import { defineFacet } from "@earendil-works/pi-roam/v1";
import { serveMarks } from "@earendil-works/pi-roam/v1/server";
import { FolderColor } from "./plugin.ts";

export default defineFacet((host) => {
	serveMarks(host, [FolderColor]);
});
