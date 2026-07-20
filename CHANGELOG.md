# Change Log

All notable changes to the "promptforge" extension will be documented in this file.

Check [Keep a Changelog](http://keepachangelog.com/) for recommendations on how to structure this file.

## [0.0.1] - Unreleased

Initial (v1, CLI-first) release.

- Activate on `*.prompts.md` documents, distinct from VS Code's native `*.prompt.md` Prompt Files.
- Parse each document into `#`-heading sections (AST-based, so `#` inside fenced code blocks is never mistaken for a boundary).
- Render a CodeLens action bar above every section, with one button per currently-available target, or an informational lens if none are detected.
- Detect Claude Code / Codex CLI terminals by name pattern (Claude also matches the `✳` glyph its CLI uses in its terminal tab); live-refresh availability on terminal open/close/active-change and on relevant config changes.
- Resolve a section's `@` mentions to the target's syntax and inject as a bracketed paste (DEC 2004) — multi-line prompts land as one atomic block, nothing is auto-submitted, and the system clipboard is never touched; the terminal view is always switched to the target, `revealTerminal` controls whether editor focus also moves. A repeat injection into Claude Code clears the existing prompt first (via Claude's own documented shortcut, which only clears when idle); Codex CLI has no verified equivalent yet, so it appends.
- Tie-break multiple matching terminals: active terminal, then most-recently-opened, then a QuickPick prompt.
- Live `@` mention autocomplete (fuzzy-filtered, cached workspace index, folder completions insert a trailing `/`). `#` is never a mention trigger — it's exclusively the section-heading sigil, so a stray `#123` in prose is left untouched instead of being captured and rewritten.
- Warn (non-blocking) on mentions that don't resolve to a real workspace file/folder.
- `promptforge.targets`, `promptforge.autocomplete.maxResults`, `promptforge.injection.revealTerminal` settings.