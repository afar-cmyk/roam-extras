// The plugin's page facet: the coding app's rail, with a Projects group between Archive and Global.

import { defineFacet } from "@earendil-works/pi-roam/v1";
import { Components, componentOf } from "@earendil-works/pi-roam/v1/web";
import { RailView } from "@earendil-works/pi-roam/v1/web/coding";
import { ProjectsRail } from "./rail.tsx";

export default defineFacet((_host, self) => {
	self.contribute(Components, [componentOf(RailView, ProjectsRail, { replaces: true })]);
});
