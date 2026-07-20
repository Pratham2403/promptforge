# PromptForge

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![VS Code](https://img.shields.io/badge/VS%20Code-%5E1.93.0-blue.svg)](https://code.visualstudio.com/)

Author AI prompts as structured Markdown files — with live `@` file/folder autocomplete — and inject any section into whichever terminal-based AI coding tool (Claude Code, Codex CLI) is currently running, correctly formatted, with one click.

## Why

Typing long prompts inline in a CLI is uncomfortable and non-reusable. PromptForge gives you one Markdown source, split by heading, with a click-to-inject action bar over each section — so you write once and route the result to whichever tool is open.

## Features

- **`*.prompts.md` documents.** A dedicated file convention (distinct from VS Code's native `*.prompt.md` Prompt Files) with full Markdown syntax highlighting/preview.
- **Section = injection unit.** Every top-level `#` heading is one injectable section, with a clickable action bar rendered directly above it. `##`/`###`/etc. are ordinary nested content within a section, not separate units.
- **Live `@` mention autocomplete.** Type `@` anywhere in a section to get a fuzzy-filtered dropdown of workspace files and folders (folders insert with a trailing `/`), backed by a cached, watch-invalidated index — no manual directory walking.
- **Automatic target detection.** PromptForge infers which AI tool is available by matching integrated-terminal names (e.g. a terminal named `claude` or `codex`) — no manual configuration needed for the common case.
- **One-click injection.** Clicking a target's button resolves the section (converting every mention to that target's syntax) and pastes it into the target terminal's input — multi-line prompts land intact, and nothing is auto-submitted; you press Enter to send it. For Claude Code, a repeat injection replaces rather than appends (sent via Claude's own documented clear-prompt shortcut, which only clears when Claude is idle — see Known limitations). Codex CLI doesn't yet have a verified equivalent, so repeat injections append there for now.
- **Unresolved-mention warnings.** A mention that doesn't match any real file/folder in the workspace gets a warning squiggle — advisory only, it's still injectable.

## Requirements

You need the target AI CLI (Claude Code, Codex CLI) installed and already running in an integrated terminal. PromptForge does not install or manage these tools — it only detects and writes to an already-running terminal.

## Extension Settings

This extension contributes the following settings:

- `promptforge.targets` — per-target `enabled` flag and `terminalNamePatterns` (case-insensitive substring match against the terminal's name). Defaults:
  ```json
  {
    "claude-code": { "enabled": true, "terminalNamePatterns": ["claude", "✳"] },
    "codex": { "enabled": true, "terminalNamePatterns": ["codex"] }
  }
  ```
- `promptforge.autocomplete.maxResults` — maximum number of `@` mention completion results shown (default `24`).
- `promptforge.injection.revealTerminal` — the target terminal is always switched to on injection (required to paste into it); this setting controls whether your editor's keyboard focus is additionally moved to it (default `true`).

Settings apply live — no reload needed.

## Known limitations (v1)

- Terminal-based targets only (Claude Code, Codex CLI). Chat-panel targets (Copilot Chat, etc.) are a planned v2.
- VS Code has no public "terminal renamed" event, so renaming an already-open terminal isn't picked up instantly — opening/closing a terminal, or editing the document, will refresh detection.
- Tool identity is inferred from terminal name only (VS Code doesn't expose which process is running in a terminal) — non-default terminal names need a `terminalNamePatterns` override.
- Injecting into Claude Code sends its documented clear-prompt shortcut (Ctrl+C) first so a repeat injection replaces rather than appends. That shortcut only clears when Claude is idle — if it's actively generating a response, the same keystroke interrupts it instead.
- **Only saved `*.prompts.md` files are Prompt Documents — this is by design, not a bug.** An unsaved/untitled buffer (even with Markdown language mode and `.prompts.md`-shaped content) gets no CodeLens, completion, or diagnostics, and never will: an untitled buffer has no real filename to match against, so there's no reliable way to tell "this will become a `.prompts.md` file" apart from any other untitled Markdown scratch note. Save the file with a `.prompts.md` name first (e.g. `[name].prompts.md`) to activate PromptForge.

## Privacy & Security

- **No telemetry, no network calls.** PromptForge never phones home. All parsing, resolution, and injection happen entirely inside the extension host.
- **Injection never executes anything.** Resolved prompt text is written to the target terminal's input as a paste — it is never run as a shell command and never auto-submitted. You always press Enter yourself.
- See [SECURITY.md](SECURITY.md) for the responsible-disclosure process and more detail on the design decisions above.

## Contributing

Bug reports, feature requests, and PRs are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md) for how to build, test, and the project's design principles.

## License

[MIT](LICENSE)

## Release Notes

See [CHANGELOG.md](CHANGELOG.md).
