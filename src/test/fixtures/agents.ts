import type { ProjectFileInput } from '../../lib/agents/types'

export const highQualityEnglish = `# Acme Workbench - AGENTS.md

## Project overview

Acme Workbench is a local-first developer tool. Keep changes focused, preserve user data in the browser, and explain behavior in plain language.

## Environment

- **Technology stack:** React, Vite, TypeScript
- **Package manager:** npm
- **Working directory:** \`./\`
- **Install:** \`npm ci\`

## Commands

- **Develop:** \`npm run dev\`
- **Build:** \`npm run build\`
- **Test:** \`npm test\`
- **Lint:** \`npm run lint\`
- **Typecheck:** \`npm run typecheck\`
- **Format:** \`npm run format\`

## Project structure

\`src/lib/\` contains pure domain logic, \`src/features/\` contains workflows, and \`src/test/\` contains shared test utilities.

## Code style

Follow the existing TypeScript conventions and nearby code. Use Prettier and keep public APIs strictly typed.

## Architecture constraints

Keep domain functions independent from React and isolate browser side effects at feature boundaries.

## Boundaries and prohibited actions

- Do not edit generated files or dependency lockfiles unless the task explicitly requires it.
- Do not publish, force-push, delete unrelated work, or bypass repository checks.

## Validation after changes

After changes, run \`npm run lint\`, \`npm run typecheck\`, and \`npm test\`. Run \`npm run build\` when production code changes.

## Commits and pull requests

Keep commits focused and describe the changed behavior and validation results in the pull request.
`

export const highQualityChinese = `# 示例工作台 - AGENTS.md

## 项目概览

示例工作台是一款本地优先的开发者工具。改动应保持聚焦，用户数据只能保留在浏览器本地，并使用清晰语言说明行为。

## 开发环境

- **技术栈:** React、Vite、TypeScript
- **包管理器:** npm
- **工作目录:** \`./\`
- **安装依赖:** \`npm ci\`

## 常用命令

- **开发:** \`npm run dev\`
- **构建:** \`npm run build\`
- **测试:** \`npm test\`
- **Lint:** \`npm run lint\`
- **类型检查:** \`npm run typecheck\`
- **格式化:** \`npm run format\`

## 项目结构

\`src/lib/\` 存放纯领域逻辑，\`src/features/\` 存放功能流程，\`src/test/\` 存放共享测试工具。

## 代码风格

遵循现有 TypeScript 约定和相邻代码，使用 Prettier，并保持公共 API 的严格类型。

## 架构约束

领域函数必须独立于 React，浏览器副作用应隔离在功能边界。

## 边界与禁止事项

- 除非任务明确要求，否则不要修改生成文件或依赖锁文件。
- 禁止擅自发布、强制推送、删除无关工作或绕过仓库检查。

## 修改后的验证要求

改动完成后运行 \`npm run lint\`、\`npm run typecheck\` 和 \`npm test\`；生产代码变化时还要运行 \`npm run build\`。

## 提交与拉取请求

保持提交聚焦，并在拉取请求中说明行为变化和验证结果。
`

export const nodePackageFiles: ProjectFileInput[] = [
  {
    name: 'package.json',
    content: JSON.stringify({
      name: 'fixture-app',
      description: 'Fixture application',
      packageManager: 'pnpm@10.0.0',
      scripts: {
        dev: 'vite',
        build: 'vite build',
        test: 'vitest',
        lint: 'eslint .',
        typecheck: 'tsc --noEmit',
        format: 'prettier --write .'
      },
      dependencies: { react: '^19.0.0' },
      devDependencies: { typescript: '^7.0.0', vite: '^8.0.0' }
    })
  },
  { name: 'pnpm-lock.yaml', content: "lockfileVersion: '9.0'\npackages: {}\n" }
]
