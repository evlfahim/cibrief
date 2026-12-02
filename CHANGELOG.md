# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-02

First public release.

### Added

- Local-first core engine (`@cibrief/core`): parser, classifier, repro builder, owner resolver, next-action generator and Markdown/HTML renderers.
- Failure classification: test, build, lint, typecheck, dependency, infra.
- Repro generation from package scripts, CI env and the failing command.
- Owner lookup from CODEOWNERS with fallback to the latest commit author.
- Actionable next command: rerun failing test, open failing file, or inspect log.
- One-page brief output as self-contained HTML or Markdown for PR comments or local review.
- CLI (`cibrief brief --log <file> --out <file>`) with friendly error handling for missing logs and invalid `--format` values.
- Web page built from the same renderer, with friendly missing-log and port-conflict handling.
- VS Code extension showing the brief in a webview.
- Offline and deterministic core generation; no network required.
