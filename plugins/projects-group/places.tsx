// The rail's tree, drawn by this plugin: at the root the conversations, Archive, the Projects group ("+ New project"
// and the projects, each a workspace whose conversations show below it) and Global's things; below a place its own
// level as the built-in rail draws it. Rows open through the built-in RailRowView (their menus, pin, rename and drag
// stay), but a project's row is this plugin's own (ProjectRow) so its "+" sits at the row's end.

import { Button, SideNavigation, Text } from "@earendil-works/elanor-react";
import { type ArchivedRow, type Context, thingsMessages, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { CodingApp, Project } from "@earendil-works/pi-roam/v1/coding";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import {
	ArchiveIcon,
	ErrorLine,
	FolderIcon,
	type GroupedRows,
	KeyboardArrowDownIcon,
	useAction,
	useArchived,
	useLinks,
	useMessages,
	useWorkspace,
	VisibilityOffIcon,
} from "@earendil-works/pi-roam/v1/web";
import {
	type HeldLevel,
	type LevelAnswer,
	type LevelThings,
	type RailModel,
	type RailRow,
	RailRowView,
} from "@earendil-works/pi-roam/v1/web/coding";
import {
	type ComponentType,
	type CSSProperties,
	createContext,
	memo,
	type ReactNode,
	useContext,
	useEffect,
	useId,
	useState,
} from "react";
import { messages } from "./messages.ts";
import { FoldButton, NewProjectButton, ProjectRow } from "./projects.tsx";
import styles from "./rail.module.css";

/** A thing's row. */
type ThingRow = Extract<RailRow, { readonly kind: "thing" }>;
/** A group of a place's things: its kind (key, title, icon) and its rows. */
type ThingGroup = GroupedRows<ThingRow>;

/** The coding plugin's pin mark: a pinned session is drawn by Pinned, not in the tree. */
const PINNED = "pi.coding.pinned";

/** Whether the reader's own pin shows this session in Pinned. */
function isPinned(row: RailRow): boolean {
	return row.kind === "workspace" && row.presence.kind === "present" && row.presence.marks[PINNED] === true;
}

/** The event a fold's write sends, so every fold of the same key on the page follows it. */
const FOLD_EVENT = "roam-extras.projects-group:fold";

/** Writes fold `key` as `open` on this device and tells every fold of that key on the page. */
function writeFold(key: string, open: boolean): void {
	try {
		window.localStorage.setItem(`roam-extras.projects-group.fold:${key}`, open ? "1" : "0");
	} catch {
		// A page that may not write keeps the fold in memory.
	}
	window.dispatchEvent(new CustomEvent(FOLD_EVENT, { detail: { key, open } }));
}

/** A fold's state kept on this device, by key (the Archive, the Projects group, a group of things). */
function useStoredFold(key: string, initial = false): readonly [boolean, (open: boolean) => void] {
	const storageKey = `roam-extras.projects-group.fold:${key}`;
	const [open, setOpen] = useState<boolean>(() => {
		try {
			const kept = window.localStorage.getItem(storageKey);
			return kept === null ? initial : kept === "1";
		} catch {
			return initial;
		}
	});
	useEffect(() => {
		const changed = (event: Event) => {
			const detail = (event as CustomEvent<{ readonly key: string; readonly open: boolean }>).detail;
			if (detail?.key === key) setOpen(detail.open);
		};
		window.addEventListener(FOLD_EVENT, changed);
		return () => window.removeEventListener(FOLD_EVENT, changed);
	}, [key]);
	const set = (next: boolean) => {
		setOpen(next);
		writeFold(key, next);
	};
	return [open, set];
}

/** The rail's places: the root's level. */
export function PlacesTree({ model }: { readonly model: RailModel }) {
	return (
		<nav data-projects-places={model.root}>
			<RootLevel model={model} />
		</nav>
	);
}

/** The root's level as its source answers it. */
function RootLevel({ model }: { readonly model: RailModel }) {
	const { t } = useMessages(messages);
	const answer = model.source.useLevel(model.root, model.rootPath);
	if (answer.kind === "unavailable") return <Text className={styles.quiet}>{answer.why ?? t("notAvailable")}</Text>;
	if (answer.kind === "failed") return <ErrorLine text={answer.error} />;
	if (answer.kind !== "ready") return null;
	return <RootLevelView level={answer.value} model={model} />;
}

/**
 * The root's rows in this plugin's order: its content and conversations, Archive, the Projects group, and Global's
 * things.
 */
const RootLevelView = memo(function RootLevelView({
	level,
	model,
}: {
	readonly level: HeldLevel;
	readonly model: RailModel;
}) {
	const thingsShown = level.present && model.thingsShown !== "none";
	const rows = model.level(level);
	const sessions = rows.sessions.filter((row) => !isPinned(row));
	return (
		<SideNavigation.Root className={styles.level} data-projects-level={level.path.at(-1)}>
			<SideNavigation.List>
				{thingsShown ? <ContentItems held={level} model={model} /> : null}
				{sessions.map((row) => (
					<WorkspaceItem key={row.workspace} model={model} row={row} />
				))}
			</SideNavigation.List>
			<ArchiveFold model={model} root={model.root} />
			<ProjectsGroup model={model} places={rows.places} />
			{thingsShown ? <ThingsFoot held={level} labelled model={model} /> : null}
		</SideNavigation.Root>
	);
});

/**
 * The Projects group: its header (the name a fold button, the caret at its end and the new-project icon before it,
 * with its tooltip), then its projects, or the note that there are none. Folded, only the header shows.
 */
function ProjectsGroup({ model, places }: { readonly model: RailModel; readonly places: readonly RailRow[] }) {
	const { t } = useMessages(messages);
	const answer = model.source.useFacts(model.root);
	const facts = answer.kind === "ready" ? answer.value : undefined;
	const canMake = facts?.makes.includes(Project.name) ?? false;
	const [open, setOpen] = useStoredFold(`projects:${model.root}`, true);
	return (
		<div className={styles.projectsGroup} data-projects-group={model.root}>
			<div className={styles.projectsHeader}>
				<button
					aria-expanded={open}
					className={styles.projectsToggle}
					data-projects-group-toggle=""
					onClick={() => setOpen(!open)}
					type="button"
				>
					<span className={styles.projectsLabel}>{t("projects")}</span>
				</button>
				<span className={styles.projectsActions}>
					{canMake ? <NewProjectButton model={model} /> : null}
					<FoldButton
						data={{ "data-projects-group-caret": "" }}
						label={open ? t("collapse", t("projects")) : t("expand", t("projects"))}
						onToggle={() => setOpen(!open)}
						open={open}
					/>
				</span>
			</div>
			{open ? (
				places.length === 0 ? (
					<Text className={styles.projectsEmpty} data-projects-group-empty="">
						{t("noProjects")}
					</Text>
				) : (
					<SideNavigation.Root className={styles.projectsChildren} data-projects-group-list={model.root}>
						<SideNavigation.List>
							{places.map((row) =>
								row.kind === "workspace" ? <WorkspaceItem key={row.workspace} model={model} row={row} /> : null,
							)}
						</SideNavigation.List>
					</SideNavigation.Root>
				)
			) : null}
		</div>
	);
}

/** A workspace's item: its row (a project's own, else the built-in one) and what opens below it. */
const WorkspaceItem = memo(function WorkspaceItem({
	row,
	model,
}: {
	readonly row: RailRow;
	readonly model: RailModel;
}) {
	if (row.kind !== "workspace") return null;
	const session = row.workspaceKind === SessionWorkspace.name;
	const project = !session && row.workspaceKind === "pi.coding.project";
	return (
		<SideNavigation.Item data-projects-item={row.workspace} data-projects-item-of={session ? "session" : "place"}>
			{project ? <ProjectRow model={model} row={row} /> : <RailRowView model={model} row={row} />}
			<Below model={model} row={row} />
		</SideNavigation.Item>
	);
});

/** What shows below a workspace's row: its level while open (an inert place's always), nothing while folded. */
function Below({
	row,
	model,
}: {
	readonly row: Extract<RailRow, { readonly kind: "workspace" }>;
	readonly model: RailModel;
}) {
	const opening = model.state.useOpening(row.workspace);
	// A project's children sit closer in than other levels: a conversation's name begins 14 px in (0.4375 of the rail's
	// 32 px step), leaving more room for its words.
	const project = row.workspaceKind === Project.name;
	const shift = project ? -0.5625 : 0;
	const under = project ? "project" : undefined;
	if (row.presence.kind === "inert")
		return (
			<Nested shift={shift} under={under}>
				<OwnLevel model={model} path={row.path} workspace={row.workspace} />
			</Nested>
		);
	if (!model.folds(row) || opening === "folded") return null;
	return (
		<Nested shift={shift} under={under}>
			{row.workspaceKind === SessionWorkspace.name ? (
				<SessionThingsLevel model={model} row={row} />
			) : (
				<OpenLevel model={model} opening={opening} row={row} />
			)}
		</Nested>
	);
}

type PlaceLevelProps = {
	readonly row: Extract<RailRow, { readonly kind: "workspace" }>;
	readonly model: RailModel;
};

/** Keep the reader that opened the level until it folds, so a level the address opened keeps its reads. */
function OpenLevel({ opening, row, model }: PlaceLevelProps & { readonly opening: "path" | "person" }) {
	const [openedBy] = useState(opening);
	return openedBy === "path" ? <PathLevel model={model} row={row} /> : <RowLevel model={model} row={row} />;
}

/** An open present place the person opened: its children watched while it is open. */
function RowLevel({ row, model }: PlaceLevelProps) {
	return <LevelOf answer={model.source.useRowLevel(row.workspace, row.path)} model={model} />;
}

/** An open present place the address's path opened: its children read with it. */
function PathLevel({ row, model }: PlaceLevelProps) {
	return <LevelOf answer={model.source.usePathLevel(row.workspace, row.path)} model={model} />;
}

/** An open level no row holds (the root, an inert level): read with its children. */
function OwnLevel({
	workspace,
	path,
	model,
}: {
	readonly workspace: WorkspaceId;
	readonly path: readonly WorkspaceId[];
	readonly model: RailModel;
}) {
	return <LevelOf answer={model.source.useLevel(workspace, path)} model={model} />;
}

/** An open level as its source answers it. */
function LevelOf({ answer, model }: { readonly answer: LevelAnswer<HeldLevel>; readonly model: RailModel }) {
	const { t } = useMessages(messages);
	if (answer.kind === "unavailable") return <Text className={styles.quiet}>{answer.why ?? t("notAvailable")}</Text>;
	if (answer.kind === "failed") return <ErrorLine text={answer.error} />;
	if (answer.kind !== "ready") return null;
	return <LevelView level={answer.value} model={model} />;
}

/** How many of a place's conversations show before the rest fold behind "Show N more". */
const VISIBLE_SESSIONS = 5;

/**
 * A place's rows: its content and things (things on), its conversations (the five most recently active, the rest behind
 * a quiet "Show N more" that opens them all), then its places.
 */
const LevelView = memo(function LevelView({ level, model }: { readonly level: HeldLevel; readonly model: RailModel }) {
	const { t } = useMessages(messages);
	const thingsShown = level.present && model.thingsShown !== "none";
	const rows = model.level(level);
	const sessions = rows.sessions.filter((row) => !isPinned(row));
	// Each level keeps its own: the five newest by activity, then the rest behind the quiet line.
	const [all, setAll] = useStoredFold(`sessions:${level.path.at(-1)}`, false);
	const shown = all ? sessions : sessions.slice(0, VISIBLE_SESSIONS);
	const hidden = sessions.length - shown.length;
	return (
		<SideNavigation.Root className={styles.level} data-projects-level={level.path.at(-1)}>
			<SideNavigation.List>
				{thingsShown ? <ContentItems held={level} model={model} /> : null}
				{shown.map((row) => (
					<WorkspaceItem key={row.workspace} model={model} row={row} />
				))}
				{sessions.length > VISIBLE_SESSIONS ? (
					<SideNavigation.Item className={styles.moreSessionsItem}>
						<button
							aria-expanded={hidden === 0}
							className={styles.moreSessions}
							data-projects-more-sessions=""
							onClick={() => setAll(hidden > 0)}
							type="button"
						>
							<span className={styles.moreSessionsLabel}>
								<span>{hidden > 0 ? t("showMore", hidden) : t("showLess")}</span>
								<KeyboardArrowDownIcon className={styles.moreSessionsChevron} />
							</span>
						</button>
					</SideNavigation.Item>
				) : null}
				{rows.places.map((row) => (
					<WorkspaceItem key={row.workspace} model={model} row={row} />
				))}
			</SideNavigation.List>
			{thingsShown ? <ThingsFoot held={level} labelled={false} model={model} /> : null}
		</SideNavigation.Root>
	);
});

/** An open session's own things (things on): by group as a place's. */
function SessionThingsLevel({ row, model }: PlaceLevelProps) {
	const { t } = useMessages(messages);
	const things = model.sessionThings(
		row.workspace,
		row.path,
		model.source.useThings(row.workspace),
		model.source.useGrouping(),
	);
	if (things.kind === "ready" && things.content.length + things.here.length === 0)
		return (
			<Text className={`${styles.quiet} ${styles.sessionNote}`} data-projects-empty-note="">
				{t("noThings")}
			</Text>
		);
	return (
		<SideNavigation.Root className={styles.level} data-projects-level={row.workspace}>
			<SideNavigation.List>
				{things.kind === "ready"
					? things.content.map((each) => <ThingItem key={each.thing} model={model} row={each} />)
					: null}
				<ThingRows level={row.workspace} model={model} things={things} />
			</SideNavigation.List>
		</SideNavigation.Root>
	);
}

/** A present level's things (its listing, the kinds' data), held while the rail shows things. */
function useLevelThings(held: HeldLevel, model: RailModel): LevelThings {
	const workspace = held.path.at(-1)!;
	return model.things(workspace, held.path, model.source.useThings(workspace), model.source.useGrouping());
}

/** A present level's content (things of a kind with a view of its own), at the top of its rows. */
function ContentItems({ held, model }: { readonly held: HeldLevel; readonly model: RailModel }) {
	const things = useLevelThings(held, model);
	if (things.kind !== "ready") return null;
	return (
		<>
			{things.content.map((row) => (
				<ThingItem key={row.thing} model={model} row={row} />
			))}
		</>
	);
}

/** A present level's things after its rows: with all of them, its groups; else nothing. */
function ThingsFoot({
	held,
	labelled,
	model,
}: {
	readonly held: HeldLevel;
	readonly labelled: boolean;
	readonly model: RailModel;
}) {
	const things = useLevelThings(held, model);
	if (model.thingsShown !== "all") return null;
	return (
		<LevelThingsGroup labelled={labelled} level={held.path.at(-1)!} model={model} path={held.path} things={things} />
	);
}

/**
 * A level's things: those living here by group, then the ones disabled at this level behind a fold. Labeled at the root
 * (Global), unlabelled below it. Things inherited from Global are left out: Global already lists them right below.
 */
function LevelThingsGroup({
	level,
	path,
	things,
	model,
	labelled,
}: {
	readonly level: WorkspaceId;
	readonly path: readonly WorkspaceId[];
	readonly things: LevelThings;
	readonly model: RailModel;
	readonly labelled: boolean;
}) {
	const { t } = useMessages(messages);
	const rootName = useMessages(thingsMessages).t("root");
	const label = useId();
	if (things.kind === "ready" && things.here.length + things.hidden.length === 0) return null;
	const atRoot = labelled || path.length === 1;
	return (
		<SideNavigation.Group
			aria-label={atRoot ? undefined : t("things")}
			aria-labelledby={atRoot ? label : undefined}
			className={styles.things}
			data-projects-things={level}
			role="group"
		>
			{atRoot ? (
				<SideNavigation.GroupLabel className={styles.groupLabel} data-projects-things-label="" id={label}>
					{rootName}
				</SideNavigation.GroupLabel>
			) : null}
			<SideNavigation.List>
				<ThingRows level={level} model={model} things={things} />
			</SideNavigation.List>
		</SideNavigation.Group>
	);
}

/** A level's things: those living here by group, then the ones disabled here behind a fold (inherited ones left out). */
function ThingRows({
	level,
	things,
	model,
}: {
	readonly level: WorkspaceId;
	readonly things: LevelThings;
	readonly model: RailModel;
}) {
	const { t } = useMessages(messages);
	if (things.kind === "loading")
		return (
			<SideNavigation.Item>
				<Text className={styles.quiet}>{t("loadingThings")}</Text>
			</SideNavigation.Item>
		);
	if (things.kind === "failed")
		return (
			<SideNavigation.Item>
				<ErrorLine text={`${t("thingsFailed")} ${things.error}`} />
			</SideNavigation.Item>
		);
	return (
		<>
			{things.here.map((group) => (
				<GroupItems group={group} key={group.group.key} level={level} model={model} />
			))}
			{things.hidden.length === 0 ? null : (
				<Fold count={things.hidden.length} fold="hidden" level={level}>
					{things.hidden.map((row) => (
						<ThingItem folded="hidden" key={row.thing} model={model} row={row} />
					))}
				</Fold>
			)}
		</>
	);
}

/** The fold of a level's things that are disabled there. */
const FOLDS = {
	hidden: { Icon: VisibilityOffIcon, title: "disabled" },
} as const;

/** The disabled things of a level, a fold line with its count, drawing its rows below it while open. */
function Fold({
	fold,
	level,
	count,
	children,
}: {
	readonly fold: keyof typeof FOLDS;
	readonly level: WorkspaceId;
	readonly count: number;
	readonly children: ReactNode;
}) {
	const { t } = useMessages(messages);
	const { Icon, title } = FOLDS[fold];
	const [open, setOpen] = useStoredFold(`${fold}:${level}`);
	return (
		<SideNavigation.Item className={styles.muted}>
			<FoldLine
				count={count}
				data={{ "data-projects-things-fold": fold }}
				Icon={Icon}
				nameData={{ "data-projects-things-fold-name": fold }}
				onToggle={setOpen}
				open={open}
				title={t(title)}
			/>
			{open ? (
				<Nested>
					<SideNavigation.List>{children}</SideNavigation.List>
				</Nested>
			) : null}
		</SideNavigation.Item>
	);
}

/**
 * A group of things: one thing its row; more a fold line (its kind's icon, its title, its count) opening their rows
 * below it, nested.
 */
function GroupItems({
	group: { group, rows },
	level,
	model,
	folded,
}: {
	readonly group: ThingGroup;
	readonly level: WorkspaceId;
	readonly model: RailModel;
	readonly folded?: "above";
}) {
	const [open, setOpen] = useStoredFold(`group:${level}:${folded ?? "here"}:${group.key}`);
	const [only] = rows;
	if (rows.length === 1 && only !== undefined)
		return <ThingItem folded={folded} key={only.thing} model={model} row={only} />;
	return (
		<SideNavigation.Item data-projects-group-item={group.key}>
			<FoldLine
				count={rows.length}
				data={{ "data-projects-things-group": group.key }}
				Icon={group.icon}
				nameData={{ "data-projects-group-name": group.key }}
				onToggle={setOpen}
				open={open}
				title={group.title}
			/>
			{open ? (
				<Nested>
					<SideNavigation.List>
						{rows.map((row) => (
							<ThingItem folded={folded} key={row.thing} model={model} row={row} />
						))}
					</SideNavigation.List>
				</Nested>
			) : null}
		</SideNavigation.Item>
	);
}

/** A thing's item: its row, drawn by the built-in RailRowView. */
function ThingItem({
	row,
	model,
	folded,
}: {
	readonly row: ThingRow;
	readonly model: RailModel;
	readonly folded?: "above" | "hidden";
}) {
	return (
		<SideNavigation.Item
			data-projects-folded={folded}
			data-projects-item={row.thing}
			className={folded === undefined ? undefined : styles.muted}
		>
			<RailRowView model={model} row={row} />
		</SideNavigation.Item>
	);
}

/**
 * A line that folds rows below it, on the rows' grid: its icon and title, its count (if any) and a caret (› folded, ⌄
 * open) at its end. The whole line is one button: it opens nowhere.
 */
function FoldLine({
	title,
	Icon,
	count,
	open,
	onToggle,
	data,
	nameData,
}: {
	readonly title: string;
	readonly Icon: ComponentType;
	readonly count?: number;
	readonly open: boolean;
	readonly onToggle: (open: boolean) => void;
	readonly data: Readonly<Record<`data-${string}`, string>>;
	readonly nameData: Readonly<Record<`data-${string}`, string>>;
}) {
	return (
		<Button
			aria-expanded={open}
			className={`${styles.line} ${styles.foldLine}`}
			hierarchy="tertiary"
			onClick={() => onToggle(!open)}
			{...data}
		>
			<span className={styles.lead}>
				<Icon />
			</span>
			<span className={styles.name} {...nameData}>
				{title}
			</span>
			<span className={styles.foldEnd}>
				{count === undefined ? null : <span className={styles.meta}>{count}</span>}
				<span aria-hidden className={styles.chevron}>
					<KeyboardArrowDownIcon />
				</span>
			</span>
		</Button>
	);
}

/** How many levels in a block of the rail stands (0: the root's rows), each `Nested` block one more. */
const Depth = createContext(0);

/** One level below the block it stands in: its depth for the rows inside it, also as `--rail-depth` for the CSS. */
function useNested(): { readonly depth: number; readonly style: CSSProperties } {
	const depth = useContext(Depth) + 1;
	return { depth, style: { "--rail-depth": depth } as CSSProperties };
}

/**
 * What opens below a row, one level in. `shift` nudges the rows' indent by a fraction of the rail's step (a project's
 * children start a little to the left), while the levels nested inside keep counting whole steps for their own folds.
 * `under` marks the block for the CSS (a project's children, whose conversations' names are shortened).
 */
function Nested({
	shift = 0,
	under,
	children,
}: {
	readonly shift?: number;
	readonly under?: "project";
	readonly children: ReactNode;
}) {
	const { depth, style } = useNested();
	const shown = shift === 0 ? style : ({ "--rail-depth": depth + shift } as CSSProperties);
	return (
		<div data-projects-under={under} style={shown}>
			<Depth value={depth}>{children}</Depth>
		</div>
	);
}

/** The root's Archive fold: the archived places and sessions below it, read only while open. */
function ArchiveFold({ root, model }: { readonly root: WorkspaceId; readonly model: RailModel }) {
	const { t } = useMessages(messages);
	const [open, setOpen] = useStoredFold(`archive:${root}`);
	return (
		<div data-projects-archive={open ? "open" : "folded"}>
			<SideNavigation.Root>
				<SideNavigation.List>
					<SideNavigation.Item>
						<FoldLine
							data={{ "data-projects-archive-fold": "" }}
							Icon={ArchiveIcon}
							nameData={{ "data-projects-archive-name": "" }}
							onToggle={setOpen}
							open={open}
							title={t("archive")}
						/>
					</SideNavigation.Item>
				</SideNavigation.List>
			</SideNavigation.Root>
			{open ? <ArchivedRows model={model} root={root} /> : null}
		</div>
	);
}

/** What an archived row reads of its place: what the reader may do there (Move). */
const ARCHIVE_SCREEN = { screen: CodingApp } as const;

/** The archived workspaces below the root, a page at a time. */
function ArchivedRows({ root, model }: { readonly root: WorkspaceId; readonly model: RailModel }) {
	const { t } = useMessages(messages);
	const nested = useNested();
	const archived = useArchived(root, ARCHIVE_SCREEN);
	if (archived.kind === "loading") return null;
	if (archived.kind === "unavailable") return <ArchiveNote text={archived.why ?? t("notAvailable")} />;
	if (archived.kind === "failed") return <ErrorLine text={archived.error} />;
	if (archived.rows.length === 0) return <ArchiveNote text={t("nothingArchived")} />;
	return (
		<SideNavigation.Root data-projects-archived={root} style={nested.style}>
			<SideNavigation.List>
				{archived.rows.map((row) => (
					<ArchivedItem key={row.workspace} model={model} row={row} />
				))}
				{archived.moreAfter ? <MoreItem more={archived.more} /> : null}
			</SideNavigation.List>
		</SideNavigation.Root>
	);
}

/** A note below the Archive in its rows' place. */
function ArchiveNote({ text }: { readonly text: string }) {
	const nested = useNested();
	return (
		<div style={nested.style}>
			<Text className={styles.quiet} data-projects-archive-note="">
				{text}
			</Text>
		</div>
	);
}

/** More for the Archive's paged list, with a refusal on the same line. */
function MoreItem({ more }: { readonly more: (ctx: Context) => Promise<null> }) {
	const { t } = useMessages(messages);
	const action = useAction();
	return (
		<SideNavigation.Item>
			<Button className={styles.foldButton} hierarchy="tertiary" onClick={() => void action.run(more)}>
				{t("more")}
			</Button>
			<ErrorLine text={action.error} />
		</SideNavigation.Item>
	);
}

/**
 * An archived row: a click restores it, while the reader may Move it there. An archived conversation opens once
 * restored (as the native rail does); an archived project (or other place) only comes back, expanded, to the Projects
 * group (which opens so it is seen), its conversations with it.
 */
function ArchivedItem({ row, model }: { readonly row: ArchivedRow; readonly model: RailModel }) {
	const { t } = useMessages(messages);
	const links = useLinks();
	const place = useWorkspace(row.parent, MOVES);
	const held = place.kind === "ready" ? place.held : undefined;
	const move = held?.can.move;
	const action = useAction(held);
	const session = row.kind === SessionWorkspace.name;
	if (move === undefined)
		return (
			<SideNavigation.Item data-projects-archived-row={row.workspace}>
				<div className={`${styles.line} ${styles.inert}`}>
					{!session ? (
						<span className={styles.lead}>
							<FolderIcon />
						</span>
					) : null}
					<span className={styles.name}>{row.name}</span>
				</div>
			</SideNavigation.Item>
		);
	const restore = async (ctx: Context) => {
		await move.archiveWorkspace({ workspace: row.workspace, archived: false }, ctx);
		if (session) {
			links.open({ kind: "workspace", workspace: row.workspace });
			return;
		}
		// A place comes back to the Projects group: opened, so its conversations show, and the group opened too.
		model.toggle(row.workspace, true);
		writeFold(`projects:${model.root}`, true);
	};
	return (
		<SideNavigation.Item
			data-projects-archived-row={row.workspace}
			data-projects-archive-place={session ? undefined : ""}
		>
			<div className={styles.line}>
				{!session ? (
					<span className={styles.lead}>
						<FolderIcon />
					</span>
				) : null}
				<Button
					aria-description={t(session ? "restoreAndOpen" : "restorePlace")}
					className={`${styles.archivedText} ${styles.restoreLine}`}
					data-projects-restore-line={row.workspace}
					hierarchy="tertiary"
					onClick={() => void action.run(restore)}
				>
					<span className={styles.name}>{row.name}</span>
				</Button>
			</div>
			<ErrorLine text={action.error} />
		</SideNavigation.Item>
	);
}

/** What an archived row's place is read for: what the reader may do there. */
const MOVES = ["info"] as const;
