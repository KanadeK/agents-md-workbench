# Privacy

AGENTS.md Workbench is designed so project guidance and imported project metadata remain in the browser.

## Data the application processes

The application can process:

- Text entered into Composer or Linter
- Locally selected or dropped AGENTS.md and supported manifest or lock files
- Scope Map directory names and guidance
- Interface language, output language, theme, and workspace settings

Processing is performed by browser-side JavaScript. The application has no backend, database, account system, AI API, or upload endpoint.

## Local persistence

Draft and preference data can be stored in versioned localStorage for the site's browser origin. It remains on that device and browser profile until the user:

- Uses the application's clear-local-data control,
- Clears site data in the browser, or
- Uses a browser mode or policy that removes it automatically.

Downloaded Markdown and ZIP files are created after an explicit user action and are saved through the browser's normal download mechanism. Clipboard writes also require an explicit user action and browser permission.

## What the application does not include

- Telemetry or product analytics
- Advertising or behavioral tracking
- Cookies set by the application
- External fonts
- Third-party analytics scripts
- CDN-loaded application scripts or styles
- Automatic network upload of imported files, drafts, lint results, or scope data

External repository links are navigated only when a user activates them.

## Static hosting

When the application is served from GitHub Pages or another static host, the browser must request the application's HTML, JavaScript, CSS, images, and other static files. The hosting provider and network intermediaries can receive ordinary request metadata such as IP address, user agent, requested path, and time according to their own policies. That hosting-layer processing is outside the application and is not used by Workbench for analytics.

A fork or modified deployment can change these properties. Review the source and deployment configuration of the exact instance you use.

## Imported content and Markdown safety

Imported files are treated as untrusted data. Workbench does not run commands found in a file. Markdown preview does not execute raw HTML or scripts and does not use dangerouslySetInnerHTML for user content.

The AG009 secret check is best effort and can miss sensitive values. Avoid importing or pasting live secrets even though content is processed locally.

## Browser and extension boundary

Browser extensions, enterprise policies, developer tools, operating-system features, clipboard managers, and downloaded-file scanners can observe or modify browser activity outside Workbench's control. Private browsing can reduce persistence but does not change the hosting provider's request handling.

## Questions and changes

Privacy-impacting changes should be described in the pull request and reflected in this document before release. General questions may use a repository issue, but an issue must not contain private project content, credentials, or personal information.
