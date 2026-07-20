import * as vscode from 'vscode';
import type { NotificationService } from '../services/notify';
import { normalizeExcludeGlob } from './excludeGlob';

export interface IndexedEntry {
	/** Workspace-relative path, forward-slashed, on-disk casing (E9). */
	readonly relativePath: string;
	readonly kind: 'file' | 'folder';
}

const REBUILD_DEBOUNCE_MS = 300;
/** Always excluded regardless of the user's own files.exclude — irrelevant to mentions and, for node_modules, potentially huge. */
const BASE_EXCLUDE_GLOBS = ['**/node_modules/**', '**/.git/**'];

/**
 * Cached workspace file/folder index for mention autocomplete (NFR-2, E8):
 * built once via `workspace.findFiles` and kept fresh via a
 * `FileSystemWatcher`, rather than hand-walking directories per keystroke or
 * per file-system event.
 */
export class FileIndex implements vscode.Disposable {
	private entries: IndexedEntry[] = [];
	private rebuildTimer: ReturnType<typeof setTimeout> | undefined;
	private readonly disposables: vscode.Disposable[] = [];
	private readonly readyPromise: Promise<void>;
	private readonly onDidChangeEmitter = new vscode.EventEmitter<void>();
	/** Fires after each (debounced) rebuild — e.g. so diagnostics can re-check previously-unresolved mentions. */
	readonly onDidChange = this.onDidChangeEmitter.event;

	constructor(private readonly notify: NotificationService) {
		this.readyPromise = this.rebuildNow();

		const watcher = vscode.workspace.createFileSystemWatcher('**/*');
		this.disposables.push(
			watcher,
			watcher.onDidCreate(() => this.scheduleRebuild()),
			watcher.onDidDelete(() => this.scheduleRebuild()),
			// A files.exclude change alone touches no file on disk, so the
			// watcher above never fires for it — without this, editing
			// files.exclude has no effect until an unrelated file happens to
			// be created/deleted afterward.
			vscode.workspace.onDidChangeConfiguration((e) => {
				if (e.affectsConfiguration('files.exclude')) {
					this.scheduleRebuild();
				}
			}),
		);
	}

	/**
	 * Resolves once the first index build has settled — awaited by completion
	 * so it can't race ahead of the initial index and return nothing.
	 * `rebuildNow` never rejects (failures are caught and reported inside
	 * it), so this never rejects either.
	 */
	async waitUntilReady(): Promise<void> {
		await this.readyPromise;
	}

	getAll(): readonly IndexedEntry[] {
		return this.entries;
	}

	private scheduleRebuild(): void {
		if (this.rebuildTimer) {
			clearTimeout(this.rebuildTimer);
		}
		this.rebuildTimer = setTimeout(() => {
			this.rebuildTimer = undefined;
			void this.rebuildNow();
		}, REBUILD_DEBOUNCE_MS);
	}

	/**
	 * Combines our required excludes with the user's own `files.exclude`
	 * entries (read live, so it stays current) — not a hardcoded guess at
	 * which filenames "look like secrets", but deference to whatever
	 * visibility policy the user has already configured for their editor.
	 * Only plain `true` entries are honored; the conditional `{ when }` form
	 * (tied to a sibling file's presence) has no equivalent in a find-files
	 * exclude glob, so those entries are left for the user to also exclude
	 * explicitly if they want them out of the index.
	 */
	private buildExcludeGlob(): string {
		const filesExclude = vscode.workspace.getConfiguration('files').get<Record<string, boolean | { when: string }>>('exclude', {});
		const userGlobs = Object.entries(filesExclude)
			.filter(([, value]) => value === true)
			.map(([glob]) => normalizeExcludeGlob(glob));
		return `{${[...BASE_EXCLUDE_GLOBS, ...userGlobs].join(',')}}`;
	}

	private async rebuildNow(): Promise<void> {
		try {
			const uris = await vscode.workspace.findFiles('**/*', this.buildExcludeGlob());
			const files: IndexedEntry[] = [];
			const folderPaths = new Set<string>();

			for (const uri of uris) {
				const relativePath = vscode.workspace.asRelativePath(uri, false).replace(/\\/g, '/');
				files.push({ relativePath, kind: 'file' });

				const segments = relativePath.split('/');
				for (let i = 1; i < segments.length; i++) {
					folderPaths.add(segments.slice(0, i).join('/'));
				}
			}

			const folders: IndexedEntry[] = Array.from(folderPaths, (relativePath) => ({ relativePath, kind: 'folder' as const }));
			this.entries = [...files, ...folders];
			this.onDidChangeEmitter.fire();
		} catch (error) {
			// Caught here (rather than left to reject) so both the constructor's
			// first build and every debounced rebuild report failure the same
			// way instead of becoming an unhandled rejection that leaves the
			// index silently stale with no indication anything went wrong.
			const reason = error instanceof Error ? error.message : String(error);
			this.notify.error(`failed to index workspace files — @ mention autocomplete may be incomplete (${reason})`);
		}
	}

	dispose(): void {
		if (this.rebuildTimer) {
			clearTimeout(this.rebuildTimer);
		}
		this.onDidChangeEmitter.dispose();
		this.disposables.forEach((d) => d.dispose());
	}
}
