# CIBrief

**CIBrief turns a failing check into a one-page local brief — repro, owner and next command — so the fix starts before the dashboard gets reopened.**

![CIBrief desktop](docs/screenshots/desktop.png)

![CIBrief mobile](docs/screenshots/mobile.png)

Local-first: reads CI logs, git state and CODEOWNERS without paid services. Offline and deterministic — no network required for core brief generation.

## Why CIBrief vs. the alternatives

| Tool | Shows red checks? | Next action? | Owner? | Repro? | Local-first? |
| --- | --- | --- | --- | --- | --- |
| Generic CI dashboards | ✅ | ❌ | ❌ | ❌ | ❌ |
| Raw log viewers | ✅ | ❌ | ❌ | ❌ | ✅ |
| Issue trackers | ❌ | ❌ | ✅ | ❌ | ❌ |
| Sentry-style alerts | ✅ | ⚠️ | ❌ | ❌ | ❌ |
| **CIBrief** | ✅ | ✅ | ✅ | ✅ | ✅ |

CIBrief ends in action: a one-page brief with the failing step, likely cause, repro command, owner and the next command to run.

## Features

- One-page brief: summary, failing step, likely cause, repro command, owner, next command
- Failure classification: test, build, lint, typecheck, dependency, infra
- Repro generation from package scripts, CI env and the failing command
- Owner lookup from CODEOWNERS with fallback to the latest commit author
- Actionable next command: rerun failing test, open failing file, or inspect log
- Outputs Markdown and self-contained HTML for PR comments or local review
- VS Code webview and CLI views over the same core engine
- Offline and deterministic: no network required for core brief generation

## Install

Requires Node.js >= 20 and pnpm.

```sh
pnpm install
pnpm build
```

## Test

```sh
pnpm test
```

Runs Vitest across all packages (core, CLI, VS Code) and builds the web page.

## CLI usage

```sh
# Build the CLI
pnpm --filter @cibrief/cli build

# Generate a self-contained HTML brief from a CI log
node packages/cli/dist/cli.js brief --log ci.log --out brief.html

# Markdown output (or pass --format markdown)
node packages/cli/dist/cli.js brief --log ci.log --out brief.md

# Useful flags
#   --repo <dir>            repo to read git state / CODEOWNERS / package.json from (default: cwd)
#   --failing-command <cmd> override the failing command detected from the log
#   --pr <n>                 PR number for context
#   --branch <name>          branch name for context
#   --commit-sha <sha>       commit SHA for context
#   --format html|markdown   output format (default: html, or markdown for .md/.markdown)
```

The CLI reads the log, `package.json` scripts, `.github/CODEOWNERS` (or `CODEOWNERS`), git branch/commit/author and changed files from the repo, then writes the brief.

## Web usage

```sh
# Build the web page (uses the embedded sample log, or --log <file>)
pnpm --filter @cibrief/web build

# Serve the built page
pnpm --filter @cibrief/web serve   # http://localhost:4173/
```

`packages/web/dist/index.html` is self-contained and can be opened directly in a browser or attached to a PR.

## VS Code extension

The extension in `packages/vscode` calls the same `@cibrief/core` engine and shows the brief in a webview.

- Command: `cibrief.showBrief` ("CIBrief: Show Brief")
- Reads `.ci/logs/latest.log` (or `.ci/latest.log` / `ci.log`) from the workspace, plus `package.json` scripts and CODEOWNERS.
- Build: `pnpm --filter @cibrief/vscode build`
- Package: `pnpm --filter @cibrief/vscode vscode:package` (requires `vsce`)

## Plugin-wrapping notes

`packages/core` is pure and UI-free. Any host can wrap it:

```ts
import { generateBrief, renderHtml, renderMarkdown } from '@cibrief/core';

const brief = generateBrief({
  log: ciLogText,
  failingCommand: 'npm test',
  scripts: pkg.scripts,
  codeowners: codeownersText,
  changedFiles: [{ path: 'src/foo.ts', status: 'modified' }],
  commitAuthor: 'Jane <jane@example.com>',
  context: { prNumber: 42, branch: 'feature/x', commitSha: 'abc123' },
});

const html = renderHtml(brief);      // self-contained HTML
const md = renderMarkdown(brief);    // Markdown for PR comments
```

Keep the core engine free of Node/DOM/VS Code dependencies; put all I/O (file reads, git, env) in the host (CLI, web build script, extension).

## Repository layout

- `packages/core` — pure TypeScript engine: parser, classifier, repro builder, owner resolver, next-action generator, renderers. No UI dependencies.
- `packages/cli` — `cibrief` command-line tool.
- `packages/web` — self-contained HTML page built from the same renderer.
- `packages/vscode` — VS Code extension wrapper (webview).

## License

MIT
