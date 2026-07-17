import { emptyComposerForm } from '../../lib/agents/composer'
import type { ComposerForm, Language } from '../../lib/agents/types'

export type TemplateId =
  'general' | 'node-typescript' | 'react-vite' | 'python' | 'go' | 'rust' | 'godot' | 'monorepo'

export interface AgentsTemplate {
  id: TemplateId
  name: Record<Language, string>
  description: Record<Language, string>
  variants: Record<Language, ComposerForm>
}

const form = (language: Language, values: Partial<ComposerForm>): ComposerForm => ({
  ...emptyComposerForm,
  language,
  ...values
})

const sharedEnglish = {
  protectedAreas:
    'Do not edit generated output, vendored code, or lockfiles unless the task requires it.',
  prohibitedActions:
    'Do not publish, force-push, delete unrelated work, or bypass repository checks.',
  validationRequirements:
    'Run the checks relevant to the changed area and report any check you could not run.',
  contributionGuidelines:
    'Keep commits focused and describe the change and validation in the pull request.'
}

const sharedChinese = {
  protectedAreas: '除非任务明确要求，否则不要修改生成产物、第三方代码或锁文件。',
  prohibitedActions: '禁止擅自发布、强制推送、删除无关改动或绕过仓库检查。',
  validationRequirements: '运行与改动范围相关的检查，并说明任何无法运行的检查。',
  contributionGuidelines: '保持提交聚焦，并在拉取请求中说明改动内容和验证结果。'
}

export const templates: AgentsTemplate[] = [
  {
    id: 'general',
    name: { en: 'General', 'zh-CN': '通用项目' },
    description: {
      en: 'A language-neutral baseline for most repositories.',
      'zh-CN': '适合大多数仓库的语言无关基础模板。'
    },
    variants: {
      en: form('en', {
        projectName: 'My Project',
        description: 'Describe the repository purpose and the user-facing outcome of changes.',
        workingDirectory: '.',
        projectStructure:
          'Document the main source, test, documentation, and generated directories.',
        codeStyle:
          'Follow nearby code and existing repository tooling. Prefer small, reviewable changes.',
        architectureConstraints:
          'Preserve current module boundaries and keep domain logic independent from side effects.',
        ...sharedEnglish
      }),
      'zh-CN': form('zh-CN', {
        projectName: '我的项目',
        description: '说明仓库用途以及改动应产生的用户可见结果。',
        workingDirectory: '.',
        projectStructure: '说明主要源码、测试、文档和生成目录。',
        codeStyle: '遵循相邻代码和仓库现有工具，优先提交小而易审查的改动。',
        architectureConstraints: '保持现有模块边界，并让领域逻辑与副作用解耦。',
        ...sharedChinese
      })
    }
  },
  {
    id: 'node-typescript',
    name: { en: 'Node.js / TypeScript', 'zh-CN': 'Node.js / TypeScript' },
    description: {
      en: 'Strict TypeScript services, libraries, and command-line tools.',
      'zh-CN': '适用于严格 TypeScript 服务、库和命令行工具。'
    },
    variants: {
      en: form('en', {
        projectName: 'Node TypeScript Project',
        description: 'A Node.js application written in strict TypeScript.',
        techStack: 'Node.js 22, TypeScript',
        packageManager: 'npm',
        workingDirectory: '.',
        installCommand: 'npm ci',
        devCommand: 'npm run dev',
        buildCommand: 'npm run build',
        testCommand: 'npm test',
        lintCommand: 'npm run lint',
        typecheckCommand: 'npm run typecheck',
        formatCommand: 'npm run format',
        projectStructure:
          '`src/` contains runtime code; tests live beside modules or under `src/test/`.',
        codeStyle: 'Keep strict types; avoid `any`; use existing lint and formatting rules.',
        architectureConstraints:
          'Keep I/O at module boundaries and expose testable, side-effect-free domain functions.',
        ...sharedEnglish
      }),
      'zh-CN': form('zh-CN', {
        projectName: 'Node TypeScript 项目',
        description: '使用严格 TypeScript 编写的 Node.js 应用。',
        techStack: 'Node.js 22、TypeScript',
        packageManager: 'npm',
        workingDirectory: '.',
        installCommand: 'npm ci',
        devCommand: 'npm run dev',
        buildCommand: 'npm run build',
        testCommand: 'npm test',
        lintCommand: 'npm run lint',
        typecheckCommand: 'npm run typecheck',
        formatCommand: 'npm run format',
        projectStructure: '`src/` 存放运行时代码；测试与模块相邻或位于 `src/test/`。',
        codeStyle: '保持严格类型，避免 `any`，遵循现有 Lint 和格式化规则。',
        architectureConstraints: '将 I/O 保持在模块边界，并暴露可测试、无副作用的领域函数。',
        ...sharedChinese
      })
    }
  },
  {
    id: 'react-vite',
    name: { en: 'React / Vite', 'zh-CN': 'React / Vite' },
    description: {
      en: 'Client-side React applications built with Vite.',
      'zh-CN': '使用 Vite 构建的客户端 React 应用。'
    },
    variants: {
      en: form('en', {
        projectName: 'React Vite App',
        description: 'A local-first React application built with Vite.',
        techStack: 'React, Vite, TypeScript',
        packageManager: 'npm',
        workingDirectory: '.',
        installCommand: 'npm ci',
        devCommand: 'npm run dev',
        buildCommand: 'npm run build',
        testCommand: 'npm test',
        lintCommand: 'npm run lint',
        typecheckCommand: 'npm run typecheck',
        formatCommand: 'npm run format',
        projectStructure:
          '`src/features/` owns product workflows; reusable UI lives in `src/components/`.',
        codeStyle:
          'Use accessible semantic HTML, typed props, and existing design tokens. Avoid unsafe HTML rendering.',
        architectureConstraints:
          'Keep reusable domain logic outside React components and keep user data in the browser.',
        ...sharedEnglish
      }),
      'zh-CN': form('zh-CN', {
        projectName: 'React Vite 应用',
        description: '使用 Vite 构建的本地优先 React 应用。',
        techStack: 'React、Vite、TypeScript',
        packageManager: 'npm',
        workingDirectory: '.',
        installCommand: 'npm ci',
        devCommand: 'npm run dev',
        buildCommand: 'npm run build',
        testCommand: 'npm test',
        lintCommand: 'npm run lint',
        typecheckCommand: 'npm run typecheck',
        formatCommand: 'npm run format',
        projectStructure: '`src/features/` 承载产品流程，可复用界面位于 `src/components/`。',
        codeStyle: '使用无障碍语义 HTML、类型化 props 和现有设计令牌，禁止不安全的 HTML 渲染。',
        architectureConstraints:
          '将可复用领域逻辑放在 React 组件之外，并确保用户数据只留在浏览器本地。',
        ...sharedChinese
      })
    }
  },
  {
    id: 'python',
    name: { en: 'Python', 'zh-CN': 'Python' },
    description: {
      en: 'Modern Python packages and services.',
      'zh-CN': '适用于现代 Python 包与服务。'
    },
    variants: {
      en: form('en', {
        projectName: 'Python Project',
        description: 'A typed Python package managed from `pyproject.toml`.',
        techStack: 'Python 3.12+',
        packageManager: 'pip',
        workingDirectory: '.',
        installCommand: 'python -m pip install -e .[dev]',
        testCommand: 'python -m pytest',
        lintCommand: 'python -m ruff check .',
        typecheckCommand: 'python -m mypy .',
        formatCommand: 'python -m ruff format .',
        projectStructure: 'Package code lives under `src/`; tests live under `tests/`.',
        codeStyle:
          'Add type hints to public APIs and follow the formatter and linter configured in `pyproject.toml`.',
        architectureConstraints:
          'Keep business rules independent from frameworks and external services.',
        ...sharedEnglish
      }),
      'zh-CN': form('zh-CN', {
        projectName: 'Python 项目',
        description: '通过 `pyproject.toml` 管理的类型化 Python 包。',
        techStack: 'Python 3.12+',
        packageManager: 'pip',
        workingDirectory: '.',
        installCommand: 'python -m pip install -e .[dev]',
        testCommand: 'python -m pytest',
        lintCommand: 'python -m ruff check .',
        typecheckCommand: 'python -m mypy .',
        formatCommand: 'python -m ruff format .',
        projectStructure: '包代码位于 `src/`，测试位于 `tests/`。',
        codeStyle: '公共 API 添加类型标注，并遵循 `pyproject.toml` 中配置的格式化与检查规则。',
        architectureConstraints: '保持业务规则独立于框架和外部服务。',
        ...sharedChinese
      })
    }
  },
  {
    id: 'go',
    name: { en: 'Go', 'zh-CN': 'Go' },
    description: {
      en: 'Go modules, services, and command-line tools.',
      'zh-CN': '适用于 Go 模块、服务和命令行工具。'
    },
    variants: {
      en: form('en', {
        projectName: 'Go Project',
        description: 'A Go module with deterministic tests and standard tooling.',
        techStack: 'Go',
        packageManager: 'Go modules',
        workingDirectory: '.',
        installCommand: 'go mod download',
        devCommand: 'go run ./cmd/app',
        buildCommand: 'go build ./...',
        testCommand: 'go test ./...',
        lintCommand: 'go vet ./...',
        formatCommand: 'gofmt -w .',
        projectStructure:
          '`cmd/` contains entry points; reusable packages live under `internal/` or `pkg/`.',
        codeStyle:
          'Keep code gofmt-clean, return actionable errors, and prefer table-driven tests.',
        architectureConstraints: 'Keep transport and persistence concerns outside core packages.',
        ...sharedEnglish
      }),
      'zh-CN': form('zh-CN', {
        projectName: 'Go 项目',
        description: '使用标准工具和确定性测试的 Go 模块。',
        techStack: 'Go',
        packageManager: 'Go modules',
        workingDirectory: '.',
        installCommand: 'go mod download',
        devCommand: 'go run ./cmd/app',
        buildCommand: 'go build ./...',
        testCommand: 'go test ./...',
        lintCommand: 'go vet ./...',
        formatCommand: 'gofmt -w .',
        projectStructure: '`cmd/` 包含入口，复用包位于 `internal/` 或 `pkg/`。',
        codeStyle: '保持 gofmt 整洁，返回可操作错误，并优先使用表驱动测试。',
        architectureConstraints: '将传输和持久化关注点保持在核心包之外。',
        ...sharedChinese
      })
    }
  },
  {
    id: 'rust',
    name: { en: 'Rust', 'zh-CN': 'Rust' },
    description: {
      en: 'Cargo workspaces, crates, and binaries.',
      'zh-CN': '适用于 Cargo 工作区、crate 和二进制项目。'
    },
    variants: {
      en: form('en', {
        projectName: 'Rust Project',
        description: 'A Rust crate built and tested with Cargo.',
        techStack: 'Rust',
        packageManager: 'Cargo',
        workingDirectory: '.',
        installCommand: 'cargo fetch --locked',
        devCommand: 'cargo run',
        buildCommand: 'cargo build --locked',
        testCommand: 'cargo test --all-targets',
        lintCommand: 'cargo clippy --all-targets -- -D warnings',
        typecheckCommand: 'cargo check --all-targets',
        formatCommand: 'cargo fmt --all',
        projectStructure: '`src/` contains crate code; integration tests live under `tests/`.',
        codeStyle: 'Keep rustfmt-clean, handle errors explicitly, and document public APIs.',
        architectureConstraints:
          'Avoid unnecessary unsafe code and keep platform-specific code behind narrow modules.',
        ...sharedEnglish
      }),
      'zh-CN': form('zh-CN', {
        projectName: 'Rust 项目',
        description: '使用 Cargo 构建和测试的 Rust crate。',
        techStack: 'Rust',
        packageManager: 'Cargo',
        workingDirectory: '.',
        installCommand: 'cargo fetch --locked',
        devCommand: 'cargo run',
        buildCommand: 'cargo build --locked',
        testCommand: 'cargo test --all-targets',
        lintCommand: 'cargo clippy --all-targets -- -D warnings',
        typecheckCommand: 'cargo check --all-targets',
        formatCommand: 'cargo fmt --all',
        projectStructure: '`src/` 包含 crate 代码，集成测试位于 `tests/`。',
        codeStyle: '保持 rustfmt 整洁，显式处理错误，并记录公共 API。',
        architectureConstraints: '避免不必要的 unsafe 代码，将平台特定实现限制在窄模块中。',
        ...sharedChinese
      })
    }
  },
  {
    id: 'godot',
    name: { en: 'Godot', 'zh-CN': 'Godot' },
    description: {
      en: 'Godot games and interactive applications.',
      'zh-CN': '适用于 Godot 游戏与交互应用。'
    },
    variants: {
      en: form('en', {
        projectName: 'Godot Project',
        description: 'A Godot project with scenes, scripts, and imported assets.',
        techStack: 'Godot 4, GDScript',
        packageManager: 'Godot',
        workingDirectory: '.',
        devCommand: 'godot --editor --path .',
        testCommand: 'godot --headless --path . --quit-after 1',
        projectStructure:
          '`scenes/` contains scenes, `scripts/` contains GDScript, and `assets/` contains source assets.',
        codeStyle: 'Follow Godot naming conventions and keep scenes focused and reusable.',
        architectureConstraints:
          'Use signals for loose coupling and avoid editing imported `.godot/` artifacts by hand.',
        ...sharedEnglish,
        protectedAreas:
          'Do not edit `.godot/`, imported artifacts, or generated resource identifiers by hand.'
      }),
      'zh-CN': form('zh-CN', {
        projectName: 'Godot 项目',
        description: '包含场景、脚本和导入资源的 Godot 项目。',
        techStack: 'Godot 4、GDScript',
        packageManager: 'Godot',
        workingDirectory: '.',
        devCommand: 'godot --editor --path .',
        testCommand: 'godot --headless --path . --quit-after 1',
        projectStructure: '`scenes/` 存放场景，`scripts/` 存放 GDScript，`assets/` 存放源资源。',
        codeStyle: '遵循 Godot 命名约定，并保持场景聚焦且可复用。',
        architectureConstraints: '使用信号降低耦合，避免手工编辑 `.godot/` 导入产物。',
        ...sharedChinese,
        protectedAreas: '不要手工编辑 `.godot/`、导入产物或生成的资源标识符。'
      })
    }
  },
  {
    id: 'monorepo',
    name: { en: 'Monorepo', 'zh-CN': 'Monorepo' },
    description: {
      en: 'Multi-package repositories with scoped guidance.',
      'zh-CN': '适用于需要分层指导的多包仓库。'
    },
    variants: {
      en: form('en', {
        projectName: 'Monorepo',
        description: 'A workspace containing independently testable applications and packages.',
        techStack: 'TypeScript, workspace packages',
        packageManager: 'pnpm',
        workingDirectory: '.',
        installCommand: 'pnpm install --frozen-lockfile',
        devCommand: 'pnpm dev',
        buildCommand: 'pnpm -r build',
        testCommand: 'pnpm -r test',
        lintCommand: 'pnpm -r lint',
        typecheckCommand: 'pnpm -r typecheck',
        formatCommand: 'pnpm format',
        projectStructure:
          '`apps/` contains deployable products; `packages/` contains shared libraries. Nested AGENTS.md files describe package-specific rules.',
        codeStyle:
          'Respect each package configuration and avoid broad workspace-wide rewrites for local changes.',
        architectureConstraints:
          'Applications may depend on packages; shared packages must not depend on applications.',
        ...sharedEnglish,
        validationRequirements:
          'Run checks for every affected package and any direct consumers; use workspace-wide checks for shared configuration changes.'
      }),
      'zh-CN': form('zh-CN', {
        projectName: 'Monorepo',
        description: '包含可独立测试应用和包的工作区。',
        techStack: 'TypeScript、workspace packages',
        packageManager: 'pnpm',
        workingDirectory: '.',
        installCommand: 'pnpm install --frozen-lockfile',
        devCommand: 'pnpm dev',
        buildCommand: 'pnpm -r build',
        testCommand: 'pnpm -r test',
        lintCommand: 'pnpm -r lint',
        typecheckCommand: 'pnpm -r typecheck',
        formatCommand: 'pnpm format',
        projectStructure:
          '`apps/` 包含可部署产品，`packages/` 包含共享库；嵌套 AGENTS.md 描述包级规则。',
        codeStyle: '遵循各包配置，局部改动不要触发大范围工作区重写。',
        architectureConstraints: '应用可以依赖共享包；共享包不得反向依赖应用。',
        ...sharedChinese,
        validationRequirements:
          '运行所有受影响包及其直接消费者的检查；共享配置改动需运行全工作区检查。'
      })
    }
  }
]

export const templateIds = templates.map((template) => template.id)

export function getTemplate(id: TemplateId, language: Language): ComposerForm {
  const template = templates.find((candidate) => candidate.id === id)
  if (!template) throw new Error(`Unknown template: ${id}`)
  return { ...template.variants[language] }
}

export default templates
