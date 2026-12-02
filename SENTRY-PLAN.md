# CIBrief

> CIBrief turns a failing check into a one-page local brief with repro, owner and next command, so the fix starts before the dashboard gets reopened.

Task: CIBrief: local-first CI brief generator that turns failing checks into a one-page brief with repro, owner and next command; better than dashboards by ending in action #devtools #vscode #web _(idea from Jarvis)_

## Why it is better than what exists
- Generic CI dashboards that show red checks but not the next action
- Raw log viewers that require manual triage
- Issue trackers that wait for a human to summarize failures
- Sentry-style alerts that focus on errors but not pull-request ownership and repro

## Features
- Local-first: reads CI logs, git state and CODEOWNERS without paid services
- One-page brief: summary, failing step, likely cause, repro command, owner, next command
- Failure classification: test, build, lint, typecheck, dependency, infra
- Repro generation from package scripts, CI env and failing command
- Owner lookup from CODEOWNERS with fallback to commit author
- Actionable next command: rerun failing test, open failing file, or inspect log
- Outputs Markdown and self-contained HTML for PR comments or local review
- VS Code webview and CLI views over the same core engine
- Offline and deterministic: no network required for core brief generation

## Stack
TypeScript/Node core library, CLI, plain HTML/CSS renderer, VS Code extension wrapper; tests with Vitest

## Becoming a plugin
Keep packages/core pure and UI-free; CLI, web page and VS Code extension import the same generateBrief(input) API. VS Code plugin: activate extension, run core against local .ci/logs or git diff, render HTML webview; web: serve the same renderer; CLI: cibrief brief --log ci.log --out brief.html

## Steps
- [x] 1. Initialize pnpm workspace with packages/core, packages/cli, packages/web and packages/vscode; add Vitest and a smoke test
- [x] 2. Run pnpm install and pnpm test; verify the smoke test passes
- [x] 3. Define CIBriefInput and Brief types in packages/core for logs, failing command, files, owners and next action
- [x] 4. Add parser that extracts failing step, exit code, error lines and changed files from CI logs
- [x] 5. Add classifier that maps errors to test, build, lint, typecheck, dependency or infra
- [x] 6. Add repro builder that derives the smallest rerun command from package scripts and the failing command
- [x] 7. Add owner resolver that reads CODEOWNERS and falls back to the latest commit author
- [x] 8. Add next-action generator that returns rerun, open-file and inspect-log commands
- [x] 9. Add Markdown and self-contained HTML renderers in packages/core
- [x] 10. Add CLI command cibrief brief --log <file> --out <file> and verify it writes a brief
- [x] 11. Add web page that loads a generated brief and renders the same one-page layout
- [x] 12. Add VS Code extension that calls core and shows the brief in a webview
- [x] 13. Add fixture-based tests for parser, classifier, owner lookup and renderer
- [x] 14. Run pnpm test and pnpm build; verify CLI, web and extension build cleanly
- [x] 15. Write README with install, run, test, CLI usage, web usage and plugin-wrapping notes
- [x] 16. Add friendly error handling in CLI for missing --log file and invalid --format values (exit 1 with a clear message)
- [x] 17. Add friendly error handling in web build script for missing --log file
- [ ] 18. Add friendly EADDRINUSE handling in web serve and pick a free default port or report the conflict
- [ ] 19. Warn or error when --repo/cwd is not a git repo so missing branch/commit/author context is visible
