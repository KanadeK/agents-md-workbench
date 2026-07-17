import type { ComposerForm, Language } from './types'

export const emptyComposerForm: ComposerForm = {
  projectName: '',
  description: '',
  language: 'en',
  techStack: '',
  packageManager: '',
  workingDirectory: '',
  installCommand: '',
  devCommand: '',
  buildCommand: '',
  testCommand: '',
  lintCommand: '',
  typecheckCommand: '',
  formatCommand: '',
  projectStructure: '',
  codeStyle: '',
  architectureConstraints: '',
  protectedAreas: '',
  prohibitedActions: '',
  validationRequirements: '',
  contributionGuidelines: '',
  additionalNotes: ''
}

export const defaultComposerForm: ComposerForm = {
  ...emptyComposerForm,
  projectName: 'My Project',
  description: 'A concise description of what this repository builds and who it serves.',
  techStack: 'TypeScript',
  packageManager: 'npm',
  workingDirectory: '.',
  installCommand: 'npm install',
  devCommand: 'npm run dev',
  buildCommand: 'npm run build',
  testCommand: 'npm test',
  lintCommand: 'npm run lint',
  typecheckCommand: 'npm run typecheck',
  formatCommand: 'npm run format',
  projectStructure: '`src/` contains product code and `src/test/` contains shared test utilities.',
  codeStyle: 'Follow the existing TypeScript style. Keep changes focused and run the formatter.',
  architectureConstraints: 'Keep domain logic independent from UI components and side effects.',
  protectedAreas:
    'Do not edit generated files or dependency lockfiles unless the task requires it.',
  prohibitedActions: 'Do not publish, force-push, or bypass repository checks.',
  validationRequirements: 'After changes, run lint, typecheck, and the relevant tests.',
  contributionGuidelines: 'Use focused commits and explain validation in the pull request.'
}

const copyForm = (form: ComposerForm): ComposerForm => ({ ...form })

const clean = (value: string): string => value.trim().replace(/\r\n?/g, '\n')

const inline = (value: string): string => clean(value).replace(/\n+/g, ' ')

const code = (value: string): string => `\`${inline(value).replace(/`/g, '\\`')}\``

const addSection = (output: string[], heading: string, values: Array<string | undefined>): void => {
  const body = values.map((value) => (value ? clean(value) : '')).filter(Boolean)
  if (body.length === 0) return
  output.push(`## ${heading}`, '', ...body, '')
}

const labels = {
  en: {
    overview: 'Project overview',
    environment: 'Environment',
    commands: 'Commands',
    structure: 'Project structure',
    style: 'Code style',
    architecture: 'Architecture constraints',
    boundaries: 'Boundaries and prohibited actions',
    validation: 'Validation after changes',
    contribution: 'Commits and pull requests',
    notes: 'Additional notes',
    stack: 'Technology stack',
    packageManager: 'Package manager',
    workingDirectory: 'Working directory',
    protectedAreas: 'Protected areas',
    prohibitedActions: 'Do not',
    command: {
      installCommand: 'Install',
      devCommand: 'Develop',
      buildCommand: 'Build',
      testCommand: 'Test',
      lintCommand: 'Lint',
      typecheckCommand: 'Typecheck',
      formatCommand: 'Format'
    }
  },
  'zh-CN': {
    overview: '项目概览',
    environment: '开发环境',
    commands: '常用命令',
    structure: '项目结构',
    style: '代码风格',
    architecture: '架构约束',
    boundaries: '边界与禁止事项',
    validation: '修改后的验证要求',
    contribution: '提交与拉取请求',
    notes: '补充注意事项',
    stack: '技术栈',
    packageManager: '包管理器',
    workingDirectory: '工作目录',
    protectedAreas: '禁止修改的区域',
    prohibitedActions: '禁止执行',
    command: {
      installCommand: '安装依赖',
      devCommand: '开发',
      buildCommand: '构建',
      testCommand: '测试',
      lintCommand: 'Lint',
      typecheckCommand: '类型检查',
      formatCommand: '格式化'
    }
  }
} as const

type CommandField = keyof (typeof labels)['en']['command']
const commandFields = Object.keys(labels.en.command) as CommandField[]

export function generateAgentsMarkdown(input: ComposerForm): string {
  const form = copyForm(input)
  const language = form.language in labels ? form.language : 'en'
  const text = labels[language]
  const output: string[] = []
  const projectName = inline(form.projectName)

  output.push(projectName ? `# ${projectName} - AGENTS.md` : '# AGENTS.md', '')
  addSection(output, text.overview, [form.description])

  const environment: string[] = []
  if (clean(form.techStack)) environment.push(`- **${text.stack}:** ${inline(form.techStack)}`)
  if (clean(form.packageManager)) {
    environment.push(`- **${text.packageManager}:** ${inline(form.packageManager)}`)
  }
  if (clean(form.workingDirectory)) {
    environment.push(`- **${text.workingDirectory}:** ${code(form.workingDirectory)}`)
  }
  addSection(output, text.environment, environment)

  const commands = commandFields
    .filter((field) => clean(form[field]))
    .map((field) => `- **${text.command[field]}:** ${code(form[field])}`)
  addSection(output, text.commands, commands)

  addSection(output, text.structure, [form.projectStructure])
  addSection(output, text.style, [form.codeStyle])
  addSection(output, text.architecture, [form.architectureConstraints])

  const boundaries: string[] = []
  if (clean(form.protectedAreas)) {
    boundaries.push(`- **${text.protectedAreas}:** ${inline(form.protectedAreas)}`)
  }
  if (clean(form.prohibitedActions)) {
    boundaries.push(`- **${text.prohibitedActions}:** ${inline(form.prohibitedActions)}`)
  }
  addSection(output, text.boundaries, boundaries)
  addSection(output, text.validation, [form.validationRequirements])
  addSection(output, text.contribution, [form.contributionGuidelines])
  addSection(output, text.notes, [form.additionalNotes])

  return `${output
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()}\n`
}

const stripInlineMarkdown = (value: string): string =>
  value
    .trim()
    .replace(/^[-*+]\s+/, '')
    .replace(/^\*\*[^*]+:\*\*\s*/, '')
    .replace(/^__[^_]+:__\s*/, '')
    .replace(/^`|`$/g, '')
    .trim()

interface MarkdownSection {
  heading: string
  body: string
}

const splitSections = (
  markdown: string
): { title: string; preamble: string; sections: MarkdownSection[] } => {
  const normalized = markdown.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const lines = normalized.split('\n')
  let title = ''
  const preamble: string[] = []
  const sections: MarkdownSection[] = []
  let current: MarkdownSection | undefined

  for (const line of lines) {
    const h1 = line.match(/^#\s+(.+?)\s*$/)
    if (h1 && !title) {
      title = h1[1] ?? ''
      continue
    }
    const heading = line.match(/^#{2,6}\s+(.+?)\s*$/)
    if (heading) {
      current = { heading: heading[1] ?? '', body: '' }
      sections.push(current)
      continue
    }
    if (current) current.body += `${line}\n`
    else preamble.push(line)
  }

  return { title, preamble: clean(preamble.join('\n')), sections }
}

const headingMatches = (heading: string, patterns: RegExp[]): boolean =>
  patterns.some((pattern) => pattern.test(heading.trim()))

const findLabeledValue = (body: string, patterns: RegExp[]): string => {
  for (const line of body.split('\n')) {
    for (const pattern of patterns) {
      const match = line.match(pattern)
      if (!match?.[1] || match.index === undefined) continue
      const prefix = line.slice(0, match.index)
      if (!/^\s*(?:[-*+]\s*)?(?:\*\*|__)?\s*$/.test(prefix)) continue
      return stripInlineMarkdown(match[1])
    }
  }
  return ''
}

const findCommand = (body: string, labelsToMatch: RegExp[], commandPattern: RegExp): string => {
  const labeled = findLabeledValue(body, labelsToMatch)
  if (labeled) return labeled
  for (const line of body.split('\n')) {
    const backtick = line.match(/`([^`]+)`/)
    const candidate = backtick?.[1] ?? stripInlineMarkdown(line)
    if (commandPattern.test(candidate)) return candidate.trim()
  }
  return ''
}

const bodyText = (body: string): string =>
  clean(body)
    .replace(/^\s*[-*+]\s+/gm, '')
    .trim()

export function parseAgentsMarkdown(markdown: string): ComposerForm {
  const result = copyForm(emptyComposerForm)
  const parsed = splitSections(markdown)
  const containsChinese = /[\u3400-\u9fff]/u.test(markdown)
  result.language = containsChinese ? 'zh-CN' : 'en'
  result.projectName = parsed.title
    .replace(/\s*[—–|-]\s*AGENTS(?:\.override)?\.md\s*$/i, '')
    .replace(/^AGENTS(?:\.override)?\.md$/i, '')
    .trim()
  result.description = parsed.preamble

  const unknown: string[] = []
  for (const section of parsed.sections) {
    const heading = section.heading
    const body = bodyText(section.body)
    if (!body) continue

    if (headingMatches(heading, [/overview/i, /introduction/i, /about/i, /项目概览/, /项目简介/])) {
      result.description = body
    } else if (
      headingMatches(heading, [/environment/i, /tech(?:nology)? stack/i, /开发环境/, /技术栈/])
    ) {
      result.techStack = findLabeledValue(section.body, [
        /(?:technology stack|tech stack|技术栈)\s*:?\*{0,2}\s*(.+)$/i
      ])
      result.packageManager = (findLabeledValue(section.body, [
        /(?:package manager|包管理器)\s*:?\*{0,2}\s*(npm|pnpm|yarn)\b/i
      ]) || '') as ComposerForm['packageManager']
      result.workingDirectory = findLabeledValue(section.body, [
        /(?:working directory|workdir|工作目录)\s*:?\*{0,2}\s*(.+)$/i
      ])
      if (
        !result.techStack &&
        /(?:typescript|javascript|python|rust|golang|\bgo\b|godot|react)/i.test(body)
      ) {
        result.techStack = body
      }
    } else if (
      headingMatches(heading, [/commands?/i, /build.*test/i, /development/i, /命令/, /构建.*测试/])
    ) {
      result.installCommand = findCommand(
        section.body,
        [/(?:install|setup|安装(?:依赖)?)\s*:?\*{0,2}\s*(.+)$/i],
        /(?:npm\s+(?:ci|install)|pnpm\s+install|yarn(?:\s+install)?|pip\s+install|cargo\s+(?:fetch|build)|go\s+mod\s+download)/i
      )
      result.devCommand = findCommand(
        section.body,
        [/(?:develop(?:ment)?|dev|serve|开发)\s*:?\*{0,2}\s*(.+)$/i],
        /(?:npm\s+run\s+dev|pnpm\s+dev|yarn\s+dev|vite|cargo\s+run|go\s+run|godot)/i
      )
      result.buildCommand = findCommand(
        section.body,
        [/(?:build|构建)\s*:?\*{0,2}\s*(.+)$/i],
        /(?:npm\s+run\s+build|pnpm\s+build|yarn\s+build|cargo\s+build|go\s+build)/i
      )
      result.testCommand = findCommand(
        section.body,
        [/(?:tests?|测试)\s*:?\*{0,2}\s*(.+)$/i],
        /(?:npm\s+(?:run\s+)?test|pnpm\s+test|yarn\s+test|pytest|cargo\s+test|go\s+test)/i
      )
      result.lintCommand = findCommand(
        section.body,
        [/(?:lint|代码检查)\s*:?\*{0,2}\s*(.+)$/i],
        /(?:lint|eslint|ruff|clippy|golangci)/i
      )
      result.typecheckCommand = findCommand(
        section.body,
        [/(?:typecheck|type check|类型检查)\s*:?\*{0,2}\s*(.+)$/i],
        /(?:typecheck|tsc\b|mypy|pyright)/i
      )
      result.formatCommand = findCommand(
        section.body,
        [/(?:format|格式化)\s*:?\*{0,2}\s*(.+)$/i],
        /(?:format|prettier|black|ruff\s+format|cargo\s+fmt|gofmt)/i
      )
    } else if (headingMatches(heading, [/structure/i, /layout/i, /项目结构/, /目录/])) {
      result.projectStructure = body
    } else if (headingMatches(heading, [/code style/i, /conventions?/i, /代码风格/, /编码约定/])) {
      result.codeStyle = body
    } else if (headingMatches(heading, [/architecture/i, /架构/])) {
      result.architectureConstraints = body
    } else if (headingMatches(heading, [/boundar/i, /prohibit/i, /do not/i, /边界/, /禁止/])) {
      result.protectedAreas = findLabeledValue(section.body, [
        /(?:protected areas?|do not modify|禁止修改的区域)\s*:?\*{0,2}\s*(.+)$/i
      ])
      result.prohibitedActions = findLabeledValue(section.body, [
        /\*\*(?:do not|prohibited actions?|禁止执行|禁止事项):?\*\*\s*:?[ \t]*(.+)$/i
      ])
      if (!result.protectedAreas && !result.prohibitedActions) {
        const boundaryLines = section.body.split('\n').map(stripInlineMarkdown).filter(Boolean)
        const protectedLines = boundaryLines.filter((line) =>
          /(?:do not|don't|never|禁止|不得|不要)[^\n]{0,30}(?:edit|modify|change|generated|lockfiles?|修改|编辑|生成|锁文件)/i.test(
            line
          )
        )
        const actionLines = boundaryLines.filter((line) => !protectedLines.includes(line))
        result.protectedAreas = protectedLines.join('\n')
        result.prohibitedActions = actionLines.join('\n')
        if (!result.protectedAreas && !result.prohibitedActions) result.prohibitedActions = body
      }
    } else if (headingMatches(heading, [/validation/i, /verification/i, /验证/])) {
      result.validationRequirements = body
    } else if (
      headingMatches(heading, [
        /commit/i,
        /pull request/i,
        /contribut/i,
        /提交/,
        /拉取请求/,
        /贡献/
      ])
    ) {
      result.contributionGuidelines = body
    } else if (headingMatches(heading, [/notes?/i, /additional/i, /补充/, /注意/])) {
      result.additionalNotes = body
    } else {
      unknown.push(`## ${heading}\n\n${body}`)
    }
  }

  if (unknown.length > 0) {
    result.additionalNotes = [result.additionalNotes, ...unknown].filter(Boolean).join('\n\n')
  }
  return result
}

export const composerLabels = labels
export type { Language }
