// A project's row in the rail and the new project's sheet: the "+" at a project's end opens a conversation at it (the
// start screen at that project), and "+ New project" in the Projects group makes a `pi.coding.project` from a folder
// picked in the sessions plugin's folder picker (an existing folder or a new one it creates).

import { Button, IconButton, Modal, Tooltip } from "@earendil-works/elanor-react";
import { type Context, fromHome, MyMarks, mayMake, type Workspace, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { messages as codingMessages, Project } from "@earendil-works/pi-roam/v1/coding";
import { Files } from "@earendil-works/pi-roam/v1/files";
import type { Location, ModelChoice } from "@earendil-works/pi-roam/v1/harness";
import {
	type LocationChoiceOrNull,
	SessionDefaultsKind,
	messages as sessionsMessages,
} from "@earendil-works/pi-roam/v1/sessions";
import {
	AddIcon,
	ArchiveIcon,
	CheckRow,
	ChevronRightIcon,
	CloseIcon,
	ConfirmSheet,
	DeleteIcon,
	EditIcon,
	ErrorLine,
	FolderIcon,
	FolderOpenIcon,
	type Held,
	KeyboardArrowDownIcon,
	Menu,
	MoreHorizIcon,
	Popover,
	RowList,
	SettingsIcon,
	SheetFrame,
	SwitchRow,
	useAction,
	useHeld,
	useLinks,
	useMessages,
	useMessageText,
	usePopup,
	useSheet,
	useThing,
	useWatch,
	useWorkspace,
	ValueRow,
} from "@earendil-works/pi-roam/v1/web";
import type { RailModel, RailRow } from "@earendil-works/pi-roam/v1/web/coding";
import { useMachines } from "@earendil-works/pi-roam/v1/web/environments";
import { ModelPicker, useSessionModels } from "@earendil-works/pi-roam/v1/web/providers";
import { LocationPicker, useNearestDefaults } from "@earendil-works/pi-roam/v1/web/sessions";
import { type ReactNode, type RefObject, useEffect, useRef, useState } from "react";
import { messages } from "./messages.ts";
import { projectNameOf } from "./names.ts";
import { FolderColor } from "./plugin.ts";
import styles from "./rail.module.css";

/** A workspace row of the rail (a place or a session). */
export type WorkspaceRow = Extract<RailRow, { readonly kind: "workspace" }>;

/** What our own fold buttons mark themselves with (their data attributes). */
type FoldData = Readonly<Record<`data-${string}`, string>>;

/**
 * The official fold caret, as the built-in rows' folds have it: a compact icon button with its own hover container,
 * the caret turning from ▾ (open) to › (folded). The Projects group's header and its projects' names both use it.
 */
export function FoldButton({
	open,
	label,
	onToggle,
	data,
}: {
	readonly open: boolean;
	readonly label: string;
	readonly onToggle: () => void;
	readonly data?: FoldData;
}) {
	return (
		<IconButton
			aria-expanded={open}
			aria-label={label}
			className={styles.foldChevron}
			density="compact"
			hierarchy="tertiary"
			onClick={onToggle}
			type="button"
			{...data}
		>
			<KeyboardArrowDownIcon />
		</IconButton>
	);
}

/**
 * The colors a person may give a project's folder: Pi Roam's own colors. The first is its secondary icon color (the
 * default); the rest are the ten-color categorical palette of its data-visualization tokens, as `100`..`900` by hue.
 */
const FOLDER_COLORS = [
	{ value: "default", token: "--semantic-color-icon-secondary", label: "colorDefault" },
	{ value: "100", token: "--semantic-color-background-fill-data-viz-100", label: "colorBlue" },
	{ value: "200", token: "--semantic-color-background-fill-data-viz-200", label: "colorOrange" },
	{ value: "300", token: "--semantic-color-background-fill-data-viz-300", label: "colorRed" },
	{ value: "400", token: "--semantic-color-background-fill-data-viz-400", label: "colorTeal" },
	{ value: "500", token: "--semantic-color-background-fill-data-viz-500", label: "colorGreen" },
	{ value: "600", token: "--semantic-color-background-fill-data-viz-600", label: "colorYellow" },
	{ value: "700", token: "--semantic-color-background-fill-data-viz-700", label: "colorPink" },
	{ value: "800", token: "--semantic-color-background-fill-data-viz-800", label: "colorSalmon" },
	{ value: "900", token: "--semantic-color-background-fill-data-viz-900", label: "colorBrown" },
] as const;

type FolderColorValue = (typeof FOLDER_COLORS)[number]["value"];

/** The colors of the first palette (by their old names): still shown as the color they were closest to. */
const OLD_COLORS: Readonly<Record<string, FolderColorValue>> = {
	information: "100",
	positive: "500",
	warning: "600",
	negative: "300",
};

/** The folder color the person picked for `row`, or the default. */
function folderColorOf(row: WorkspaceRow): FolderColorValue {
	const value = row.presence.kind === "present" ? row.presence.marks[FolderColor.name] : undefined;
	if (typeof value !== "string") return "default";
	return FOLDER_COLORS.find((color) => color.value === value)?.value ?? OLD_COLORS[value] ?? "default";
}

/** The CSS color `color` names. */
function colorToken(color: FolderColorValue): string {
	return FOLDER_COLORS.find((each) => each.value === color)?.token ?? FOLDER_COLORS[0].token;
}

/** No member read: the marks hold is only for its `set` (the colors are already in the row's presence). */
const READ_MARKS = [] as const;

/**
 * The folder color swatches: Pi Roam's palette as a small grid (no names shown; each swatch is named for assistive
 * technology). A pick is the person's own mark on the project's row; the default stores nothing. `onPicked` runs after
 * a pick (closing the popover it was in).
 */
function FolderColorChoices({
	row,
	selected,
	onSelect,
	onPicked,
}: {
	readonly row: WorkspaceRow;
	/** A controlled choice (a draft in a form): a press hands it to `onSelect` and stores nothing yet. */
	readonly selected?: FolderColorValue;
	readonly onSelect?: (value: FolderColorValue) => void;
	readonly onPicked?: () => void;
}) {
	const { t } = useMessages(messages);
	const current = selected ?? folderColorOf(row);
	const marks = useHeld(MyMarks, {}, READ_MARKS);
	const held = marks.kind === "ready" ? marks.held : undefined;
	const action = useAction(held);
	const pick = (value: FolderColorValue) => {
		if (onSelect !== undefined) {
			onSelect(value);
			onPicked?.();
			return;
		}
		if (held !== undefined)
			void action.run((ctx) =>
				held.plain.set({ workspace: row.workspace, row: row.workspace, mark: FolderColor.name, value }, ctx),
			);
		onPicked?.();
	};
	return (
		<div className={styles.colorGrid}>
			{FOLDER_COLORS.map((color) => (
				<button
					aria-label={t(color.label)}
					aria-pressed={current === color.value}
					className={styles.colorButton}
					data-projects-color={color.value}
					key={color.value}
					onClick={() => pick(color.value)}
					style={{ color: `var(${color.token})` }}
					type="button"
				>
					<span className={styles.colorSwatch} />
				</button>
			))}
		</div>
	);
}

/**
 * A project's folder icon: the folder (open or folded) in the color the person picked, and a press opens a grid of
 * colors to pick from. A pick is the person's own mark on the project's row; the default stores nothing.
 */
function ProjectFolder({ row, icon }: { readonly row: WorkspaceRow; readonly icon: ReactNode }) {
	const { t } = useMessages(messages);
	const popup = usePopup();
	const current = folderColorOf(row);
	return (
		<Popover.Root popup={popup}>
			<Tooltip.Root>
				<Popover.Trigger
					render={
						<Tooltip.Trigger
							render={
								<IconButton
									aria-label={t("folderColorOf", row.name)}
									className={styles.projectFolder}
									data-projects-folder-color={row.workspace}
									density="compact"
									hierarchy="tertiary"
								/>
							}
						>
							<span
								className={styles.projectIcon}
								style={current === "default" ? undefined : { color: `var(${colorToken(current)})` }}
							>
								{icon}
							</span>
						</Tooltip.Trigger>
					}
				/>
				<Tooltip.Portal>
					<Tooltip.Positioner side="top">
						<Tooltip.Popup>{t("changeFolderColor")}</Tooltip.Popup>
					</Tooltip.Positioner>
				</Tooltip.Portal>
			</Tooltip.Root>
			<Popover.Portal>
				<Popover.Positioner align="start" sideOffset={4}>
					<Popover.Popup
						aria-label={t("folderColorOf", row.name)}
						className={styles.colorPopup}
						data-projects-folder-colors=""
					>
						<FolderColorChoices onPicked={() => popup.onOpenChange(false)} row={row} />
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	);
}

/**
 * A project's row in the rail: its folder icon, its name (a fold button: a press shows or hides what is in it, as the
 * Projects group's own name does), its "+" (a new conversation at the project) and the fold caret at its end, after
 * the "+", as the group's header has it.
 */
export function ProjectRow({ row, model }: { readonly row: WorkspaceRow; readonly model: RailModel }) {
	const { t } = useMessages(messages);
	const [confirming, setConfirming] = useState(false);
	const [settingsOpen, setSettingsOpen] = useState(false);
	const opening = model.state.useOpening(row.workspace);
	const look = model.look(row);
	const open = row.presence.kind === "inert" || opening !== "folded";
	// The folder shows open while the project's level is open, folded while it is folded (as the built-in rows do).
	let icon: ReactNode;
	if (look.icon.kind === "row") {
		const RowIcon = look.icon.component;
		icon = <RowIcon row={row} />;
	} else if (open && look.icon.component === FolderIcon) {
		icon = <FolderOpenIcon />;
	} else {
		const KindIcon = look.icon.component;
		icon = <KindIcon />;
	}
	const toggle = () => model.toggle(row.workspace, !open);
	// Archiving the project is the Move tick of the place above it (the same call the native rail menu makes).
	const parent = row.path.at(-2);
	const place = useWorkspace(parent, PLACE_INFO);
	const placeHeld = place.kind === "ready" ? place.held : undefined;
	const placeAction = useAction(placeHeld);
	const archiveMove = placeHeld?.can.move;
	const archive = () => {
		if (archiveMove === undefined) return;
		void placeAction.run((ctx) => archiveMove.archiveWorkspace({ workspace: row.workspace, archived: true }, ctx));
	};
	const closeSettings = () => setSettingsOpen(false);
	const openSettings = () => setSettingsOpen(true);
	return (
		<>
			<div className={styles.projectRow} data-projects-project={row.workspace}>
				<ProjectFolder icon={icon} row={row} />
				<button
					aria-expanded={open}
					className={styles.projectName}
					data-projects-row={row.workspace}
					onClick={toggle}
					type="button"
				>
					<span className={styles.name}>{row.name}</span>
				</button>
				<span className={styles.projectActions}>
					<ProjectActionsMenu
						canArchive={archiveMove !== undefined}
						onArchive={archive}
						onDelete={() => setConfirming(true)}
						onSettings={openSettings}
						row={row}
					/>
					{row.workspaceKind === Project.name ? <NewConversationButton row={row} /> : null}
					<FoldButton
						data={{ "data-projects-fold": row.workspace }}
						label={open ? t("collapse", row.name) : t("expand", row.name)}
						onToggle={toggle}
						open={open}
					/>
				</span>
			</div>
			{settingsOpen ? (
				<ProjectSettingsSheet
					onClose={closeSettings}
					onDelete={() => {
						closeSettings();
						setConfirming(true);
					}}
					row={row}
				/>
			) : null}
			{confirming ? <DeleteProjectConfirm model={model} onClose={() => setConfirming(false)} row={row} /> : null}
			{placeAction.error === undefined ? null : <ErrorLine text={placeAction.error} />}
		</>
	);
}

/** What the place above a project is read for: what the reader may do there (its Move, removing a workspace). */
const PLACE_INFO = ["info"] as const;

/** What a project is read for, to delete it: what it holds (its children) and whether the reader may move them. */
const PROJECT_CHILDREN = ["info", "children"] as const;

/** The Move tick of a place: moving a workspace below it, or removing one. */
type PlaceMove = NonNullable<Held<typeof Workspace, readonly ["info"]>["can"]["move"]>;

/**
 * A project's "&hellip;" button: the menu that manages it, with two items (Settings and Delete). Shown while the row is
 * interacted with, as the "+" is.
 */
function ProjectActionsMenu({
	row,
	onSettings,
	onArchive,
	onDelete,
	canArchive,
}: {
	readonly row: WorkspaceRow;
	readonly onSettings: () => void;
	readonly onArchive: () => void;
	readonly onDelete: () => void;
	readonly canArchive: boolean;
}) {
	const { t } = useMessages(messages);
	return (
		<Menu.Root>
			<Tooltip.Root>
				<Menu.Trigger
					render={
						<Tooltip.Trigger
							render={
								<IconButton
									aria-label={t("projectMenu", row.name)}
									className={`${styles.plus} ${styles.reveal}`}
									data-projects-menu={row.workspace}
									density="compact"
									hierarchy="tertiary"
									type="button"
								/>
							}
						>
							<MoreHorizIcon />
						</Tooltip.Trigger>
					}
				/>
				<Tooltip.Portal>
					<Tooltip.Positioner side="top">
						<Tooltip.Popup>{t("projectActionsTip")}</Tooltip.Popup>
					</Tooltip.Positioner>
				</Tooltip.Portal>
			</Tooltip.Root>
			<Menu.Portal>
				<Menu.Positioner align="end" sideOffset={4}>
					<Menu.Popup data-projects-menu-popup="">
						<ProjectMenuItems
							canArchive={canArchive}
							onArchive={onArchive}
							onDelete={onDelete}
							onSettings={onSettings}
						/>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	);
}

/** The items of a project's menu: Settings (its sheet), Archive (at once) and Delete (in the danger colour). */
function ProjectMenuItems({
	onSettings,
	onArchive,
	onDelete,
	canArchive,
}: {
	readonly onSettings: () => void;
	readonly onArchive: () => void;
	readonly onDelete: () => void;
	readonly canArchive: boolean;
}) {
	const { t } = useMessages(messages);
	return (
		<>
			<Menu.Item closeOnClick data-projects-menu-settings="" icon={<SettingsIcon />} onClick={onSettings}>
				{t("projectSettings")}
			</Menu.Item>
			<Menu.Item
				closeOnClick
				data-projects-menu-archive=""
				disabled={!canArchive}
				icon={<ArchiveIcon />}
				onClick={onArchive}
			>
				{t("archiveProject")}
			</Menu.Item>
			<Menu.Item
				className={styles.menuDanger}
				closeOnClick
				data-projects-menu-delete=""
				icon={<DeleteIcon />}
				onClick={onDelete}
			>
				{t("projectDelete")}
			</Menu.Item>
		</>
	);
}

/** Holds the place above the project for its Move tick (removing it) while its confirm sheet is open. */
function DeleteProjectConfirm({
	row,
	model,
	onClose,
}: {
	readonly row: WorkspaceRow;
	readonly model: RailModel;
	readonly onClose: () => void;
}) {
	const parent = row.path.at(-2) ?? model.root;
	const place = useWorkspace(parent, PLACE_INFO);
	const remove = place.kind === "ready" ? place.held.can.move : undefined;
	if (remove === undefined) return null;
	return <DeleteProjectSheet onClose={onClose} parent={parent} remove={remove} row={row} />;
}

/** The confirm of a project's removal: keep its conversations (moving them to the place above) or delete everything. */
function DeleteProjectSheet({
	row,
	parent,
	remove,
	onClose,
}: {
	readonly row: WorkspaceRow;
	readonly parent: WorkspaceId;
	readonly remove: PlaceMove;
	readonly onClose: () => void;
}) {
	const { t } = useMessages(messages);
	const text = useMessageText();
	const project = useWorkspace(row.workspace, PROJECT_CHILDREN);
	const [also, setAlso] = useState(false);
	if (project.kind !== "ready") return null;
	const children = project.held.data.children.rows;
	const move = project.held.can.move;
	const confirm = async (ctx: Context) => {
		if (also) {
			await remove.removeWorkspace({ workspace: row.workspace }, ctx);
			return;
		}
		if (move === undefined) throw new Error(t("cannotMoveConversations"));
		// Native moves: every workspace below the project goes right below its parent (Global), one commit each.
		for (const child of children) await move.moveWorkspace({ workspace: child.workspace, to: parent }, ctx);
		await remove.removeWorkspace({ workspace: row.workspace }, ctx);
	};
	return (
		<ConfirmSheet
			act={text(codingMessages.message("removeHere"))}
			data={{ "data-projects-confirm-delete": row.workspace }}
			onClose={onClose}
			onConfirm={confirm}
			text={
				children.length === 0 || also
					? text(codingMessages.message("removeWorkspace"))
					: t("deleteKeepConversations")
			}
			title={text(codingMessages.message("removeTitle", row.name))}
		>
			{children.length > 0 ? (
				<RowList>
					<CheckRow
						checked={also}
						description={also ? undefined : t("deleteKeepConversationsHint")}
						label={t("deleteAlsoConversations", children.length)}
						onChange={setAlso}
					/>
				</RowList>
			) : null}
		</ConfirmSheet>
	);
}

/** What a project is read for, to rename it: its name and the ticks on it. */
const PROJECT_INFO = ["info"] as const;

/** What a project's Session defaults thing is read for: its values. */
const DEFAULTS_READ = ["defaults"] as const;

/** Whether two JSON values (a model or a location choice) are the same, field by field. */
function sameValue(a: unknown, b: unknown): boolean {
	return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * A project's settings sheet: its name (the title, edited with the pencil beside it) and its folder color, and the
 * Session defaults its sessions start with (model, thinking, folder, shared), all of them drafts saved together with
 * Save (Cancel, Escape or the backdrop discards them); then Archive and Delete, which act at once.
 */
function ProjectSettingsSheet({
	row,
	onClose,
	onDelete,
}: {
	readonly row: WorkspaceRow;
	readonly onClose: () => void;
	readonly onDelete: () => void;
}) {
	const { t } = useMessages(messages);
	const text = useMessageText();
	const held = useWorkspace(row.workspace, PROJECT_INFO);
	const action = useAction(held.kind === "ready" ? held.held : undefined);
	const rename = held.kind === "ready" ? held.held.can.rename : undefined;
	const marks = useHeld(MyMarks, {}, READ_MARKS);
	const marksHeld = marks.kind === "ready" ? marks.held : undefined;
	const marksAction = useAction(marksHeld);
	const [name, setName] = useState(row.name);
	const [draft, setDraft] = useState<FolderColorValue | undefined>(undefined);
	// The name is edited in place: the pencil starts it (the whole name selected), Enter or leaving the field ends it.
	const [editing, setEditing] = useState(false);
	const input = useRef<HTMLInputElement>(null);
	useEffect(() => {
		if (!editing) return;
		input.current?.focus();
		input.current?.select();
	}, [editing]);
	const startEditing = () => {
		if (editing) {
			input.current?.focus();
			input.current?.select();
			return;
		}
		setEditing(true);
	};
	const finishEditing = () => {
		const wanted = name.trim();
		setName(wanted === "" ? row.name : wanted);
		setEditing(false);
	};
	const nearest = useNearestDefaults(row.workspace);
	const thing = nearest.kind === "ready" ? nearest.thing : undefined;
	const home = (nearest.kind === "ready" ? nearest.home : undefined) ?? row.workspace;
	// The project's own Session defaults: read for the form's values, and the Edit tick that saves them on Save.
	const defaultsHold = useThing(SessionDefaultsKind, home, thing, DEFAULTS_READ);
	const saved = defaultsHold.kind === "ready" ? defaultsHold.held.data.defaults : undefined;
	const edit = defaultsHold.kind === "ready" ? defaultsHold.held.can.edit : undefined;
	const editAction = useAction(defaultsHold.kind === "ready" ? defaultsHold.held : undefined);
	const modelsHold = useSessionModels(home, "new");
	const models = modelsHold.kind === "ready" ? modelsHold.rows : undefined;
	const [modelDraft, setModelDraft] = useState<ModelChoice | null | undefined>(undefined);
	const [locationDraft, setLocationDraft] = useState<LocationChoiceOrNull | undefined>(undefined);
	const [sharedDraft, setSharedDraft] = useState<boolean | undefined>(undefined);
	const shownModel = modelDraft === undefined ? (saved?.model ?? null) : modelDraft;
	const shownLocation = locationDraft === undefined ? (saved?.location ?? null) : locationDraft;
	const shownShared = sharedDraft === undefined ? (saved?.shared ?? true) : sharedDraft;
	const modelChanged = modelDraft !== undefined && saved !== undefined && !sameValue(modelDraft, saved.model);
	const locationChanged =
		locationDraft !== undefined && saved !== undefined && !sameValue(locationDraft, saved.location);
	const sharedChanged = sharedDraft !== undefined && saved !== undefined && sharedDraft !== saved.shared;
	const defaultsChanged = saved !== undefined && (modelChanged || locationChanged || sharedChanged);
	const current = draft ?? folderColorOf(row);
	const wanted = name.trim();
	const renamed = wanted !== row.name && rename !== undefined;
	const recolored = draft !== undefined && draft !== folderColorOf(row);
	const dirty = renamed || recolored || defaultsChanged;
	const save = async () => {
		if (!dirty || wanted === "") return;
		if (renamed && rename !== undefined) {
			const result = await action.run((ctx) => rename.setName({ name: wanted }, ctx));
			if (result.kind !== "done") return;
		}
		if (recolored && draft !== undefined && marksHeld !== undefined) {
			const result = await marksAction.run((ctx) =>
				marksHeld.plain.set(
					{ workspace: row.workspace, row: row.workspace, mark: FolderColor.name, value: draft },
					ctx,
				),
			);
			if (result.kind !== "done") return;
		}
		if (defaultsChanged && edit !== undefined) {
			const fields: {
				model?: ModelChoice | null;
				location?: LocationChoiceOrNull;
				shared?: boolean;
			} = {
				...(modelChanged ? { model: modelDraft ?? null } : {}),
				...(locationChanged ? { location: locationDraft ?? null } : {}),
				...(sharedChanged ? { shared: sharedDraft === true } : {}),
			};
			const result = await editAction.run((ctx) => edit.setFields(fields, ctx));
			if (result.kind !== "done") return;
		}
		onClose();
	};
	const modelsError =
		modelsHold.kind === "failed" ? modelsHold.error : modelsHold.kind === "unavailable" ? modelsHold.why : undefined;
	const defaultsError =
		defaultsHold.kind === "failed"
			? defaultsHold.error
			: defaultsHold.kind === "unavailable"
				? defaultsHold.why
				: nearest.kind === "failed"
					? nearest.error
					: undefined;
	return (
		<Modal.Root
			open
			onOpenChange={(open) => {
				if (!open) onClose();
			}}
		>
			<Modal.Portal>
				<Modal.Backdrop variant="blur" />
				<Modal.Viewport>
					<Modal.Popup className={styles.settingsModal} data-projects-settings={row.workspace}>
						<Modal.Title className={styles.srOnly}>{name === "" ? row.name : name}</Modal.Title>
						<div className={styles.settingsHead}>
							<div className={styles.projectTitle}>
								{editing ? (
									<input
										aria-label={t("projectName")}
										className={styles.projectTitleField}
										data-projects-settings-name=""
										onBlur={finishEditing}
										onChange={(event) => setName(event.currentTarget.value)}
										onKeyDown={(event) => {
											if (event.key === "Enter") {
												event.preventDefault();
												finishEditing();
											} else if (event.key === "Escape") {
												// Escape leaves the edit, not the modal.
												event.preventDefault();
												event.stopPropagation();
												setName(row.name);
												setEditing(false);
											}
										}}
										ref={input}
										type="text"
										value={name}
									/>
								) : (
									<span className={styles.projectTitleText} data-projects-settings-title="">
										{name === "" ? row.name : name}
									</span>
								)}
								<IconButton
									aria-label={t("editName")}
									className={styles.projectTitlePencil}
									data-projects-settings-edit=""
									density="compact"
									hierarchy="tertiary"
									onClick={startEditing}
									type="button"
								>
									<EditIcon />
								</IconButton>
							</div>
							<IconButton
								aria-label={t("close")}
								data-projects-settings-close=""
								density="default"
								hierarchy="tertiary"
								onClick={onClose}
								type="button"
							>
								<CloseIcon />
							</IconButton>
						</div>
						<div className={styles.settingsBody}>
							<RowList>
								<ValueRow
									control={<FolderColorChoices onSelect={setDraft} row={row} selected={current} />}
									label={t("folderColor")}
								/>
							</RowList>
							<ErrorLine text={action.error ?? marksAction.error} />
							{saved === undefined ? null : (
								<div className={styles.defaultsBlock} data-projects-settings-defaults="">
									<div className={styles.defaultsNote} role="note">
										<p className={styles.defaultsNoteText}>{t("defaultsNoteInherit")}</p>
										<p className={styles.defaultsNoteText}>{t("defaultsNoteKeep")}</p>
									</div>
									<RowList data={{ "data-projects-defaults": "" }}>
										<ModelPicker
											models={models}
											onChange={edit === undefined ? undefined : (choice) => setModelDraft(choice)}
											onNone={edit === undefined ? undefined : () => setModelDraft(null)}
											value={shownModel}
											variant="rows"
										/>
										<ValueRow
											control={
												<LocationPicker
													look="row"
													onChange={edit === undefined ? undefined : (choice) => setLocationDraft(choice)}
													takes="choice"
													value={shownLocation}
													workspace={home}
												/>
											}
											label={text(sessionsMessages.message("folderRow"))}
										/>
										<SwitchRow
											checked={shownShared}
											label={text(sessionsMessages.message("shared"))}
											onChange={edit === undefined ? undefined : (on) => setSharedDraft(on)}
										/>
									</RowList>
									<ErrorLine text={modelsError ?? defaultsError} />
								</div>
							)}
							<ErrorLine text={editAction.error} />
							{/* The foot of the sheet: Delete at the start (it asks first, then deletes), Cancel and Save at
							    the end (they save every draft above: name, folder color and Session defaults). */}
							<div className={styles.settingsFooter}>
								<div className={styles.sheetActions}>
									<Button
										data-projects-settings-delete=""
										hierarchy="tertiary"
										iconStart={<DeleteIcon />}
										onClick={onDelete}
										semantic="negative"
									>
										{t("projectDelete")}
									</Button>
								</div>
								<div className={styles.sheetActions}>
									<Button data-projects-settings-cancel="" hierarchy="secondary" onClick={onClose}>
										{t("cancel")}
									</Button>
									<Button
										data-projects-settings-save=""
										disabled={!dirty || wanted === ""}
										hierarchy="primary"
										onClick={() => void save()}
									>
										{t("save")}
									</Button>
								</div>
							</div>
						</div>
					</Modal.Popup>
				</Modal.Viewport>
			</Modal.Portal>
		</Modal.Root>
	);
}

/** A project's "+": the start screen at that project, whose Where is the project (its folder the session's own). */
function NewConversationButton({ row }: { readonly row: WorkspaceRow }) {
	const { t } = useMessages(messages);
	const links = useLinks();
	const label = t("newIn", row.name);
	return (
		<IconButton
			aria-label={label}
			className={`${styles.plus} ${styles.reveal}`}
			data-projects-new-conversation={row.workspace}
			density="compact"
			hierarchy="tertiary"
			onClick={() =>
				links.open(
					{ kind: "workspace", workspace: row.workspace },
					{ kind: "piece", piece: ["~new", row.workspace] },
				)
			}
		>
			<AddIcon />
		</IconButton>
	);
}

/** The Projects group's new-project button: the icon with its tooltip, opening the sheet that picks a folder. */
export function NewProjectButton({ model }: { readonly model: RailModel }) {
	const { t } = useMessages(messages);
	const sheet = useSheet();
	const [open, setOpen] = useState(false);
	const key = "new-project";
	const close = () => {
		setOpen(false);
		sheet.close();
	};
	const show = () => {
		setOpen(true);
		sheet.open(key);
	};
	return (
		<>
			<Tooltip.Root>
				<Tooltip.Trigger
					render={
						<IconButton
							aria-label={t("newProject")}
							className={`${styles.plus} ${styles.reveal}`}
							data-projects-new-project=""
							density="compact"
							hierarchy="tertiary"
							onClick={show}
							type="button"
						/>
					}
				>
					<AddIcon />
				</Tooltip.Trigger>
				<Tooltip.Portal>
					<Tooltip.Positioner>
						<Tooltip.Popup>{t("newProject")}</Tooltip.Popup>
					</Tooltip.Positioner>
				</Tooltip.Portal>
			</Tooltip.Root>
			{open && sheet.isOpen(key) ? <NewProjectSheet root={model.root} onClose={close} /> : null}
		</>
	);
}

/** No member read: the hold is only for the place's rights (Make) and its name. */
const NO_READ = [] as const;

/** What the folder row reads of its machine: its home, to show the folder as `~/…` and to start the picker at it. */
const READ_HOME = ["home"] as const;

/**
 * The folder row's control: the origin as a pill of its own (quieter than the path) and the path after it, then a ›
 * saying another folder can be picked. Each press opens the built-in folder picker (the sessions plugin's location
 * page) from a place of its own: the origin pill from the machine's home (the origin), the path from the folder itself
 * (the end of the path). Two hidden pickers hold those two starting points, and a press presses the matching trigger.
 */
function FolderControl({
	root,
	location,
	onChange,
}: {
	readonly root: WorkspaceId;
	readonly location: Location | null;
	readonly onChange: (location: Location) => void;
}) {
	const { t } = useMessages(messages);
	const origin = useRef<HTMLSpanElement>(null);
	const end = useRef<HTMLSpanElement>(null);
	// The machine's home: the origin's folder for the origin's picker, and `~` for the path shown.
	const files = useHeld(
		Files,
		location === null ? undefined : { workspace: root, machine: location.machine },
		READ_HOME,
	);
	const read = files.kind === "ready" ? files.held.data.home : undefined;
	const home = read?.kind === "found" ? read.home : undefined;
	const press = (proxy: RefObject<HTMLSpanElement | null>) => {
		proxy.current?.querySelector<HTMLElement>("[data-sessions-location]")?.click();
	};
	return (
		<span className={styles.folderControl}>
			{location === null ? (
				<button
					className={styles.folderChoose}
					data-projects-folder-choose=""
					onClick={() => press(end)}
					type="button"
				>
					<span className={styles.folderPlaceholder}>{t("folderEmpty")}</span>
					<ChevronRightIcon className={styles.folderChevron} />
				</button>
			) : (
				<>
					<SourcePill location={location} open={() => press(origin)} root={root} />
					<FolderPathButton home={home} location={location} open={() => press(end)} />
					<ChevronRightIcon className={styles.folderChevron} />
				</>
			)}
			{location === null ? (
				<span ref={end} aria-hidden="true" className={styles.pickerProxy}>
					<LocationPicker
						empty={codingMessages.message("chooseAFolder")}
						look="pill"
						onChange={onChange}
						value={null}
						workspace={root}
					/>
				</span>
			) : (
				<>
					{/* From the origin: the machine's home as the location's own folder (its folders and recent ones). */}
					<span ref={origin} aria-hidden="true" className={styles.pickerProxy}>
						<LocationPicker
							empty={codingMessages.message("chooseAFolder")}
							look="pill"
							onChange={onChange}
							value={{ machine: location.machine, folder: home ?? location.folder }}
							workspace={root}
						/>
					</span>
					{/* From the end of the path: the folder itself (its subfolders and recent ones). */}
					<span ref={end} aria-hidden="true" className={styles.pickerProxy}>
						<LocationPicker
							empty={codingMessages.message("chooseAFolder")}
							look="pill"
							onChange={onChange}
							value={location}
							workspace={root}
						/>
					</span>
				</>
			)}
		</span>
	);
}

/** The origin pill of the folder row: its machine's name, its press opening the picker from the origin (its home). */
function SourcePill({
	root,
	location,
	open,
}: {
	readonly root: WorkspaceId;
	readonly location: Location;
	readonly open: () => void;
}) {
	const { t } = useMessages(messages);
	const machines = useMachines(root);
	const name =
		(machines.kind === "ready" ? machines.rows.find((row) => row.machine === location.machine)?.name : undefined) ??
		location.machine;
	return (
		<button
			aria-label={`${name}, ${t("changeSource")}`}
			className={styles.sourcePill}
			data-projects-folder-source=""
			onClick={open}
			type="button"
		>
			{name}
		</button>
	);
}

/** The folder row's path (below the machine's home as `~/…` once known): its press opens the picker at the folder. */
function FolderPathButton({
	home,
	location,
	open,
}: {
	readonly home: string | undefined;
	readonly location: Location;
	readonly open: () => void;
}) {
	const shown = (home === undefined ? undefined : fromHome(location.folder, home)) ?? location.folder;
	return (
		<button
			aria-description={location.folder}
			className={styles.folderPathButton}
			data-projects-folder-path=""
			onClick={open}
			title={location.folder}
			type="button"
		>
			{shown}
		</button>
	);
}

/** The new project's sheet: its folder (an existing one or one the picker makes), its name from the folder. */
function NewProjectSheet({ root, onClose }: { readonly root: WorkspaceId; readonly onClose: () => void }) {
	const { t } = useMessages(messages);
	const held = useWorkspace(root, NO_READ);
	const makes = useWatch(held.kind === "ready" ? held.held.can.present?.makes : undefined);
	const make = held.kind === "ready" ? held.held.can.make : undefined;
	const allowed = make !== undefined && makes !== undefined && mayMake(makes, Project);
	const action = useAction(held.kind === "ready" ? held.held : undefined);
	const [location, setLocation] = useState<Location | null>(null);
	// Untouched, the name follows the folder picked; typed, it stays as typed.
	const [typed, setTyped] = useState<string | undefined>(undefined);
	const name = typed ?? (location === null ? "" : projectNameOf(location.folder));
	const ready = allowed && location !== null && name.trim() !== "";
	const submit = () => {
		if (!ready || location === null || make === undefined) return;
		const chosen = name.trim();
		const picked = location;
		void action.run(async (ctx) => {
			const { workspace } = await make.makeWorkspace(
				{
					kind: Project.name,
					name: chosen,
					input: { folder: picked.folder, machine: picked.machine },
				},
				ctx,
			);
			onClose();
			return workspace;
		});
	};
	return (
		<SheetFrame onClose={onClose} title={t("newProjectTitle")}>
			<div className={styles.sheet} data-projects-new-project-sheet={root}>
				<RowList>
					<ValueRow
						control={<FolderControl location={location} onChange={setLocation} root={root} />}
						data={{ "data-projects-folder": "" }}
						label={t("folder")}
					/>
					<ValueRow
						control={
							<input
								aria-label={t("name")}
								className={styles.nameField}
								data-projects-name=""
								onChange={(event) => setTyped(event.currentTarget.value)}
								onKeyDown={(event) => {
									if (event.key === "Enter") submit();
								}}
								type="text"
								value={name}
							/>
						}
						data={{ "data-projects-name-row": "" }}
						label={t("name")}
					/>
				</RowList>
				<ErrorLine text={action.error} />
				<div className={styles.sheetActions}>
					<Button data-projects-create="" disabled={!ready || action.pending} hierarchy="primary" onClick={submit}>
						{t("create")}
					</Button>
				</div>
			</div>
		</SheetFrame>
	);
}
