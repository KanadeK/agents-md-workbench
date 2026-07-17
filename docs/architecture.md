# Architecture

AGENTS.md Workbench is a static, local-first React application. The architecture keeps project-guidance content inside the browser, keeps domain behavior testable without UI dependencies, and makes product-specific heuristics distinguishable from external tool behavior.

## Goals

- Compose, lint, and visualize guidance without a backend or account.
- Keep generation, parsing, scoring, scope merging, path validation, ZIP construction, and storage migration deterministic.
- Treat imported files and Markdown as untrusted data.
- Support English and Simplified Chinese without coupling interface language to generated-document language.
- Build under the GitHub Pages subpath **/agents-md-workbench/**.
- Preserve accessible keyboard, theme, motion, and responsive behavior.

## Non-goals

- Executing commands found in a guidance file
- Sending content to an AI API or any application server
- Defining an official AGENTS.md schema or certification
- Claiming universal nested-file semantics across coding agents
- Providing server-side routing, hosted storage, collaboration, or synchronization

## Runtime and trust boundary

The production artifact is the Vite **dist** directory: HTML, JavaScript, CSS, images, and other static assets. There is no server-side application logic.

```mermaid
flowchart LR
    U["User input and local files"] --> B["Browser File API and UI state"]
    B --> D["Pure domain functions"]
    D --> V["Rendered preview and findings"]
    D --> O["Explicit clipboard, Markdown, or ZIP output"]
    B <--> S["Versioned localStorage"]
    H["Static host"] --> A["Application assets"]
    A --> B
```

The static host serves application assets and can process ordinary request metadata under its own policy. User-authored content does not have an application network destination.

## Module boundaries

| Path                   | Responsibility                                                                                                | Must not own                             |
| ---------------------- | ------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| src/app                | Application shell, workspace selection, top-level shortcuts, and global providers                             | Parsing or scoring algorithms            |
| src/components         | Reusable visual and interaction primitives                                                                    | Feature-specific domain state            |
| src/features/composer  | Form state, template selection, import review, preview, copy, and download flow                               | Manifest parsing details                 |
| src/features/linter    | Editor state, score presentation, severity filters, source navigation, and safe-fix confirmation              | Rule detection or score arithmetic       |
| src/features/scope-map | Tree editing, selected-scope presentation, inherited preview, conflicts, and export flow                      | Path or merge algorithms                 |
| src/lib/agents         | Markdown generation, lint rules, scoring, scope merge, conflict detection, path validation, and export models | React components or browser presentation |
| src/lib/importers      | Safe local parsing and proposed inference results                                                             | Applying values to UI state              |
| src/lib/storage        | Versioned persistence schema, validation, migration, and clearing                                             | Feature rendering                        |
| src/data/templates     | Immutable bilingual template data                                                                             | User drafts                              |
| src/i18n               | Interface messages and locale helpers                                                                         | Generated-document content state         |
| src/styles             | Design tokens, themes, focus states, responsive rules, and motion preferences                                 | Domain behavior                          |
| src/test and e2e       | Fixtures, unit/component coverage, and complete browser workflows                                             | Production logic                         |

Dependencies should point from feature UI toward domain modules. Domain modules must not import React or feature components.

## Composer flow

1. A built-in template or versioned local draft initializes structured fields.
2. A pure generator receives normalized fields and an output-language choice.
3. Empty fields are omitted, and remaining values become direct, executable Markdown sections.
4. The feature renders the returned Markdown and exposes explicit copy or download actions.
5. Draft changes are persisted through the storage boundary.

Interface locale and generated-document language are separate state values. Switching the UI language must not rewrite the user's selected output language or content.

### Import and inference

Local files enter through the browser File API. The importer selects a parser by supported filename:

- package.json
- package-lock.json
- pnpm-lock.yaml
- yarn.lock
- pyproject.toml
- Cargo.toml
- go.mod
- project.godot
- AGENTS.md for continued editing

Each parser returns a result envelope containing proposed values, source evidence, warnings, and a friendly error when parsing fails. It does not mutate Composer state. The UI displays the proposal and lets the user choose what to apply, preventing silent replacement of existing values.

Package scripts are data, not commands to execute. Importers never evaluate JavaScript, invoke a package manager, or access paths named by imported content.

## Markdown rendering

The preview uses **react-markdown** with **remark-gfm** for common Markdown and GitHub Flavored Markdown.

Security invariants:

- Do not enable raw-HTML parsing.
- Do not use dangerouslySetInnerHTML for user-authored content.
- Treat scripts, event-handler attributes, data URLs, and unsafe protocols as inert text or blocked links.
- Override or disable media elements that would automatically request a remote user-supplied URL.
- Give long words, links, tables, and code blocks bounded overflow styles.
- Opening an allowed external link requires an explicit user action.

These controls prevent execution and avoid turning a preview into an implicit content-upload or tracking path. Rendering safety is covered by component and end-to-end tests with adversarial Markdown.

## Linter and score model

The linter is a pure pipeline:

```mermaid
flowchart LR
    M["Markdown text and optional scope context"] --> P["Line and Markdown structure analysis"]
    P --> R["AG001–AG018 detectors"]
    R --> F["Normalized findings"]
    F --> Q["Deduplicate rule IDs for scoring"]
    Q --> C["Clamp category scores"]
    C --> T["0–100 total"]
```

A finding includes:

- Stable rule ID
- Severity and category
- One documented deduction
- Human-readable explanation
- Source line or contextual location when available
- Suggested remediation
- Optional safe-fix descriptor

Detection can report representative location data for repeated text, while scoring subtracts a rule only once. Category maxima are Completeness 45, Safety 25, Clarity 20, and Maintainability 10. Scores are clamped before they are summed.

Automatic fixes are limited to transformations whose result is deterministic and does not invent a project command or policy. The UI presents the proposed change and recalculates the complete result after application.

[rules.md](rules.md) is the normative Workbench rule and deduction reference. A code change to a rule must update that document and positive and negative tests together.

## Scope Map model

Scope paths are canonical, slash-separated, relative directory paths. Validation occurs before a node is inserted, renamed, moved, merged, or exported.

The validator rejects:

- An empty path
- Unix, Windows drive-letter, or network absolute paths
- A path containing a parent-traversal segment
- A path that normalizes outside the logical project root
- A duplicate effective guidance target in one directory

User-visible paths never become operating-system paths. They are logical ZIP entry and scope identifiers.

### Portable mode

Portable mode emits AGENTS.md at the project root and selected child directories. It visualizes parent-to-child composition as a planning aid, while clearly warning that coding agents can implement nested discovery differently. It does not claim universal merge behavior.

### Codex mode

Codex mode models these Codex-specific project-guidance rules:

1. Discover guidance from the project root toward the current working directory.
2. Select at most one file per directory.
3. In a directory, AGENTS.override.md takes precedence over AGENTS.md.
4. Combine selected files in root-to-current-directory order.
5. When instructions conflict, guidance closer to the current directory takes priority.
6. Show the default 32 KiB **project_doc_max_bytes** compatibility boundary for combined project guidance.

The 32 KiB value, override filename, discovery order, and precedence are Codex behavior, not requirements of the open AGENTS.md format.

Upstream background is available from the [AGENTS.md overview](https://agents.md/), the [open format repository](https://github.com/agentsmd/agents.md), and the [Codex AGENTS.md guidance](https://learn.chatgpt.com/docs/agent-configuration/agents-md.md).

### Conflict analysis

Conflict detection compares normalized, deterministic instruction pairs across the effective ancestor chain. It reports the parent source, child source, conflicting action, and which scoped instruction is nearer. It does not attempt semantic equivalence through an AI service.

## ZIP export

The export model is created from validated logical paths and passed to JSZip. Every entry is checked again at the serialization boundary.

- Entries are relative.
- No entry contains parent traversal.
- A directory has at most one effective guidance file per selected mode.
- UTF-8 Markdown content is written without execution or parsing side effects.
- The browser creates the archive only after an explicit export action.

JSZip is dual-licensed; this project uses its MIT license option.

## Persistence

Persistent data uses a versioned localStorage envelope. The storage module:

1. Reads unknown data defensively.
2. Validates the version and expected field shapes.
3. Applies pure, ordered migrations.
4. Falls back to a safe initial state when data is malformed or from an unsupported future version.
5. Writes the current schema.
6. Exposes a complete clear-local-data operation.

Components do not read or write localStorage directly. Migration tests cover older, current, malformed, and unknown-future data.

## Interface state and accessibility

- Theme supports system preference plus explicit light and dark choices.
- Locale state controls UI strings; output-language state controls generated content.
- Workspace state selects Composer, Linter, or Scope Map without server routes.
- Keyboard shortcuts are handled centrally and do not fire while an incompatible control owns the gesture.
- Focus remains visible after mouse, keyboard, validation, and finding-navigation actions.
- Errors include text or icons in addition to color.
- Layouts switch from panes to a vertical mobile flow and prevent horizontal page overflow.
- Motion is reduced or removed when the user requests reduced motion.

## Testing strategy

### Unit tests

Pure tests cover generation, empty-section omission, import inference, parser errors, every linter rule's positive and negative cases, score bounds and deduplication, parent/child merging, Codex override selection, path validation, ZIP entries, and storage migration.

### Component tests

Testing Library covers bilingual UI behavior, theme switching, import-review interaction, findings navigation and filtering, local data clearing, and inert Markdown XSS input.

### End-to-end tests

Playwright covers the complete user workflows in a Chromium browser, including download, copy, manifest import, safe fixes, scope inheritance, ZIP export, persistence, language and theme changes, and a phone viewport without horizontal overflow.

The coverage thresholds configured for domain modules are 85% statements, 80% branches, 85% functions, and 85% lines.

## Build, CI, and Pages

**npm run check** runs lint, format checking, strict type checking, coverage, and the production build. **npm run verify** is a compatibility alias for the same complete local gate. The CI workflow also installs the Playwright Chromium browser and runs the end-to-end suite.

GitHub Actions use Node.js 22, least-privilege permissions, branch-aware concurrency, npm's lockfile install, and full immutable commit SHAs with readable version comments.

The Pages workflow:

1. Runs only for **main** or manual dispatch.
2. Builds with the **/agents-md-workbench/** base.
3. Uploads **dist** as the Pages artifact.
4. Gives deployment-only permissions to the deploy job.

The application uses workspace state rather than browser routes, so a refresh at the repository base path does not require a server fallback.

## Change review checklist

Before accepting an architectural change, confirm:

- Does it keep user content inside the browser?
- Is domain behavior still available as a pure function?
- Is imported input treated as untrusted data?
- Are Workbench heuristics and Codex compatibility labeled accurately?
- Does persistence remain versioned and clearable?
- Are both languages, themes, keyboard use, and mobile layout covered?
- Are relevant unit, component, end-to-end, rule, privacy, and architecture docs updated?
