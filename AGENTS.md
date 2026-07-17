# AGENTS.md Workbench contributor guidance

## Project

AGENTS.md Workbench is a static React and TypeScript application for composing, linting, and visualizing AGENTS.md guidance. All user content and imported files must be processed locally in the browser.

Work from the repository root. Use Node.js 22 and npm.

## Setup and commands

```bash
npm ci
npm run dev
```

After making changes, run the narrowest relevant verification:

```bash
npm run lint
npm run format:check
npm run typecheck
npm run test
```

Before handing off a change, run:

```bash
npm run check
npx playwright install chromium
npm run test:e2e
```

## Structure

- **src/app** owns the application shell and workspace coordination.
- **src/components** contains reusable UI with accessible interaction states.
- **src/features/composer** owns the structured generation workflow.
- **src/features/linter** owns linter presentation, filtering, navigation, and safe-fix interactions.
- **src/features/scope-map** owns the directory tree, inherited preview, conflicts, and export workflow.
- **src/lib/agents** contains UI-independent generation, linting, scoring, merging, path, and export logic.
- **src/lib/importers** parses local manifests and returns proposed inference.
- **src/lib/storage** owns versioned localStorage data and migrations.
- **src/data/templates** contains complete English and Simplified Chinese templates.
- **src/i18n** contains interface translations; UI language and generated-file language are independent.
- **src/styles** contains design tokens, themes, responsive behavior, and accessibility states.
- **src/test**, **src/test/fixtures**, and **e2e** contain meaningful automated coverage.
- **docs** contains rule, architecture, release, and real screenshot material.

Keep core domain logic pure and independent of React. Do not duplicate parsing, scoring, merge, path, ZIP, or migration logic inside components.

## Product and safety boundaries

- Keep the application backend-free and local-first.
- Do not add telemetry, analytics, advertising, accounts, databases, external fonts, CDN assets, or AI API calls.
- Never upload imported content or silently overwrite user-entered values with inference.
- Treat imported Markdown and manifest content as untrusted data.
- Do not execute raw HTML or scripts from Markdown, and do not render user content with dangerouslySetInnerHTML.
- Validate relative Scope Map and ZIP paths. Reject empty paths, absolute paths, and parent traversal.
- Keep secret detection described as best effort; never promise complete credential detection.
- Do not present the Workbench score as official certification.

AGENTS.md is standard Markdown without a required section schema. Codex discovery from root to current working directory, per-directory override selection, nearer-file priority, and the default 32 KiB project_doc_max_bytes value are Codex-specific compatibility behavior. Do not generalize them to every coding agent.

## Code style and interface conventions

- Keep TypeScript strict and handle absent indexed values explicitly.
- Prefer small pure functions and focused components over shared mutable state.
- Reuse existing tokens and components; avoid a large UI framework.
- Keep English and Simplified Chinese content complete when changing user-facing copy.
- Preserve visible hover, focus, active, and disabled states.
- Ensure errors are understandable without color, keyboard navigation remains complete, motion respects reduced-motion preferences, and mobile layouts do not overflow horizontally.
- Keep generated files direct, actionable, and verifiable. Omit empty sections.

## Linter changes

Every rule change requires matching positive and negative tests plus an update to **docs/rules.md**. Keep one documented category and deduction per rule, emit a rule at most once per run for scoring, and clamp category and total scores to their valid ranges. Offer an automatic fix only when the result is deterministic and safe.

## Storage and importer changes

Version all persisted data and add a tested migration when the schema changes. Parsing failures must return a friendly error instead of crashing. Inference must be staged for user review. Imported files, ZIP generation, downloads, and clipboard operations stay in the browser and occur only through explicit user workflows.

## Verification expectations

- Domain behavior: add or update unit tests.
- Components and interaction: add or update Testing Library tests.
- User-visible workflows: add or update Playwright coverage.
- UI changes: verify English and Chinese, both themes, keyboard focus, reduced motion, and a phone viewport.
- Rule changes: verify score deduplication and category bounds.
- Documentation changes: keep English and Chinese README facts aligned.

Do not bypass checks or weaken coverage thresholds to make a change pass.

## Commits and pull requests

Keep commits focused and use an imperative subject; Conventional Commit prefixes are encouraged. Pull requests should explain user impact, privacy and security implications, compatibility boundaries, tests, and documentation. Include real screenshots from the built application for visible interface changes.
