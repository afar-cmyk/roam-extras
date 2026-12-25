// The transcript's `AttachDrop` token, replaced so the composer's ref (`to`) is kept for the selection's Quote
// button. Everything the drop zone does is the transcript's own: files and mentions dragged over a conversation, a
// scrim with "Drop files to attach" / "Drop to mention", and files or mentions handed to the composer on drop.

import type { JsonValue } from "@earendil-works/pi-roam/v1";
import type { MentionPart } from "@earendil-works/pi-roam/v1/mentions";
import { messages as transcriptMessages } from "@earendil-works/pi-roam/v1/transcript";
import { LinkIcon, UploadFileIcon, useMessages } from "@earendil-works/pi-roam/v1/web";
import { carriesMentions, droppedMentions, type MentionChip } from "@earendil-works/pi-roam/v1/web/mentions";
import type { AttachDropProps, ComposerHandle, ComposerSegment } from "@earendil-works/pi-roam/v1/web/transcript";
import { type DragEvent, useEffect, useRef, useState } from "react";
import styles from "./attachments.module.css";
import { registerComposerZone } from "./composer.ts";

/** What is dragged over the zone that it takes: files to attach, or mentions to insert. */
type Taken = "files" | "mentions";

export function QuoteDropZone({ to, children }: AttachDropProps) {
	const { t } = useMessages(transcriptMessages);
	const [over, setOver] = useState<Taken>();
	const zone = useRef<HTMLDivElement>(null);
	useEffect(() => {
		const element = zone.current;
		return element === null ? undefined : registerComposerZone(element, to);
	}, [to]);
	return (
		// biome-ignore lint/a11y/noStaticElementInteractions: a drop zone for the pointer; Attach and `@` are the keyboard's ways.
		<div
			className={styles.zone}
			data-attach-drop=""
			onDragLeave={(event) => {
				// Leaving the zone itself, not crossing its children.
				if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(undefined);
			}}
			onDragOver={(event) => {
				// The composer no longer attaching mid-drag (its attach part gone, or no composer): the scrim goes too.
				const taken = takes(event, to.current);
				setOver(taken);
				if (taken === undefined) return;
				event.preventDefault();
				event.dataTransfer.dropEffect = "copy";
			}}
			onDropCapture={(event) => {
				const composer = to.current;
				const mentions = composer === null ? undefined : droppedMentions(event.dataTransfer)?.mentions;
				if (mentions === undefined) return;
				// Taken before Elanor's field, whose own drop would insert the drag's text.
				event.preventDefault();
				event.stopPropagation();
				setOver(undefined);
				composer?.insert(chipsOf(mentions));
			}}
			onDrop={(event) => {
				setOver(undefined);
				if (event.defaultPrevented || takes(event, to.current) !== "files") return;
				event.preventDefault();
				to.current?.attach?.([...event.dataTransfer.files]);
			}}
			ref={zone}
		>
			{children}
			<div
				aria-hidden="true"
				className={styles.scrim}
				data-attach-drop-scrim={over ?? ""}
				data-shown={over === undefined ? undefined : ""}
			>
				<div className={styles.outline}>
					{over === "mentions" ? <LinkIcon /> : <UploadFileIcon />}
					<span>{t(over === "mentions" ? "dropMentions" : "dropFiles")}</span>
				</div>
			</div>
		</div>
	);
}

/**
 * What the zone takes of the drag `event` for composer `composer`: mentions first, then files the composer attaches.
 */
function takes(event: DragEvent, composer: ComposerHandle | null): Taken | undefined {
	if (composer === null) return undefined;
	if (carriesMentions(event.dataTransfer)) return "mentions";
	return event.dataTransfer.types.includes("Files") && composer.attach !== undefined ? "files" : undefined;
}

/** Dropped mentions as the composer's chips, in their order, a space between them. */
function chipsOf(mentions: readonly MentionPart[]): readonly ComposerSegment[] {
	return mentions.flatMap((mention, at) => {
		const chip = mentionChip(mention);
		return at === 0 ? [chip] : [" ", chip];
	});
}

/** A mention as a chip of the composer's (its editor key is new; its subject is JSON, as the drag carried it). */
function mentionChip(part: MentionPart): MentionChip {
	return { ...part, id: crypto.randomUUID(), subject: part.subject as JsonValue };
}
