// The coding app's rail, replaced: "+ New", the registered header and body sections (Search, Pinned, any other plugin's)
// drawn as the built-in rail draws them, and the Places section drawn by `PlacesTree`: conversations, Archive, the
// Projects group and Global's things.

import { Button, Heading, Stack } from "@earendil-works/elanor-react";
import { AddIcon, useLinks, useMessages, useMessageText } from "@earendil-works/pi-roam/v1/web";
import type { RailModel } from "@earendil-works/pi-roam/v1/web/coding";
import type { ReactNode } from "react";
import { messages } from "./messages.ts";
import { PlacesTree } from "./places.tsx";
import styles from "./rail.module.css";

/** The coding plugin's own Places section: this plugin draws it instead (at its place in the sections' order). */
const PLACES_PART = "pi.coding.places";

/** The rail over `model`: the same sections as the built-in one, with this plugin's places. */
export function ProjectsRail({ model }: { readonly model: RailModel }) {
	const { t } = useMessages(messages);
	const text = useMessageText();
	const { root, sections } = model;
	const header: ReactNode[] = [];
	const body: ReactNode[] = [];
	let places = false;
	for (const { part, slot, title, component: Section } of sections) {
		if (slot === "header") {
			header.push(<Section key={part} model={model} root={root} />);
			continue;
		}
		if (part === PLACES_PART) {
			body.push(<PlacesTree key={part} model={model} />);
			places = true;
			continue;
		}
		body.push(
			<section className={styles.section} data-projects-section={part} key={part}>
				{title === undefined ? null : (
					<Heading className={styles.sectionTitle} level={3} size={6}>
						{text(title)}
					</Heading>
				)}
				<Section model={model} root={root} />
			</section>,
		);
	}
	if (!places) body.push(<PlacesTree key="roam-extras.projects-group.places" model={model} />);
	return (
		<nav aria-label={t("rail")} className={styles.rail} data-projects-rail={root}>
			<Stack align="stretch" className={`${styles.controls} ${styles.actions}`} data-projects-rail-actions="">
				<NewButton model={model} />
				{header}
			</Stack>
			<Stack align="stretch" data-projects-browse="" gap="small">
				{body}
			</Stack>
		</nav>
	);
}

/** "+ New": the start screen at the rail's root, while the reader may make something there. */
function NewButton({ model }: { readonly model: RailModel }) {
	const { t } = useMessages(messages);
	const links = useLinks();
	const answer = model.source.useFacts(model.root);
	const facts = answer.kind === "ready" ? answer.value : undefined;
	if (!model.offersAny(facts)) return null;
	return (
		<Button
			className={styles.newAction}
			data-projects-new=""
			hierarchy="tertiary"
			iconStart={<AddIcon />}
			onClick={() =>
				links.open({ kind: "workspace", workspace: model.root }, { kind: "piece", piece: ["~new", model.root] })
			}
		>
			<span className={styles.newLabel} data-projects-new-label="">
				{t("new")}
			</span>
		</Button>
	);
}
