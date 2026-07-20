# Security Policy

## Supported Versions

PromptForge is pre-1.0 (`0.0.1`). Only the latest published version is supported — please update before reporting an issue.

## Reporting a Vulnerability

If you find a security issue (e.g. a way for a workspace's committed files to cause unintended command execution, unexpected data exfiltration, or a privacy leak), please **do not open a public GitHub issue**.

Instead, report it privately via [GitHub Security Advisories](https://github.com/Pratham2403/promptforge/security/advisories/new) for this repository. Include:

- A description of the issue and its impact
- Steps to reproduce (a minimal `.prompts.md` + `.vscode/settings.json` repro is ideal, since workspace-controlled configuration is PromptForge's main attack surface)
- The PromptForge and VS Code versions you tested against

You should receive a response within a few days. Once a fix is available, a new version will be published and the advisory disclosed.

## Design Notes for Reviewers

- PromptForge makes no network calls and collects no telemetry — see the README's Privacy section.
- Terminal injection is a **paste**, never an execution: resolved prompt text is written to the target terminal's input via a bracketed paste (plus, for Claude Code specifically, a documented clear-prompt shortcut) and is never auto-submitted. The user always presses Enter themselves.
- `promptforge.targets[].terminalNamePatterns` is workspace-scoped configuration — a committed `.vscode/settings.json` can influence which terminal a button targets. Since injection never auto-submits, this is a UX/misdirection concern rather than a code-execution one, but it's worth keeping in mind when reviewing target-matching logic (`src/util/nameMatch.ts`).
