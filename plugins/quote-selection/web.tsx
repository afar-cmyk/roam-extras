// The plugin's page facet: the transcript's drop zone replaced to keep each conversation's composer handle, and the
// page hold that quotes a text selection in an answer and takes a quote in the chat back to what it quotes.

import { defineFacet } from "@earendil-works/pi-roam/v1";
import { Components, componentOf, pageHold } from "@earendil-works/pi-roam/v1/web";
import { AttachDrop } from "@earendil-works/pi-roam/v1/web/transcript";
import { QuoteDropZone } from "./attachments.tsx";
import { QuoteSelectionHold } from "./quote-hold.tsx";

export default defineFacet((_host, self) => {
	self.contribute(Components, [componentOf(AttachDrop, QuoteDropZone, { replaces: true })]);
	pageHold(self, QuoteSelectionHold);
});
