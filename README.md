# AGENTS.md Workbench

[简体中文](README.zh-CN.md)

Build, lint, and visualize AGENTS.md files locally in your browser.

AGENTS.md Workbench is a local-first developer tool for writing actionable project guidance, reviewing an existing file with transparent quality heuristics, and understanding how guidance changes across a directory tree. It has no backend, account system, AI API, analytics, or upload path.

**GitHub Pages demo:** https://kanadek.github.io/agents-md-workbench/

The demo is served from the reviewed **main** branch after the Pages deployment workflow succeeds.

![AGENTS.md Workbench desktop interface](docs/screenshot.png)

## Start in 30 seconds

1. Open the demo, or run the project locally.
2. Choose **Composer**, **Linter**, or **Scope Map**.
3. Load an example or import a local file. Review every inferred value before applying it.
4. Copy or download one AGENTS.md file, or export a scoped directory tree as a ZIP.

For local development:

```bash
npm ci
npm run dev
```

Node.js 22 and npm are required.

## What it does

### Composer

- Generates English or Simplified Chinese Markdown from a structured form.
- Covers setup, commands, project structure, style, architecture, protected areas, prohibited operations, verification, and contribution expectations.
- Omits empty sections and updates the preview as fields change.
- Includes General, Node.js / TypeScript, React / Vite, Python, Go, Rust, Godot, and Monorepo templates.
- Imports an existing AGENTS.md for continued editing.
- Infers a proposed stack, package manager, and scripts from package.json, supported lockfiles, pyproject.toml, Cargo.toml, go.mod, and project.godot.
- Shows inferred values for review instead of silently replacing user input.
- Copies or downloads the generated file and keeps a versioned draft in localStorage.

### Linter

- Reviews pasted, typed, or dropped Markdown in real time.
- Reports a 0–100 score, four category scores, severity counts, rule IDs, locations, explanations, and suggested changes.
- Implements AG001–AG018 for completeness, safety, clarity, and maintainability.
- Offers a safe fix only where the transformation is deterministic.
- Lets users filter findings and jump to the relevant line.

The score is a Workbench heuristic, not an official certification.

| Category        | Maximum |
| --------------- | ------: |
| Completeness    |      45 |
| Safety          |      25 |
| Clarity         |      20 |
| Maintainability |      10 |
| **Total**       | **100** |

Each rule has a documented category and deduction. A rule is deducted at most once per run, and category scores cannot fall below zero. See [the complete rule reference](docs/rules.md).

Secret detection is a best-effort local check. It cannot guarantee that every credential or sensitive value will be found. Do not paste live secrets into any tool.

### Scope Map

- Creates guidance for a project root and nested relative directories.
- Displays the directory tree, each file's scope, inherited guidance, and conflicts across the
  effective ancestor chain.
- Rejects empty, absolute, and parent-traversal paths.
- Supports rename, deletion, directory adjustment, and structure-preserving ZIP export.
- Provides a portable mode that uses AGENTS.md at each selected directory.
- Provides a Codex mode that models AGENTS.md and AGENTS.override.md behavior.

Portable mode intentionally does not claim that every coding agent implements nesting in the same way. Confirm the behavior of the agent you use.

## Format and product boundaries

AGENTS.md is ordinary Markdown used to give coding agents project guidance. The open format does not require a fixed section schema. Workbench recommendations are engineering heuristics, not rules issued by the AGENTS.md project or an official validator.

The following behavior is presented only as **Codex compatibility**:

- Codex discovers project guidance from the project root toward the current working directory.
- At most one instruction file is selected per directory; AGENTS.override.md takes precedence over AGENTS.md in that directory.
- Selected files are combined root-to-current-directory, with guidance closer to the current directory taking priority.
- Codex uses a default project_doc_max_bytes value of 32 KiB for project guidance.

Those discovery, override, precedence, and default-size details are Codex-specific. They are not mandatory behavior for every tool that reads AGENTS.md.

Background references: [AGENTS.md overview](https://agents.md/), [open AGENTS.md repository](https://github.com/agentsmd/agents.md), and [Codex AGENTS.md guidance](https://learn.chatgpt.com/docs/agent-configuration/agents-md.md).

## Privacy and security

All composing, parsing, linting, scoring, scope merging, and ZIP creation happen in the browser.

- No backend or database
- No telemetry, advertising, or third-party analytics
- No cookies
- No external fonts or CDN scripts
- No network upload of imported content
- Drafts stored only in versioned localStorage
- A visible control for clearing local data
- Markdown rendered without executing raw HTML or user scripts

Static hosting can still receive ordinary web-request metadata according to the host's own policies. Read [PRIVACY.md](PRIVACY.md) and [SECURITY.md](SECURITY.md) for the precise boundaries.

## Keyboard shortcuts

| Shortcut             | Action                         |
| -------------------- | ------------------------------ |
| Ctrl/Cmd + S         | Download the current AGENTS.md |
| Ctrl/Cmd + Shift + C | Copy generated Markdown        |
| Ctrl/Cmd + Enter     | Run the linter                 |

## Development

```bash
npm ci
npm run dev
```

Useful commands:

| Command               | Purpose                                                |
| --------------------- | ------------------------------------------------------ |
| npm run dev           | Start the Vite development server                      |
| npm run build         | Create the production build in dist                    |
| npm run preview       | Preview the production build locally                   |
| npm run lint          | Run ESLint                                             |
| npm run format        | Format supported files with Prettier                   |
| npm run format:check  | Check formatting without modifying files               |
| npm run typecheck     | Run TypeScript in strict mode                          |
| npm run test          | Run unit and component tests                           |
| npm run test:coverage | Run tests with enforced coverage thresholds            |
| npm run test:e2e      | Build and run the Playwright suite                     |
| npm run check         | Run lint, format check, typecheck, coverage, and build |
| npm run verify        | Run the same complete local gate as npm run check      |

To install the browser used by the end-to-end suite:

```bash
npx playwright install chromium
npm run test:e2e
```

The Vite production base is **/agents-md-workbench/** for GitHub Pages. The application uses no server-side routes.

See [the architecture guide](docs/architecture.md) for module responsibilities and trust boundaries.

## Project visuals

![AGENTS.md Workbench mobile interface](docs/mobile-screenshot.png)

![AGENTS.md Workbench social preview](docs/social-preview.png)

The files above are captured from the built application. The social preview is 1280 × 640.

## Roadmap

The current direction includes refining deterministic lint rules, expanding safe import inference, improving accessibility and keyboard workflows, and validating behavior against more real-world repository layouts. Roadmap items are directional and have no promised delivery date.

See [ROADMAP.md](ROADMAP.md) for completed scope and future candidates.

## Contributing

Issues and pull requests are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md), follow the [Code of Conduct](CODE_OF_CONDUCT.md), and review the local-first and format-boundary requirements before changing importers, Markdown rendering, scoring, or scope semantics.

Security-sensitive reports should follow [SECURITY.md](SECURITY.md), not a public issue.

## License

AGENTS.md Workbench is available under the [MIT License](LICENSE). Direct dependency notices are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
