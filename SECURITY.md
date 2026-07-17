# Security Policy

AGENTS.md Workbench is a static, local-first browser application. Imported content is untrusted input and must remain data: it must not be executed, uploaded, or silently used to run commands.

## Supported versions

| Version          | Security updates |
| ---------------- | ---------------- |
| 0.1.x            | Supported        |
| Earlier versions | Not supported    |

Only the latest patch in a supported line is expected to receive fixes.

## Report a vulnerability privately

Do not disclose an unpatched vulnerability or sensitive reproduction data in a public issue.

Once the public repository is available, use [GitHub private vulnerability reporting](https://github.com/KanadeK/agents-md-workbench/security/advisories/new) if it is enabled. If that channel is unavailable, contact the repository owner through the contact method shown on the owner's GitHub profile and ask for a private reporting channel.

Include:

- A concise description and potential impact
- Affected version, browser, and operating system
- Minimal reproduction steps or a small redacted test file
- Whether user interaction is required
- A suggested mitigation, if known

Never include a live credential, private repository content, or personal data. Use synthetic values and the smallest safe reproduction.

Maintainers should confirm receipt, reproduce and assess the report, coordinate a fix and disclosure, and credit the reporter if requested. Response and remediation times depend on maintainer availability and issue complexity; this project does not promise a fixed service-level agreement.

## Security-relevant areas

Reports are especially useful for:

- Script or raw-HTML execution from Markdown or imported files
- Unexpected network transmission of user content
- Scope path traversal or unsafe ZIP entries
- Prototype pollution or unsafe parsing of project manifests
- Persistent content that crosses localStorage schema or origin boundaries
- Clipboard or download behavior that differs from a user's explicit action
- Dependency vulnerabilities with a demonstrated impact on the application

Ordinary scoring disagreements, false positives, display bugs, and feature requests can use public issues unless they expose sensitive information.

## Secret detection boundary

The linter's AG009 check is best effort. Pattern matching can miss secrets and can flag harmless examples. It is not a credential scanner, security audit, or substitute for repository secret-scanning controls. Do not test it with a live secret.

## Deployment boundary

The application has no server component. A static host can still process ordinary request metadata under its own security and privacy policies. Repository maintainers are responsible for reviewing dependency updates, workflow permissions, and the contents of the built **dist** directory before deployment.
