# Contributing to PromptForge

Thanks for considering a contribution — this is an early-stage (`0.0.1`) project, so expect things to move and change.

## Getting started

```bash
npm install
npm run watch      # esbuild + tsc, both in watch mode
```

Press `F5` in VS Code to launch an Extension Development Host with PromptForge loaded from source.

## Before opening a PR

```bash
npm run check-types
npm run lint
npm run test:unit   # pure unit tests, no VS Code host needed
npm test            # full integration suite, launches a real VS Code instance
```

All four should pass clean. If you're fixing a bug, a failing test that reproduces it first (then passes once fixed) is the most convincing way to show the fix actually works — see `src/test/` for the existing style (pure logic → `src/test/unit/`, anything touching the real `vscode` API → `src/test/integration/`).

## Design principles

The codebase follows a strict pure-core / impure-shell split: `src/core/` must never `import 'vscode'` (lint-enforced) so the hardest logic — parsing, resolving, diagnostics — stays unit-testable without an extension host. See `docs/PromptForge-SRS.md` if you have local access to it, or ask in your PR description if something about the architecture is unclear.

## Reporting bugs / requesting features

Open a GitHub issue. For security-relevant issues, see [SECURITY.md](SECURITY.md) instead — please don't file those publicly.
