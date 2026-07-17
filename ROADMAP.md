# Roadmap

AGENTS.md Workbench aims to remain a focused, local-first editor and analysis tool. This roadmap communicates direction, not promised scope or delivery dates.

## Product principles

- Keep all imported content and drafts in the browser.
- Prefer deterministic, explainable behavior over opaque automation.
- Treat AGENTS.md as open Markdown without inventing a mandatory schema.
- Label Codex-specific discovery and size behavior as Codex compatibility.
- Add a dependency only when it materially improves the product.
- Protect keyboard access, readable contrast, and responsive layouts as features evolve.

## v0.1.0 foundation

- Structured Composer with bilingual templates and local file inference
- AG001–AG018 linter with transparent scoring
- Portable and Codex Scope Map modes
- Structure-preserving ZIP export
- English and Simplified Chinese interface
- Light and dark themes
- Local draft persistence and clearing
- Unit, component, coverage, and end-to-end testing
- GitHub Pages-compatible production build

## Near-term candidates

- Tune deterministic rules against a larger, anonymized set of repository guidance examples.
- Make false-positive explanations and per-rule suppression more precise without hiding safety findings.
- Expand import previews with clearer before-and-after comparisons.
- Improve conflict explanations for longer parent and child guidance.
- Continue screen-reader, keyboard-only, zoom, and reduced-motion testing.
- Add more test fixtures for monorepos and mixed-language projects.

## Longer-term exploration

- User-defined local templates that can be exported and imported as files.
- Optional local policy profiles for teams, without accounts or hosted storage.
- Additional output languages contributed and reviewed by native speakers.
- More portable export formats where agent behavior can be represented accurately.

## Non-goals

- Calling an AI API or sending repository content to a server
- Accounts, hosted synchronization, telemetry, advertising, or analytics
- Presenting the Workbench score as official certification
- Claiming that every coding agent shares Codex nesting or override semantics
- Executing commands found in imported files

Please open a feature request before implementing a large roadmap item. A proposal should explain user value, privacy impact, format compatibility, and a testable acceptance boundary.
