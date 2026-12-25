// The names a project takes from its folder, and grouping helpers over the rail's rows.

/** The name a project takes from its folder: the folder's last segment (`C:\\Users\\me\\prueba` → `prueba`). */
export function projectNameOf(folder: string): string {
	let end = folder.length;
	while (end > 0 && (folder[end - 1] === "/" || folder[end - 1] === "\\")) end--;
	const trimmed = folder.slice(0, end);
	const at = Math.max(trimmed.lastIndexOf("/"), trimmed.lastIndexOf("\\"));
	const name = at === -1 ? trimmed : trimmed.slice(at + 1);
	return name === "" ? trimmed : name;
}
