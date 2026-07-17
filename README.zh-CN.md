# AGENTS.md Workbench

[English](README.md)

完全在浏览器本地运行的 AGENTS.md 生成、检查与继承关系可视化工具。

AGENTS.md Workbench 面向希望快速写出清晰、可执行、可验证项目指导的开发者。它既能用结构化表单生成文档，也能用透明的启发式规则检查已有文件，还能展示目录层级中的指导继承关系。项目没有后端、账号系统、AI API、分析统计或上传通道。

**GitHub Pages 在线演示：** https://kanadek.github.io/agents-md-workbench/

Pages 部署工作流成功后，该地址会提供已审核 **main** 分支对应的构建。

![AGENTS.md Workbench 桌面端界面](docs/screenshot.png)

## 30 秒上手

1. 打开演示地址，或在本地启动项目。
2. 选择 **生成器**、**质量检查器** 或 **层级工作台**。
3. 载入示例或导入本地文件；自动推断的值会先展示，确认后再应用。
4. 复制或下载单个 AGENTS.md，或把多目录指导按原结构导出为 ZIP。

本地启动：

```bash
npm ci
npm run dev
```

项目要求 Node.js 22 和 npm。

## 功能

### Composer / 生成器

- 通过结构化表单生成英文或简体中文 Markdown。
- 覆盖环境准备、开发命令、目录说明、代码风格、架构边界、禁止修改区域、禁止操作、验证要求和贡献约定。
- 字段变化后实时更新预览，空字段不会产生无意义章节。
- 内置 General、Node.js / TypeScript、React / Vite、Python、Go、Rust、Godot 和 Monorepo 模板。
- 可导入已有 AGENTS.md 后继续编辑。
- 可从 package.json、受支持的锁文件、pyproject.toml、Cargo.toml、go.mod 和 project.godot 推断技术栈、包管理器与脚本。
- 推断结果先交给用户审阅，不会静默覆盖已填写内容。
- 支持复制和下载，草稿仅以带版本的数据结构保存在 localStorage。

### Linter / 质量检查器

- 实时检查粘贴、输入或拖入的 Markdown。
- 给出 0–100 总分、四项分类分数、严重等级数量、规则编号、位置、说明和修改建议。
- 实现 AG001–AG018，覆盖完整性、安全性、清晰度和可维护性。
- 只在转换结果确定且安全时提供一键修复。
- 支持按严重等级筛选，并跳转到对应内容行。

评分是 Workbench 的工程启发式建议，不是官方认证。

| 分类                       |  最高分 |
| -------------------------- | ------: |
| Completeness / 完整性      |      45 |
| Safety / 安全性            |      25 |
| Clarity / 清晰度           |      20 |
| Maintainability / 可维护性 |      10 |
| **总分**                   | **100** |

每条规则都有明确分类和扣分值。同一规则每次检查最多扣分一次，各分类分数最低为零。完整说明见 [规则文档](docs/rules.md)。

秘密检测只是尽力而为的本地检查，不能保证发现全部凭据或敏感信息。请勿把真实秘密粘贴到任何工具中。

### Scope Map / 层级工作台

- 为项目根目录和任意嵌套的相对目录创建指导文件。
- 用树形界面展示目录、文件作用范围、继承后的指导，以及有效祖先链上的冲突。
- 拒绝空路径、绝对路径和包含父级穿越的路径。
- 支持重命名、删除、目录调整和保持结构的 ZIP 导出。
- Portable mode 在每个选中目录使用 AGENTS.md。
- Codex mode 展示 AGENTS.md 与 AGENTS.override.md 的 Codex 行为。

Portable mode 不声称所有编码代理都以相同方式处理嵌套文件。请根据实际使用的代理确认其支持情况。

## 格式与产品边界

AGENTS.md 是用于向编码代理提供项目指导的普通 Markdown。开放格式本身没有强制章节 Schema。Workbench 的检查项来自工程实践，不代表 AGENTS.md 项目发布的规则，也不是官方格式认证。

下列内容只作为 **Codex compatibility / Codex 兼容性** 说明：

- Codex 从项目根目录向当前工作目录查找项目指导。
- 每个目录最多选中一个指导文件；同目录存在 AGENTS.override.md 时，它优先于 AGENTS.md。
- 选中的文件按根目录到当前工作目录的顺序组合，越接近当前工作目录的指导优先级越高。
- Codex 的 project_doc_max_bytes 默认值为 32 KiB。

这些发现、覆盖、优先级和默认大小限制都是 Codex 的具体实现，不是所有读取 AGENTS.md 的工具都必须遵循的通用标准。

参考资料：[AGENTS.md 介绍](https://agents.md/)、[开放 AGENTS.md 仓库](https://github.com/agentsmd/agents.md) 与 [Codex AGENTS.md 指南](https://learn.chatgpt.com/docs/agent-configuration/agents-md.md)。

## 隐私与安全

生成、解析、检查、评分、作用域合并和 ZIP 创建全部在浏览器中完成。

- 无后端、无数据库
- 无遥测、广告或第三方分析
- 无 Cookie
- 无外部字体或 CDN 脚本
- 导入内容不会通过网络上传
- 草稿只保存在带版本的 localStorage 中
- 提供清除本地数据的可见入口
- Markdown 预览不执行原始 HTML 或用户脚本

静态托管服务仍可能按自身政策记录普通网络请求元数据。准确边界见 [PRIVACY.md](PRIVACY.md) 和 [SECURITY.md](SECURITY.md)。

## 键盘快捷键

| 快捷键               | 操作                |
| -------------------- | ------------------- |
| Ctrl/Cmd + S         | 下载当前 AGENTS.md  |
| Ctrl/Cmd + Shift + C | 复制生成的 Markdown |
| Ctrl/Cmd + Enter     | 运行检查            |

## 本地开发

```bash
npm ci
npm run dev
```

常用命令：

| 命令                  | 用途                                            |
| --------------------- | ----------------------------------------------- |
| npm run dev           | 启动 Vite 开发服务器                            |
| npm run build         | 在 dist 中生成生产构建                          |
| npm run preview       | 本地预览生产构建                                |
| npm run lint          | 运行 ESLint                                     |
| npm run format        | 使用 Prettier 格式化支持的文件                  |
| npm run format:check  | 只检查格式，不修改文件                          |
| npm run typecheck     | 以 strict 模式运行 TypeScript 检查              |
| npm run test          | 运行单元与组件测试                              |
| npm run test:coverage | 运行测试并强制执行覆盖率阈值                    |
| npm run test:e2e      | 构建并运行 Playwright 测试                      |
| npm run check         | 依次运行 lint、格式检查、类型检查、覆盖率和构建 |
| npm run verify        | 运行与 npm run check 相同的完整本地质量门槛     |

安装端到端测试使用的浏览器：

```bash
npx playwright install chromium
npm run test:e2e
```

Vite 生产路径为 **/agents-md-workbench/**，用于适配 GitHub Pages。应用不使用服务端路由。

模块职责和信任边界见 [架构文档](docs/architecture.md)。

## 项目展示素材

![AGENTS.md Workbench 手机端界面](docs/mobile-screenshot.png)

![AGENTS.md Workbench 社交分享图](docs/social-preview.png)

以上文件来自构建后的真实页面；社交分享图尺寸为 1280 × 640。

## Roadmap

当前方向包括继续校准确定性规则、扩展安全的导入推断、改善无障碍与键盘流程，以及用更多真实仓库布局验证行为。Roadmap 仅代表方向，不承诺发布日期。

已完成范围和后续候选事项见 [ROADMAP.md](ROADMAP.md)。

## 参与贡献

欢迎提交 Issue 和 Pull Request。请先阅读 [CONTRIBUTING.md](CONTRIBUTING.md)，遵守 [行为准则](CODE_OF_CONDUCT.md)，并在修改导入器、Markdown 渲染、评分或作用域语义前确认本地优先与格式边界。

安全敏感问题应按 [SECURITY.md](SECURITY.md) 私下报告，不要公开提交 Issue。

## License

AGENTS.md Workbench 使用 [MIT License](LICENSE) 开源。直接依赖声明见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
