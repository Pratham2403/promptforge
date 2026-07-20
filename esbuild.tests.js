const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');

const watch = process.argv.includes('--watch');

// tsconfig uses `"module": "preserve"` (required so tsc's type-checker
// accepts static imports of ESM-only packages like mdast-util-from-markdown,
// per TS1479) which means raw `tsc` emit is unrunnable by plain `require()`.
// Bundling tests through esbuild — same as the real extension bundle — sidesteps
// that entirely: esbuild resolves/bundles ESM deps into a plain CJS file.
function findTestFiles(dir) {
	const results = [];
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const full = path.join(dir, entry.name);
		if (entry.isDirectory()) {
			results.push(...findTestFiles(full));
		} else if (entry.isFile() && entry.name.endsWith('.test.ts')) {
			results.push(full);
		}
	}
	return results;
}

// esbuild only follows import/require graphs — static fixture assets (e.g.
// sample .prompts.md files opened via fs path at test runtime) need copying
// into out/ by hand so they exist alongside the bundled test JS.
function copyFixtureDirs(dir, srcRoot, outRoot) {
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const full = path.join(dir, entry.name);
		if (entry.isDirectory()) {
			if (entry.name === 'fixtures') {
				const dest = path.join(outRoot, path.relative(srcRoot, full));
				fs.cpSync(full, dest, { recursive: true });
			} else {
				copyFixtureDirs(full, srcRoot, outRoot);
			}
		}
	}
}

async function main() {
	const srcRoot = path.join(__dirname, 'src', 'test');
	const outRoot = path.join(__dirname, 'out', 'test');
	const entryPoints = findTestFiles(srcRoot);
	copyFixtureDirs(srcRoot, srcRoot, outRoot);
	const ctx = await esbuild.context({
		entryPoints,
		bundle: true,
		format: 'cjs',
		platform: 'node',
		outdir: 'out/test',
		outbase: 'src/test',
		external: ['vscode'],
		sourcemap: true,
		logLevel: 'info',
	});
	if (watch) {
		await ctx.watch();
	} else {
		await ctx.rebuild();
		await ctx.dispose();
	}
}

main().catch((e) => {
	console.error(e);
	process.exit(1);
});
