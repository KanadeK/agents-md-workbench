# Launch kit

This file contains publication-ready copy and a manual checklist for the v0.1.0 launch. Building or running the application does not itself create a remote repository, publish a release, post to a community, or deploy GitHub Pages.

Before using any copy below, confirm that the repository is public, the v0.1.0 tag points to the reviewed commit, CI is green, the Pages demo is reachable, and the screenshots match that build.

## GitHub About

**Description**

Build, lint, and visualize AGENTS.md files locally in your browser.

**Website**

https://kanadek.github.io/agents-md-workbench/

**Topics**

- agents-md
- coding-agents
- codex
- ai-coding
- developer-tools
- local-first
- react
- typescript
- github-pages

## v0.1.0 GitHub Release

**Title**

AGENTS.md Workbench v0.1.0

**Body**

AGENTS.md Workbench helps developers create actionable project guidance, review existing AGENTS.md files with transparent heuristics, and understand guidance across nested directories. Everything runs locally in the browser.

### Highlights

- **Composer:** Generate English or Simplified Chinese AGENTS.md from a structured form, eight practical templates, or an imported file.
- **Reviewable inference:** Read supported manifests and lockfiles locally, then preview proposed stack, package-manager, and command values before applying them.
- **Linter:** Inspect AG001–AG018 with a 0–100 score, Completeness / Safety / Clarity / Maintainability breakdowns, locations, explanations, suggestions, and deterministic safe fixes where appropriate.
- **Scope Map:** Build root and nested guidance, preview inheritance and conflicts across the
  effective ancestor chain, model portable or Codex-specific behavior, and export a
  structure-preserving ZIP.
- **Developer-tool UI:** English and Simplified Chinese interface, system/light/dark themes, keyboard shortcuts, responsive layouts, and accessible interaction states.
- **Local-first privacy:** No backend, AI API, account, telemetry, analytics, cookie, external font, or content upload.

### Important boundaries

AGENTS.md is ordinary Markdown and has no mandatory section schema. The Workbench score is an engineering heuristic, not official certification.

AGENTS.override.md selection, root-to-current-working-directory discovery, nearer-file precedence, and the default 32 KiB project_doc_max_bytes value are shown only as Codex compatibility behavior. Other coding agents can implement nested guidance differently.

Secret detection is best effort and cannot guarantee that every sensitive value will be found.

### Try it

- Demo: https://kanadek.github.io/agents-md-workbench/
- Source and documentation: https://github.com/KanadeK/agents-md-workbench

### Run locally

```bash
git clone https://github.com/KanadeK/agents-md-workbench.git
cd agents-md-workbench
npm ci
npm run dev
```

Node.js 22 and npm are required.

Please report security-sensitive issues through the private process in SECURITY.md rather than a public issue.

## Chinese launch post

**Title**

开源：AGENTS.md Workbench，在浏览器本地生成、检查并可视化 AGENTS.md

**Body**

我做了一个本地优先的开发者工具 AGENTS.md Workbench：

- 用结构化表单生成英文或简体中文 AGENTS.md
- 从 package.json、锁文件和常见项目清单中推断配置，先预览、再应用
- 用 AG001–AG018 检查缺项、模糊表达、直接冲突、危险命令和疑似秘密
- 透明展示 0–100 总分和 Completeness / Safety / Clarity / Maintainability 分类扣分
- 为根目录和子目录建立 Scope Map，查看继承结果与有效祖先链上的冲突
- 支持 Portable mode 与明确标注的 Codex mode，并按目录结构导出 ZIP

所有生成、解析、检查、评分和导出都在浏览器本地完成。项目没有后端、AI API、账号、遥测、广告、Cookie、第三方分析或文件上传。

需要特别说明：AGENTS.md 是普通 Markdown，没有强制章节 Schema；Workbench 评分只是工程建议，不是官方认证。AGENTS.override.md、从根目录到当前工作目录的合并顺序、近处优先和默认 32 KiB 限制都只作为 Codex 兼容性行为展示。秘密检测也只能尽力而为。

在线体验：https://kanadek.github.io/agents-md-workbench/

源码：https://github.com/KanadeK/agents-md-workbench

欢迎反馈真实使用中的误报、目录继承场景和无障碍问题。

## English launch post

**Title**

Open source: AGENTS.md Workbench — compose, lint, and map project guidance locally

**Body**

I built AGENTS.md Workbench, a local-first browser tool for project guidance:

- Compose English or Simplified Chinese AGENTS.md from structured fields and practical templates.
- Import supported manifests and lockfiles, then review inferred values before applying them.
- Run transparent AG001–AG018 checks for missing guidance, ambiguity, direct conflicts, risky commands, and possible secrets.
- See a 0–100 score with Completeness, Safety, Clarity, and Maintainability deductions.
- Build a root and nested Scope Map, inspect inherited guidance and conflicts across the effective
  ancestor chain, and export the directory structure as a ZIP.
- Use portable behavior or clearly labeled Codex compatibility behavior.

Composing, parsing, linting, scoring, and export all happen in the browser. There is no backend, AI API, account, telemetry, advertising, cookie, analytics, or content upload.

AGENTS.md is ordinary Markdown without a mandatory section schema, so the score is a Workbench engineering heuristic rather than official certification. Codex override, discovery order, nearer-file priority, and the default 32 KiB guidance limit are labeled as Codex-specific. Secret detection is best effort.

Demo: https://kanadek.github.io/agents-md-workbench/

Source: https://github.com/KanadeK/agents-md-workbench

Feedback on real-world false positives, nested repository layouts, and accessibility is especially welcome.

## V2EX template

**节点建议**

分享创造

**标题**

[开源] AGENTS.md Workbench：本地生成、检查和可视化 AGENTS.md

**正文**

最近把自己整理 AGENTS.md 的流程做成了一个纯前端工具，主要解决三个问题：

1. 不想从空白文档开始：Composer 用结构化表单和八套中英文模板生成可执行的 Markdown。
2. 不知道现有文件缺什么：Linter 用 AG001–AG018 做确定性检查，展示四类分数、扣分、位置和建议。
3. 多目录规则容易混乱：Scope Map 展示根目录与子目录的继承结果、祖先链冲突，并可按原结构导出 ZIP。

导入 package.json、锁文件、pyproject.toml、Cargo.toml、go.mod 或 project.godot 后，推断结果只会先展示，不会静默覆盖表单。所有文件解析、草稿、检查和 ZIP 生成都留在浏览器本地；没有后端、AI API、账号、遥测和文件上传。

边界也写得比较明确：

- AGENTS.md 没有强制章节 Schema，评分不是官方认证。
- Portable mode 不假设所有代理都有相同的嵌套语义。
- override、根目录到 cwd 的合并、近处优先和默认 32 KiB 是 Codex 专属兼容提示。
- 秘密检测只能尽力而为。

体验：https://kanadek.github.io/agents-md-workbench/

源码：https://github.com/KanadeK/agents-md-workbench

项目使用 React、TypeScript、Vite、Vitest 和 Playwright，MIT License。欢迎指出误报、交互问题和真实多目录案例。

## Reddit template

**Suggested communities**

Use only a community whose rules allow open-source project sharing, such as an appropriate web development, developer tools, or coding-agent community. Read its current rules before posting.

**Title**

I built a local-first AGENTS.md composer, linter, and scope visualizer

**Body**

I have been working on AGENTS.md Workbench, an MIT-licensed browser tool for writing and reviewing project guidance.

It has three workspaces:

- Composer generates English or Simplified Chinese Markdown from structured fields and templates. Supported local manifests can propose stack and command values, but nothing is applied until the user reviews it.
- Linter runs 18 deterministic rules and explains every category deduction, location, and suggestion. Safe fixes are limited to deterministic cases.
- Scope Map models root and nested guidance, inherited content, ancestor-chain conflicts, portable
  AGENTS.md export, and clearly labeled Codex-specific override behavior.

The privacy constraint shaped the implementation: no backend, AI call, account, telemetry, analytics, cookie, CDN script, or content upload. Drafts use versioned localStorage and can be cleared in the UI.

The score is not an official AGENTS.md validator. AGENTS.md has no mandatory section schema, and nested behavior varies by tool. Codex-specific discovery, precedence, and its default 32 KiB project-guidance limit are labeled separately. The possible-secret rule is best effort.

Demo: https://kanadek.github.io/agents-md-workbench/

Repository: https://github.com/KanadeK/agents-md-workbench

I would value concrete examples of false positives, nested repository structures that are hard to describe, and accessibility issues.

**Disclosure**

I am the project author. The project is open source under MIT and has no paid product or data collection.

## Hacker News Show HN template

**Title**

Show HN: AGENTS.md Workbench – Local composer, linter, and scope map

**Body**

AGENTS.md Workbench is a static browser tool for creating and reviewing project guidance for coding agents.

It combines a structured bilingual Composer, an explainable AG001–AG018 Linter, and a Scope Map for root and nested guidance. Local project manifests can propose commands and stack information, but the user reviews values before they are applied. Scope trees can be exported as ZIP files.

The application has no backend, account, AI API, telemetry, analytics, cookie, or upload path. Imported content, linting, scoring, local drafts, and archive generation stay in the browser.

The format boundary is deliberate: AGENTS.md is ordinary Markdown without a required schema, so the 0–100 score is a project heuristic rather than official validation. Portable mode does not assume universal nesting behavior. Codex-specific override selection, root-to-cwd composition, nearer-file precedence, and the default 32 KiB limit are labeled separately. Secret detection is best effort.

Demo: https://kanadek.github.io/agents-md-workbench/

Code: https://github.com/KanadeK/agents-md-workbench

I would appreciate feedback on whether the deterministic rules are useful without becoming prescriptive, and on how the scope visualization fits real monorepos.

## Manual publication checklist

1. Review the final commit and confirm the working tree contains no credentials, caches, test reports, or temporary files.
2. Run the complete local checks and Playwright suite in a clean environment.
3. Confirm **docs/screenshot.png**, **docs/mobile-screenshot.png**, and the 1280 × 640 **docs/social-preview.png** came from the reviewed build.
4. Create the public repository and push the reviewed branch.
5. Enable GitHub private vulnerability reporting and Pages with GitHub Actions as the source.
6. Confirm CI, then run the Pages workflow and verify the demo URL.
7. Set the About description, website, topics, and social preview.
8. Create and push the v0.1.0 tag from the reviewed commit.
9. Publish the prepared GitHub Release.
10. Post only to communities whose current rules permit the content, and respond transparently as the project author.
