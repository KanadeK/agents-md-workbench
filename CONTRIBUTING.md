# Contributing

Thank you for helping improve AGENTS.md Workbench. Contributions should preserve its local-first privacy model, transparent behavior, and clear distinction between open AGENTS.md conventions and tool-specific behavior.

## Before you start

- Read the [Code of Conduct](CODE_OF_CONDUCT.md).
- Search existing issues before opening a new one.
- Use a public issue for ordinary bugs and proposals.
- Follow [SECURITY.md](SECURITY.md) for vulnerabilities or reports containing sensitive material.
- Discuss large features, new dependencies, scoring changes, and storage-schema changes before investing in an implementation.

## Development setup

Requirements:

- Node.js 22
- npm

```bash
npm ci
npm run dev
```

Do not load scripts, fonts, or styles from a CDN. Development and production behavior must not require a backend, account, database, analytics service, or AI API.

## Repository responsibilities

| Area                   | Responsibility                                                 |
| ---------------------- | -------------------------------------------------------------- |
| src/app                | Application shell and workspace coordination                   |
| src/components         | Reusable presentational and interaction components             |
| src/features/composer  | Structured editing and generated Markdown workflow             |
| src/features/linter    | Editor, scores, findings, filters, and safe-fix UI             |
| src/features/scope-map | Directory tree, inheritance, conflicts, and export UI          |
| src/lib/agents         | Pure generation, linting, scoring, merging, and path logic     |
| src/lib/importers      | Local file parsing and proposed inference                      |
| src/lib/storage        | Versioned localStorage schema and migrations                   |
| src/data/templates     | Bilingual built-in templates                                   |
| src/i18n               | Interface translations independent of output language          |
| src/styles             | Tokens, themes, responsive behavior, and accessible states     |
| src/test and e2e       | Fixtures, unit/component tests, and browser flows              |
| docs                   | Architecture, rule reference, screenshots, and launch material |

Keep domain logic independent of React where practical. Components should coordinate pure functions rather than duplicate parsing, scoring, path, merge, or migration behavior.

## Quality checks

Run the complete local gate before opening a pull request:

```bash
npm run check
npx playwright install chromium
npm run test:e2e
```

The coverage gate is enforced for the configured domain modules:

- Statements: 85%
- Branches: 80%
- Functions: 85%
- Lines: 85%

Tests should describe meaningful behavior, including failure and boundary cases. Avoid assertions written only to increase coverage.

## Linter changes

A linter change must include:

1. A stable rule ID and a single, clearly defined category.
2. Severity, deduction, rationale, suggested action, and false-positive boundary.
3. Positive and negative tests.
4. Deduplication so the same rule does not reduce a score more than once per run.
5. A matching update to [docs/rules.md](docs/rules.md).

Do not describe a Workbench rule as an AGENTS.md standard requirement. Codex-only behavior must remain labeled as compatibility guidance.

## Import, rendering, and storage changes

- Parse imported files in the browser and never execute their content.
- Show inferred values before applying them; do not silently overwrite user input.
- Keep raw HTML and scripts inert in Markdown previews.
- Do not use dangerouslySetInnerHTML for user-authored content.
- Validate ZIP entry paths and Scope Map paths before export.
- Version persistent data and provide a tested migration for schema changes.
- Do not store user content anywhere except localStorage selected by this application.

## Style and accessibility

- Use TypeScript strict mode and follow the existing ESLint and Prettier configuration.
- Reuse design tokens and existing components before introducing new patterns.
- Provide visible hover, focus, active, and disabled states.
- Do not convey an error using color alone.
- Verify keyboard operation, reduced-motion behavior, mobile layout, and the absence of horizontal overflow.
- Keep English and Simplified Chinese content complete when changing user-facing text.

## Commits and pull requests

Use focused commits with an imperative subject. Conventional Commit prefixes such as **feat:**, **fix:**, **docs:**, **test:**, and **chore:** are encouraged.

A pull request should:

- Explain the user problem and the chosen behavior.
- Identify privacy, security, compatibility, and accessibility impact.
- Link a relevant issue when one exists.
- Include tests and documentation appropriate to the change.
- Include updated real screenshots for visible UI changes.
- Pass continuous integration without bypassing checks.

By contributing, you agree that your contribution is licensed under the repository's [MIT License](LICENSE).
