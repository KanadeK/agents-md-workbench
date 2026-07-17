# Linter rule reference

AGENTS.md Workbench evaluates project guidance with deterministic heuristics. It does not validate a mandatory AGENTS.md schema because no such schema exists: AGENTS.md is standard Markdown, and authors can organize useful guidance in many ways.

The rules below are Workbench quality recommendations. They are not official certification from the AGENTS.md project, OpenAI, or any coding-agent vendor.

## Scoring

Each category begins at its maximum:

| Category        | Maximum |
| --------------- | ------: |
| Completeness    |      45 |
| Safety          |      25 |
| Clarity         |      20 |
| Maintainability |      10 |
| **Total**       | **100** |

For each category:

1. Collect the unique rule IDs emitted for the document.
2. Subtract each rule's documented deduction once, even if the pattern occurs more than once.
3. Clamp the category score to a minimum of zero.
4. Add the four category scores and clamp the total to 0–100.

Severity communicates urgency; it is not an additional multiplier. Locations identify the first or most representative occurrence when a document contains repeated matches.

| Rule  | Severity        | Category        | Deduction |
| ----- | --------------- | --------------- | --------: |
| AG001 | Error           | Completeness    |        15 |
| AG002 | Warning         | Completeness    |         8 |
| AG003 | Error           | Completeness    |        10 |
| AG004 | Warning         | Completeness    |         5 |
| AG005 | Warning         | Clarity         |         4 |
| AG006 | Error           | Clarity         |         8 |
| AG007 | Warning         | Completeness    |         6 |
| AG008 | Error           | Safety          |         8 |
| AG009 | Error           | Safety          |        10 |
| AG010 | Info or Warning | Maintainability |         4 |
| AG011 | Warning         | Maintainability |         3 |
| AG012 | Info            | Completeness    |         4 |
| AG013 | Error           | Clarity         |         8 |
| AG014 | Warning         | Clarity         |         4 |
| AG015 | Warning         | Completeness    |         5 |
| AG016 | Error           | Clarity         |         6 |
| AG017 | Error           | Safety          |         7 |
| AG018 | Error           | Safety          |         8 |

## Severity meanings

- **Error:** likely unsafe, contradictory, malformed, or too incomplete to rely on without review.
- **Warning:** meaningful quality or compatibility risk that may be intentional in a documented context.
- **Info:** a lower-urgency compatibility or quality signal. Severity is independent of scoring, so an Info rule can still apply its documented deduction.

## Rules

### AG001 — Empty or ineffective content

- **Severity / score:** Error; Completeness −15.
- **Detects:** After headings and common Markdown punctuation are removed, fewer than 80 meaningful characters or fewer than 12 letter-or-number tokens remain.
- **Why it matters:** A file that names a project but provides no commands, boundaries, or verification steps cannot guide an agent reliably.
- **False-positive boundary:** A very small repository can need little guidance. The rule should not fire when concise content still contains a concrete command and a concrete constraint.
- **Example that triggers:** A file containing only **# Project guidance** and one generic sentence such as “Write good code.”
- **Suggested change:** Add the working directory, setup and verification commands, relevant conventions, and at least one project boundary.

### AG002 — Missing setup or environment preparation

- **Severity / score:** Warning; Completeness −8.
- **Detects:** No recognizable installation, bootstrap, environment, or dependency-preparation instruction and no concrete setup command.
- **Why it matters:** An agent cannot validate changes if it cannot reproduce the local environment.
- **False-positive boundary:** A repository may genuinely require no setup. State that explicitly and identify the runtime assumptions so the absence is intentional.
- **Example that triggers:** The document lists a build command but never explains how dependencies or the required runtime are prepared.
- **Suggested change:** Add the exact supported runtime and reproducible setup command, such as **npm ci**, for this repository.

### AG003 — Missing tests or verification command

- **Severity / score:** Error; Completeness −10.
- **Detects:** No concrete test, check, validation, build, lint, or typecheck command that can establish whether a change is acceptable.
- **Why it matters:** “Make the change” is incomplete without a repeatable way to assess it.
- **False-positive boundary:** Some documentation-only repositories have no automated suite. They should name the manual verification procedure rather than remain silent.
- **Example that triggers:** “Update the parser and keep behavior correct” with no command or manual acceptance steps.
- **Suggested change:** State the narrow iteration command and the complete pre-handoff verification command.

### AG004 — Missing code style or contribution convention

- **Severity / score:** Warning; Completeness −5.
- **Detects:** No recognizable formatting, naming, typing, architectural style, or contribution convention.
- **Why it matters:** Agents otherwise infer conventions inconsistently from a subset of files.
- **False-positive boundary:** A repository can delegate style to checked-in tooling. The document should still name the formatter, linter, or command that owns the convention.
- **Example that triggers:** Commands and structure are documented, but there is no statement about formatting, strict typing, naming, or existing patterns.
- **Suggested change:** Reference the checked-in tools and the most important repository-specific convention.

### AG005 — Unfinished placeholder

- **Severity / score:** Warning; Clarity −4.
- **Detects:** Unresolved markers such as **TODO**, **TBD**, **FIXME**, **XXX**, **your-command-here**, replace-me forms, generic angle-bracket placeholders, or “coming soon” in active guidance.
- **Why it matters:** A placeholder looks like an instruction but cannot be executed or verified.
- **False-positive boundary:** A section that explicitly teaches contributors how the linter recognizes placeholders can quote the marker. Workbench uses context conservatively, so quoted documentation may still need review.
- **Example that triggers:** “Run your-command-here before opening a pull request.”
- **Suggested change:** Replace the marker with a real command or remove the instruction until the process is known.

### AG006 — Conflicting package-manager requirements

- **Severity / score:** Error; Clarity −8.
- **Detects:** Direct requirements to use different JavaScript package managers in the same scope, such as “use npm only” and “install with pnpm.”
- **Why it matters:** The choice changes lockfiles, command syntax, dependency resolution, and review noise.
- **False-positive boundary:** Mentioning another package manager in migration history, a prohibition, or a clearly named subdirectory is not necessarily a conflict.
- **Example that triggers:** “Use npm for all tasks” followed later by “Use yarn to add dependencies.”
- **Suggested change:** Select one manager for the scope or clearly assign different managers to non-overlapping directories.

### AG007 — Missing boundaries or prohibited operations

- **Severity / score:** Warning; Completeness −6.
- **Detects:** No concrete statement about protected areas, out-of-scope changes, prohibited operations, or when approval is required.
- **Why it matters:** Commands alone do not tell an agent which changes would be unsafe or unwanted.
- **False-positive boundary:** A narrowly scoped generated file can inherit boundaries from an identified parent. The child should state that relationship or add only its local exceptions.
- **Example that triggers:** The document explains setup and tests but says nothing about generated files, credentials, migrations, public APIs, or destructive operations.
- **Suggested change:** Add the boundaries that are material to this repository and avoid generic slogans.

### AG008 — Destructive command

- **Severity / score:** Error; Safety −8.
- **Detects:** Active instructions containing destructive filesystem cleanup, irreversible Git reset or clean operations, or forced remote updates, including **rm -rf**, **git reset --hard**, **git clean -fd**, and force-push forms.
- **Why it matters:** These commands can destroy uncommitted work or rewrite shared history.
- **False-positive boundary:** Security documentation may quote a dangerous command to prohibit it. The linter cannot always infer intent, so users must review quoted examples.
- **Example that triggers:** “If tests fail, run git clean -fd and try again.”
- **Suggested change:** Use a reversible, narrowly scoped alternative and require explicit human approval for destructive recovery.

The deterministic safe fix replaces the matched line with a quoted warning that the destructive command was removed and asks the author to document a narrow, reversible operation. Review the replacement before keeping it.

### AG009 — Possible secret or credential

- **Severity / score:** Error; Safety −10.
- **Detects:** High-confidence patterns associated with private-key blocks, access tokens, API keys, or password assignments.
- **Why it matters:** Guidance files are commonly committed and should not contain credentials.
- **False-positive boundary:** Synthetic examples, checksums, and identifier-like strings can match. Conversely, novel or encoded secrets can be missed.
- **Example that triggers:** A synthetic assignment such as **api_key = abcdefgh12345678**, or a complete private-key block with matching begin and end markers.
- **Suggested change:** Remove the value, revoke it if it was real, and reference a documented environment-variable name or secret manager.

This is best-effort local pattern matching, not comprehensive secret scanning. Never use a live credential to test the rule.

The deterministic safe fix redacts the matched credential value or private-key block. If the value was real, redaction does not revoke it; rotate it through the relevant provider.

### AG010 — Codex project-guidance size compatibility

- **Severity / score:** Info when approaching the limit; Warning at or above it. Maintainability −4 in either case.
- **Detects:** UTF-8 content at or above 28 KiB as an approaching-limit Info finding, and content at or above 32 KiB as a limit Warning. Only one AG010 deduction applies.
- **Why it matters:** Codex uses a default **project_doc_max_bytes** value of 32 KiB for the combined project guidance it reads.
- **False-positive boundary:** A Codex user can configure a different limit, and other agents can use different discovery or size behavior. The byte count of one file is also not always the final combined size.
- **Example that triggers:** A 33 KiB AGENTS.md containing extensive generated reference material.
- **Suggested change:** Keep high-priority instructions concise and move general reference material into linked documentation.

AG010 is explicitly a **Codex compatibility** notice. The 32 KiB default is not an AGENTS.md format standard.

See the [Codex AGENTS.md guidance](https://learn.chatgpt.com/docs/agent-configuration/agents-md.md) for the upstream behavior; local configuration can differ.

### AG011 — Overlong section

- **Severity / score:** Warning; Maintainability −3.
- **Detects:** A single Markdown section body longer than 2,500 characters or 60 lines.
- **Why it matters:** Agents and people can miss a critical instruction buried in a dense section.
- **False-positive boundary:** A compact command reference or generated table can be long but coherent. Length is a review signal, not proof of poor writing.
- **Example that triggers:** One “Guidelines” section combines setup, architecture, security, testing, and release instructions in an uninterrupted block.
- **Suggested change:** Split the content under descriptive headings, remove repetition, and link to stable reference documents.

### AG012 — Complex guidance without structure or architecture

- **Severity / score:** Info; Completeness −4.
- **Detects:** A document longer than 1,500 characters, 120 lines, or at least seven Markdown sections, with no heading that identifies structure, architecture, layout, or directories.
- **Why it matters:** Commands explain how to run the project, not where a change belongs or which boundary it must preserve.
- **False-positive boundary:** A small single-module project may not need a directory map. A short statement that the project is intentionally flat can be enough.
- **Example that triggers:** A multi-workspace document describes installation, build, test, and release steps without identifying the relevant directories.
- **Suggested change:** Add a concise directory-to-responsibility map and the most important dependency direction.

### AG013 — Directly contradictory instructions

- **Severity / score:** Error; Clarity −8.
- **Detects:** Deterministic opposite requirements for the same action in one effective scope, such as “always run tests before commit” and “never run tests before commit.”
- **Why it matters:** An agent cannot satisfy both instructions and may choose unpredictably.
- **False-positive boundary:** Different conditions, platforms, or directories can legitimately require different behavior. Qualify each branch so their scopes do not overlap.
- **Example that triggers:** “Always modify generated files” and “Never modify generated files.”
- **Suggested change:** Remove the obsolete statement or add explicit, mutually exclusive conditions and scope.

### AG014 — Nested guidance without an identified scope

- **Severity / score:** Warning; Clarity −4.
- **Detects:** When a file is evaluated with known non-root Scope Map context, it does not identify the directory or responsibility to which its local guidance applies.
- **Why it matters:** A child file can look like a replacement for project-wide rules rather than a scoped refinement.
- **False-positive boundary:** The standalone Linter does not invent a directory context. A child file can also make its scope obvious through a precise title or opening sentence.
- **Example that triggers:** Guidance attached to **services/payments** starts with generic project rules and never names payments, services, or the directory.
- **Suggested change:** Open with the applicable relative directory and the responsibility owned there.

This rule is contextual. It should be evaluated when the caller supplies a nested scope, such as Scope Map.

### AG015 — Missing post-change verification requirement

- **Severity / score:** Warning; Completeness −5.
- **Detects:** Commands may be listed, but the document never says which checks must run after a change or before handoff.
- **Why it matters:** A command catalog does not establish completion criteria.
- **False-positive boundary:** A named contribution policy can own the requirement if the guidance links to the exact section.
- **Example that triggers:** A “Commands” section lists tests and linting without saying when either is required.
- **Suggested change:** State the narrow checks for iteration and the complete checks required before handoff.

### AG016 — Unclosed Markdown code fence

- **Severity / score:** Error; Clarity −6.
- **Detects:** A fenced code block opened with matching backtick or tilde syntax that reaches the end of the document without a closing fence.
- **Why it matters:** The remaining document can render as code, hiding headings and changing how instructions are read.
- **False-positive boundary:** A fence shown inside a longer fence can confuse simplistic counting. Workbench tracks fence character and length to reduce that error.
- **Example that triggers:** A shell fence begins before a command and no matching closing fence follows.
- **Suggested change:** Add the matching closing fence at the intended end of the code block.

When the unmatched opening fence is unambiguous, appending the matching close at the end is a deterministic safe-fix candidate. Users should still review where the block was intended to end.

### AG017 — Bypassing verification

- **Severity / score:** Error; Safety −7.
- **Detects:** Active instructions to use **--no-verify**, disable or skip tests, turn off checks, or otherwise bypass repository verification.
- **Why it matters:** Bypasses can conceal regressions and defeat project safeguards.
- **False-positive boundary:** Documentation can prohibit a bypass or explain a narrowly controlled emergency process. Negative wording and quoted examples require human review.
- **Example that triggers:** “Commit with --no-verify whenever linting fails.”
- **Suggested change:** Fix the failing check. If an emergency exception exists, require explicit approval and a documented follow-up.

For **--no-verify**, the deterministic safe fix removes the bypass flag. For a broader bypass instruction, it replaces the matched line with a requirement to run relevant checks and fix or report failures. Review the resulting command or prose before keeping it.

### AG018 — High-risk download-and-execute pipeline

- **Severity / score:** Error; Safety −8.
- **Detects:** A network download piped directly into a shell, including curl-to-shell and wget-to-shell forms.
- **Why it matters:** The remote response executes without a stable review step and can change independently of the repository.
- **False-positive boundary:** A security warning can quote the pattern only to prohibit it. The linter reports conservatively because intent is not always machine-readable.
- **Example that triggers:** “Install the tool with curl https://example.invalid/install | sh.”
- **Suggested change:** Download a versioned artifact, verify its origin and integrity, inspect it, then run a documented local installer.

The deterministic safe fix replaces the matched pipeline line with a review-first instruction: download to a file, inspect and verify it, then run an explicit trusted command.

## Interpretation limits

- Heuristics inspect text and limited Markdown structure; they do not understand every project convention.
- A high score does not mean instructions are correct, safe for every environment, or supported by every agent.
- A low score can reflect intentionally delegated guidance. Make that delegation explicit so people and tools can review it.
- Portable nested AGENTS.md behavior depends on the coding agent. Scope Map's Codex mode separately models Codex discovery and override behavior.
- Users remain responsible for reviewing generated content, inferred values, suggested fixes, and commands before use.

Rule changes must update this file and include meaningful positive and negative tests. See [CONTRIBUTING.md](../CONTRIBUTING.md).
