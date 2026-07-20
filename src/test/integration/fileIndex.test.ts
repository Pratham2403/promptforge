import * as assert from 'assert';
import * as vscode from 'vscode';
import { FileIndex } from '../../util/fileIndex';
import { NotificationService } from '../../services/notify';

suite('FileIndex', () => {
	test('rebuilds when files.exclude changes at runtime, so a newly-excluded file drops out of the index', async () => {
		const index = new FileIndex(new NotificationService());
		try {
			await index.waitUntilReady();

			const before = index.getAll().map((entry) => entry.relativePath);
			assert.ok(before.some((path) => path.endsWith('.env')), 'fixture .env should be indexed before any exclusion is configured');

			const config = vscode.workspace.getConfiguration('files');
			const previousExclude = config.get<Record<string, boolean>>('exclude');

			const rebuilt = new Promise<void>((resolve) => {
				const subscription = index.onDidChange(() => {
					subscription.dispose();
					resolve();
				});
			});

			try {
				// A bare ".env" (no "**" or "/") mirrors how a user actually types
				// this into settings.json / the Settings UI.
				await config.update('exclude', { ...previousExclude, '.env': true }, vscode.ConfigurationTarget.Global);
				await rebuilt;

				const after = index.getAll().map((entry) => entry.relativePath);
				assert.ok(
					!after.some((path) => path.endsWith('.env')),
					'.env should drop out of the index once files.exclude is configured to exclude it',
				);
			} finally {
				await config.update('exclude', previousExclude, vscode.ConfigurationTarget.Global);
			}
		} finally {
			index.dispose();
		}
	});
});
