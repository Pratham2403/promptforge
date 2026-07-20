/**
 * VS Code's Explorer treats a bare `files.exclude` key like `.env` (no `**`
 * or `/`) as "match this name at any depth" — a convenience so users don't
 * need to know glob syntax. `findFiles`'s exclude glob has no such special
 * case: passed through unchanged, a bare `.env` only matches a file named
 * `.env` at the workspace root, silently missing every nested one. This
 * reproduces the Explorer-equivalent behavior so a plain entry excludes
 * everywhere, matching what the user actually configured.
 */
export function normalizeExcludeGlob(glob: string): string {
	return glob.includes('**') || glob.includes('/') ? glob : `**/${glob}`;
}
