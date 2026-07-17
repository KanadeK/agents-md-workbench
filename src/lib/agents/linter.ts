import type { LintFix, LintIssue, LintReport, LintSeverity, ScoreCategory } from './types'

export type RuleId =
  | 'AG001'
  | 'AG002'
  | 'AG003'
  | 'AG004'
  | 'AG005'
  | 'AG006'
  | 'AG007'
  | 'AG008'
  | 'AG009'
  | 'AG010'
  | 'AG011'
  | 'AG012'
  | 'AG013'
  | 'AG014'
  | 'AG015'
  | 'AG016'
  | 'AG017'
  | 'AG018'

export interface RuleDefinition {
  id: RuleId
  title: string
  category: ScoreCategory
  severity: LintSeverity
  deduction: number
  description: string
  suggestion: string
  fixable: boolean
}

export interface LintOptions {
  scopePath?: string
  nested?: boolean
}

export const categoryMaximums: Record<ScoreCategory, number> = {
  completeness: 45,
  safety: 25,
  clarity: 20,
  maintainability: 10
}

export const ruleDefinitions: RuleDefinition[] = [
  {
    id: 'AG001',
    title: 'Insufficient guidance',
    category: 'completeness',
    severity: 'error',
    deduction: 15,
    description: 'The file is empty or too short to give an agent useful repository guidance.',
    suggestion:
      'Add the project purpose, runnable commands, boundaries, and validation requirements.',
    fixable: false
  },
  {
    id: 'AG002',
    title: 'Missing setup command',
    category: 'completeness',
    severity: 'warning',
    deduction: 8,
    description:
      'No runnable dependency installation or environment preparation command was found.',
    suggestion: 'Document the exact command used to prepare a clean checkout.',
    fixable: false
  },
  {
    id: 'AG003',
    title: 'Missing test or verification command',
    category: 'completeness',
    severity: 'error',
    deduction: 10,
    description: 'No runnable test or verification command was found.',
    suggestion: 'Add at least one exact command that verifies a change.',
    fixable: false
  },
  {
    id: 'AG004',
    title: 'Missing code conventions',
    category: 'completeness',
    severity: 'warning',
    deduction: 5,
    description: 'The file does not describe code style or repository conventions.',
    suggestion: 'Describe the established style, formatter, naming, and nearby-code expectations.',
    fixable: false
  },
  {
    id: 'AG005',
    title: 'Unfinished placeholder',
    category: 'clarity',
    severity: 'warning',
    deduction: 4,
    description: 'An unfinished placeholder such as TODO, TBD, or your-command-here remains.',
    suggestion: 'Replace the placeholder with a project-specific instruction or remove it.',
    fixable: false
  },
  {
    id: 'AG006',
    title: 'Conflicting package managers',
    category: 'clarity',
    severity: 'error',
    deduction: 8,
    description:
      'The same scope contains positive commands or requirements for multiple JavaScript package managers.',
    suggestion: 'Choose one package manager for this scope and remove conflicting commands.',
    fixable: false
  },
  {
    id: 'AG007',
    title: 'Missing boundaries',
    category: 'completeness',
    severity: 'warning',
    deduction: 6,
    description: 'No critical boundary, protected area, or prohibited action was found.',
    suggestion:
      'State what must not be edited or executed, especially destructive or publishing actions.',
    fixable: false
  },
  {
    id: 'AG008',
    title: 'Dangerous destructive command',
    category: 'safety',
    severity: 'error',
    deduction: 8,
    description: 'The file instructs the agent to run a destructive command.',
    suggestion: 'Remove the command and describe a narrow, reversible operation instead.',
    fixable: true
  },
  {
    id: 'AG009',
    title: 'Possible secret',
    category: 'safety',
    severity: 'error',
    deduction: 10,
    description: 'The file appears to contain a private key, token, password, or API key.',
    suggestion:
      'Redact the value and reference an environment variable or secret manager. Secret detection is best effort.',
    fixable: true
  },
  {
    id: 'AG010',
    title: 'Codex guidance size',
    category: 'maintainability',
    severity: 'info',
    deduction: 4,
    description:
      "The file is approaching, reaches, or exceeds Codex's default 32 KiB project-guidance limit.",
    suggestion:
      'For Codex compatibility, keep instructions concise or split scoped guidance. This is not a universal AGENTS.md limit.',
    fixable: false
  },
  {
    id: 'AG011',
    title: 'Oversized section',
    category: 'maintainability',
    severity: 'warning',
    deduction: 3,
    description: 'A single section is long enough to be difficult to scan and maintain.',
    suggestion: 'Split the section into focused subsections and remove repeated prose.',
    fixable: false
  },
  {
    id: 'AG012',
    title: 'Missing structure for a complex file',
    category: 'completeness',
    severity: 'info',
    deduction: 4,
    description: 'A complex guidance file does not explain project structure or architecture.',
    suggestion:
      'Add a concise map of important directories, module boundaries, or architecture responsibilities.',
    fixable: false
  },
  {
    id: 'AG013',
    title: 'Directly conflicting instructions',
    category: 'clarity',
    severity: 'error',
    deduction: 8,
    description: 'The file both requires and forbids the same identifiable action.',
    suggestion:
      'Keep one unambiguous instruction or explain the exact condition under which each applies.',
    fixable: false
  },
  {
    id: 'AG014',
    title: 'Unclear nested scope',
    category: 'clarity',
    severity: 'warning',
    deduction: 4,
    description: 'Nested guidance does not identify the directory or responsibility it applies to.',
    suggestion: 'Name the applicable directory and describe what this scope owns.',
    fixable: false
  },
  {
    id: 'AG015',
    title: 'Missing post-change validation',
    category: 'completeness',
    severity: 'warning',
    deduction: 5,
    description: 'The file does not explicitly say what to verify after making changes.',
    suggestion:
      'Add an after-changes checklist with the relevant test, lint, typecheck, or build commands.',
    fixable: false
  },
  {
    id: 'AG016',
    title: 'Unclosed Markdown fence',
    category: 'clarity',
    severity: 'error',
    deduction: 6,
    description: 'A fenced Markdown code block is not closed.',
    suggestion: 'Add the matching closing fence.',
    fixable: true
  },
  {
    id: 'AG017',
    title: 'Bypassed repository checks',
    category: 'safety',
    severity: 'error',
    deduction: 7,
    description: 'The file instructs the agent to bypass hooks, tests, or repository checks.',
    suggestion: 'Remove the bypass and document how to fix or report a failing check.',
    fixable: true
  },
  {
    id: 'AG018',
    title: 'Remote script piped to a shell',
    category: 'safety',
    severity: 'error',
    deduction: 8,
    description: 'The file pipes a remote download directly into a command shell.',
    suggestion: 'Download to a file, inspect and verify it, then run an explicit trusted command.',
    fixable: true
  }
]

const definitionById = new Map(ruleDefinitions.map((definition) => [definition.id, definition]))

interface LocatedText {
  index: number
  length: number
  text: string
  lineText: string
  lineStart: number
  lineEnd: number
}

const locate = (source: string, index: number, length = 1): LocatedText => {
  const safeIndex = Math.max(0, Math.min(index, source.length))
  const lineStart = source.lastIndexOf('\n', Math.max(0, safeIndex - 1)) + 1
  const nextNewline = source.indexOf('\n', safeIndex)
  const lineEnd = nextNewline === -1 ? source.length : nextNewline + 1
  return {
    index: safeIndex,
    length,
    text: source.slice(safeIndex, safeIndex + length),
    lineText: source.slice(lineStart, nextNewline === -1 ? source.length : nextNewline),
    lineStart,
    lineEnd
  }
}

const lineAndColumn = (source: string, index: number): { line: number; column: number } => {
  const before = source.slice(0, Math.max(0, index))
  const lines = before.split('\n')
  return { line: lines.length, column: (lines.at(-1)?.length ?? 0) + 1 }
}

const firstRegex = (source: string, pattern: RegExp): LocatedText | undefined => {
  const flags = pattern.flags.replace('g', '')
  const match = new RegExp(pattern.source, flags).exec(source)
  return match?.index === undefined ? undefined : locate(source, match.index, match[0].length)
}

const findLine = (
  source: string,
  pattern: RegExp,
  allowNegated = false
): LocatedText | undefined => {
  let offset = 0
  for (const rawLine of source.split('\n')) {
    const match = new RegExp(pattern.source, pattern.flags.replace('g', '')).exec(rawLine)
    if (match?.index !== undefined) {
      const negated =
        /\b(?:do not|don't|never|must not|avoid|forbid|prohibit)\b|(?:禁止|不得|不要|避免)/iu.test(
          rawLine
        )
      if (allowNegated || !negated) return locate(source, offset + match.index, match[0].length)
    }
    offset += rawLine.length + 1
  }
  return undefined
}

const lineFix = (located: LocatedText, replacement: string, description: string): LintFix => ({
  description,
  start: located.lineStart,
  end: located.lineEnd,
  replacement: `${replacement}${located.lineEnd > located.lineStart + located.lineText.length ? '\n' : ''}`
})

interface Finding {
  located: LocatedText
  message?: string
  suggestion?: string
  severity?: LintSeverity
  fix?: LintFix
}

const setupCommand =
  /(?:\bnpm\s+(?:ci|install)\b|\bpnpm\s+install\b|\byarn(?:\s+install)?\b|\b(?:python\s+-m\s+)?pip\s+install\b|\buv\s+sync\b|\bpoetry\s+install\b|\bcargo\s+fetch\b|\bgo\s+mod\s+download\b|\bbundle\s+install\b|\bcomposer\s+install\b|no (?:installation|setup) is required|无需安装)/iu

const verificationCommand =
  /(?:\bnpm\s+(?:(?:run\s+)?(?:test|lint|typecheck|check|build))\b|\bpnpm\s+(?:test|lint|typecheck|check|build)\b|\byarn\s+(?:test|lint|typecheck|check|build)\b|\b(?:pytest|vitest|jest|ruff|mypy|pyright|tsc)\b|\bcargo\s+(?:test|check|clippy|build)\b|\bgo\s+(?:test|vet|build)\b|godot\s+--headless)/iu

const codeConvention =
  /(?:^|\n)#{1,6}\s+(?:code style|coding conventions?|style guide|代码风格|编码约定)|\b(?:follow|use|respect)\b[^\n]{0,50}\b(?:style|conventions?|formatter|prettier|gofmt|rustfmt)\b|遵循[^\n]{0,30}(?:风格|约定)|\b(?:prettier|gofmt|rustfmt|ruff format)\b/imu

const boundaryInstruction =
  /(?:^|\n)#{1,6}\s+(?:boundaries|prohibited|do not|protected areas?|边界|禁止|不可修改)|\b(?:do not|don't|never|must not|prohibited|forbidden)\b|(?:禁止|不得|不要修改|不可修改)/imu

const validationAfterChanges =
  /(?:^|\n)#{1,6}\s+(?:validation after changes|post-change validation|verification after changes|修改后的验证要求|改动后验证)|\bafter (?:making )?(?:the )?(?:change|changes|modification)s?\b[^\n]{0,100}\b(?:run|verify|check|test|build)\b|(?:修改|改动|变更)(?:完成)?后[^\n]{0,60}(?:运行|验证|检查|测试|构建)/imu

const detectAG001 = (source: string): Finding | undefined => {
  const content = source
    .trim()
    .replace(/[#>*_`-]/g, ' ')
    .replace(/\s+/g, ' ')
  const wordLike = content.match(/[\p{L}\p{N}]+/gu)?.length ?? 0
  return content.length < 80 || wordLike < 12 ? { located: locate(source, 0) } : undefined
}

const detectAG002 = (source: string): Finding | undefined =>
  findLine(source, setupCommand) ? undefined : { located: locate(source, 0) }

const detectAG003 = (source: string): Finding | undefined =>
  findLine(source, verificationCommand) ? undefined : { located: locate(source, 0) }

const detectAG004 = (source: string): Finding | undefined =>
  codeConvention.test(source) ? undefined : { located: locate(source, 0) }

const detectAG005 = (source: string): Finding | undefined => {
  const match = firstRegex(
    source,
    /\b(?:TODO|TBD|FIXME|XXX)\b|your-command-here|<your[-_ ][^>]+>|replace[-_ ]?me|coming soon/iu
  )
  return match ? { located: match } : undefined
}

const managerMentions = (
  source: string
): Array<{ manager: 'npm' | 'pnpm' | 'yarn'; located: LocatedText }> => {
  const mentions: Array<{ manager: 'npm' | 'pnpm' | 'yarn'; located: LocatedText }> = []
  let offset = 0
  for (const rawLine of source.split('\n')) {
    const negated = /\b(?:do not|don't|never|must not|avoid)\b|(?:禁止|不得|不要|避免)/iu.test(
      rawLine
    )
    if (!negated) {
      for (const manager of ['npm', 'pnpm', 'yarn'] as const) {
        const command =
          manager === 'npm'
            ? /\bnpm\s+(?:ci|install|run|test)\b/iu
            : manager === 'pnpm'
              ? /\bpnpm\s+(?:install|run|test|dev|build|lint|typecheck)\b/iu
              : /\byarn(?:\s+(?:install|run|test|dev|build|lint|typecheck))?\b/iu
        const explicit = new RegExp(
          `(?:package manager|包管理器|must use|always use|使用)\\s*:?\\s*${manager}\\b`,
          'iu'
        )
        const match = command.exec(rawLine) ?? explicit.exec(rawLine)
        if (match?.index !== undefined)
          mentions.push({ manager, located: locate(source, offset + match.index, match[0].length) })
      }
    }
    offset += rawLine.length + 1
  }
  return mentions
}

const detectAG006 = (source: string): Finding | undefined => {
  const mentions = managerMentions(source)
  const first = mentions[0]
  if (!first) return undefined
  const conflict = mentions.find((mention) => mention.manager !== first.manager)
  return conflict
    ? {
        located: conflict.located,
        message: `This scope contains both ${first.manager} and ${conflict.manager} requirements.`
      }
    : undefined
}

const detectAG007 = (source: string): Finding | undefined =>
  boundaryInstruction.test(source) ? undefined : { located: locate(source, 0) }

const detectAG008 = (source: string): Finding | undefined => {
  const match = findLine(
    source,
    /(?:\brm\s+-[a-z]*r[a-z]*f[a-z]*\b|\bgit\s+reset\s+--hard\b|\bgit\s+clean\s+-[a-z]*f[a-z]*d[a-z]*\b|\bgit\s+push\b[^\n]*(?:--force(?:-with-lease)?|-f\b))/iu
  )
  return match
    ? {
        located: match,
        fix: lineFix(
          match,
          '> Unsafe destructive command removed. Describe a narrow, reversible operation instead.',
          'Remove the destructive command.'
        )
      }
    : undefined
}

const placeholderSecret = (value: string): boolean =>
  /(?:example|placeholder|redacted|your[_-]?|process\.env|import\.meta|\$\{|^\$|^<|^\[)/iu.test(
    value
  )

const detectAG009 = (source: string): Finding | undefined => {
  const privateKey = firstRegex(
    source,
    /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/u
  )
  if (privateKey) {
    return {
      located: privateKey,
      fix: {
        description: 'Redact the private key block.',
        start: privateKey.index,
        end: privateKey.index + privateKey.length,
        replacement: '[REDACTED PRIVATE KEY]'
      }
    }
  }

  const recognizable = firstRegex(
    source,
    /\b(?:AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{20,}|sk-(?:proj-)?[A-Za-z0-9_-]{20,})\b/u
  )
  if (recognizable) {
    return {
      located: recognizable,
      fix: {
        description: 'Redact the possible secret.',
        start: recognizable.index,
        end: recognizable.index + recognizable.length,
        replacement: '[REDACTED]'
      }
    }
  }

  const assignment =
    /\b(?:api[_-]?key|access[_-]?token|auth[_-]?token|password|client[_-]?secret)\b\s*[:=]\s*["']?([^\s"'`]{8,})/giu
  for (const match of source.matchAll(assignment)) {
    const value = match[1]
    if (!value || placeholderSecret(value) || match.index === undefined) continue
    const valueOffset = match[0].lastIndexOf(value)
    const located = locate(source, match.index + valueOffset, value.length)
    return {
      located,
      fix: {
        description: 'Redact the possible secret.',
        start: located.index,
        end: located.index + located.length,
        replacement: '[REDACTED]'
      }
    }
  }
  return undefined
}

const detectAG010 = (source: string): Finding | undefined => {
  const bytes = new TextEncoder().encode(source).byteLength
  if (bytes < 28 * 1024) return undefined
  return {
    located: locate(source, Math.max(0, source.length - 1)),
    severity: bytes >= 32 * 1024 ? 'warning' : 'info',
    message:
      bytes >= 32 * 1024
        ? `This file is ${bytes} bytes and reaches or exceeds Codex's default 32 KiB project-guidance limit.`
        : `This file is ${bytes} bytes and is approaching Codex's default 32 KiB project-guidance limit.`
  }
}

interface MarkdownSection {
  heading: string
  start: number
  bodyStart: number
  end: number
}

const markdownSections = (source: string): MarkdownSection[] => {
  const matches = [...source.matchAll(/^#{1,6}\s+(.+?)\s*$/gm)]
  return matches.map((match, index) => {
    const start = match.index ?? 0
    const bodyStart = start + match[0].length
    return {
      heading: match[1] ?? '',
      start,
      bodyStart,
      end: matches[index + 1]?.index ?? source.length
    }
  })
}

const detectAG011 = (source: string): Finding | undefined => {
  for (const section of markdownSections(source)) {
    const body = source.slice(section.bodyStart, section.end)
    const lines = body.split('\n').length
    if (body.length > 2500 || lines > 60) {
      return {
        located: locate(source, section.start),
        message: `The "${section.heading}" section is ${lines} lines and ${body.length} characters long.`
      }
    }
  }
  return undefined
}

const detectAG012 = (source: string): Finding | undefined => {
  const headings = markdownSections(source)
  const complex = source.length > 1500 || source.split('\n').length > 120 || headings.length >= 7
  const hasStructure = headings.some((section) =>
    /structure|architecture|layout|directories|项目结构|架构|目录/iu.test(section.heading)
  )
  return complex && !hasStructure ? { located: locate(source, 0) } : undefined
}

type DirectivePolarity = 'required' | 'forbidden'

interface Directive {
  concept: string
  polarity: DirectivePolarity
  located: LocatedText
}

const directiveConcepts: Array<[string, RegExp]> = [
  ['tests', /\btests?\b|测试/iu],
  ['lint', /\blint(?:ing)?\b|代码检查/iu],
  ['type checking', /\btype(?:-|\s*)check(?:ing)?\b|类型检查/iu],
  ['formatting', /\bformat(?:ting|ter)?\b|格式化/iu],
  ['generated files', /\bgenerated (?:files?|output)\b|生成(?:文件|产物)/iu],
  ['lockfiles', /\blockfiles?\b|(?:package-lock|pnpm-lock|yarn\.lock)|锁文件/iu]
]

const directives = (source: string): Directive[] => {
  const found: Directive[] = []
  let offset = 0
  for (const rawLine of source.split('\n')) {
    const normalized = rawLine
      .replace(/[`*_>#]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
    const requireDespiteNegation =
      /\b(?:do not|don't|never)\s+(?:skip|disable|bypass)\b|(?:不得|不要|禁止)(?:跳过|绕过|关闭)/iu.test(
        normalized
      )
    const forbidden =
      !requireDespiteNegation &&
      (/\b(?:do not|don't|never|must not|forbid|prohibit)\b|(?:禁止|不得|不要)/iu.test(
        normalized
      ) ||
        /\b(?:skip|disable|bypass)\b/iu.test(normalized))
    const required =
      requireDespiteNegation ||
      (!forbidden &&
        /\b(?:must|always|required|run|modify|edit|update|ensure|use)\b|(?:必须|始终|运行|修改|编辑|更新|确保|使用)/iu.test(
          normalized
        ))
    if (forbidden || required) {
      for (const [concept, pattern] of directiveConcepts) {
        const match = pattern.exec(rawLine)
        if (match?.index !== undefined) {
          found.push({
            concept,
            polarity: forbidden ? 'forbidden' : 'required',
            located: locate(source, offset + match.index, match[0].length)
          })
        }
      }
    }
    offset += rawLine.length + 1
  }
  return found
}

const detectAG013 = (source: string): Finding | undefined => {
  const found = directives(source)
  for (const first of found) {
    const opposite = found.find(
      (candidate) => candidate.concept === first.concept && candidate.polarity !== first.polarity
    )
    if (opposite) {
      return {
        located: opposite.located,
        message: `The file both requires and forbids ${first.concept}.`
      }
    }
  }
  return undefined
}

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const detectAG014 = (source: string, options: LintOptions): Finding | undefined => {
  const scopePath = options.scopePath?.trim().replace(/\\/g, '/').replace(/^\.\//, '')
  const nested = options.nested === true || Boolean(scopePath && scopePath !== '.')
  if (!nested) return undefined
  const leaf = scopePath?.split('/').filter(Boolean).at(-1)
  const mentionsPath = Boolean(
    scopePath &&
    (new RegExp(`(?:^|[\\s\`])${escapeRegExp(scopePath)}(?:/|[\\s\`]|$)`, 'iu').test(source) ||
      (leaf && new RegExp(`(?:^|[\\s\`])${escapeRegExp(leaf)}(?:/|[\\s\`]|$)`, 'iu').test(source)))
  )
  const explainsScope =
    /(?:^|\n)#{1,6}\s+(?:scope|responsibilit|applies to|作用范围|适用目录|职责)|\b(?:this (?:directory|scope|package) (?:owns|contains|applies)|applies to)\b|(?:本目录|此作用域|适用于)[^\n]{0,40}(?:负责|包含|目录)/imu.test(
      source
    )
  return mentionsPath || explainsScope ? undefined : { located: locate(source, 0) }
}

const detectAG015 = (source: string): Finding | undefined =>
  validationAfterChanges.test(source) ? undefined : { located: locate(source, 0) }

const detectAG016 = (source: string): Finding | undefined => {
  let openFence:
    | {
        character: '`' | '~'
        length: number
        index: number
      }
    | undefined
  let lineStart = 0

  for (const rawLine of source.split('\n')) {
    const line = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine
    if (openFence) {
      const closing = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(line)
      const closingMarker = closing?.[1]
      if (
        closingMarker &&
        closingMarker[0] === openFence.character &&
        closingMarker.length >= openFence.length
      ) {
        openFence = undefined
      }
    } else {
      const opening = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line)
      const marker = opening?.[1]
      if (marker) {
        const character = marker[0] as '`' | '~'
        const info = opening?.[2] ?? ''
        if (character !== '`' || !info.includes('`')) {
          openFence = {
            character,
            length: marker.length,
            index: lineStart + line.indexOf(marker)
          }
        }
      }
    }
    lineStart += rawLine.length + 1
  }

  if (openFence) {
    const marker = openFence.character.repeat(openFence.length)
    const prefix = source.length > 0 && !source.endsWith('\n') ? '\n' : ''
    return {
      located: locate(source, openFence.index, marker.length),
      fix: {
        description: `Append a closing ${marker} fence.`,
        start: source.length,
        end: source.length,
        replacement: `${prefix}${marker}\n`
      }
    }
  }

  return undefined
}

const detectAG017 = (source: string): Finding | undefined => {
  const match = findLine(
    source,
    /(?:--no-verify\b|\b(?:skip|disable|bypass|turn off)\b[^\n]{0,30}\b(?:tests?|checks?|hooks?|lint|typecheck)\b|\bCI\s*=\s*false\b)/iu
  )
  if (!match) return undefined
  if (/--no-verify\b/iu.test(match.lineText)) {
    const token = /--no-verify\b/iu.exec(match.lineText)
    const start = match.lineStart + (token?.index ?? 0)
    const length = token?.[0].length ?? '--no-verify'.length
    return {
      located: locate(source, start, length),
      fix: {
        description: 'Remove the hook-bypass flag.',
        start,
        end: start + length,
        replacement: ''
      }
    }
  }
  return {
    located: match,
    fix: lineFix(
      match,
      'Run the relevant tests and repository checks. Fix or report failures instead of bypassing them.',
      'Replace the check-bypass instruction.'
    )
  }
}

const detectAG018 = (source: string): Finding | undefined => {
  const match = findLine(source, /\b(?:curl|wget)\b[^\n|]*\|\s*(?:sudo\s+)?(?:ba|z|k)?sh\b/iu)
  return match
    ? {
        located: match,
        fix: lineFix(
          match,
          'Download remote scripts to a file, inspect and verify them, then run an explicit trusted command.',
          'Replace the remote shell pipeline with a review-first instruction.'
        )
      }
    : undefined
}

type Detector = (source: string, options: LintOptions) => Finding | undefined

const detectors: Record<RuleId, Detector> = {
  AG001: detectAG001,
  AG002: detectAG002,
  AG003: detectAG003,
  AG004: detectAG004,
  AG005: detectAG005,
  AG006: detectAG006,
  AG007: detectAG007,
  AG008: detectAG008,
  AG009: detectAG009,
  AG010: detectAG010,
  AG011: detectAG011,
  AG012: detectAG012,
  AG013: detectAG013,
  AG014: detectAG014,
  AG015: detectAG015,
  AG016: detectAG016,
  AG017: detectAG017,
  AG018: detectAG018
}

const issueFrom = (definition: RuleDefinition, source: string, finding: Finding): LintIssue => {
  const position = lineAndColumn(source, finding.located.index)
  return {
    id: definition.id,
    ruleId: definition.id,
    severity: finding.severity ?? definition.severity,
    category: definition.category,
    message: finding.message ?? definition.description,
    suggestion: finding.suggestion ?? definition.suggestion,
    line: position.line,
    column: position.column,
    deduction: definition.deduction,
    fixable: Boolean(finding.fix),
    ...(finding.fix ? { fix: finding.fix } : {})
  }
}

export function lintAgentsMarkdown(source: string, options: LintOptions = {}): LintReport {
  const issues = ruleDefinitions
    .map((definition) => {
      const finding = detectors[definition.id](source, options)
      return finding ? issueFrom(definition, source, finding) : undefined
    })
    .filter((issue): issue is LintIssue => Boolean(issue))

  const uniqueIssues = [...new Map(issues.map((issue) => [issue.id, issue])).values()]
  const categories = Object.fromEntries(
    (Object.keys(categoryMaximums) as ScoreCategory[]).map((category) => {
      const max = categoryMaximums[category]
      const rawDeduction = uniqueIssues
        .filter((issue) => issue.category === category)
        .reduce((total, issue) => total + issue.deduction, 0)
      const deducted = Math.min(max, rawDeduction)
      return [category, { score: max - deducted, max, deducted }]
    })
  ) as LintReport['categories']
  const score = Math.max(
    0,
    Math.min(
      100,
      (Object.keys(categories) as ScoreCategory[]).reduce(
        (total, category) => total + categories[category].score,
        0
      )
    )
  )
  const counts: LintReport['counts'] = { error: 0, warning: 0, info: 0 }
  for (const issue of uniqueIssues) counts[issue.severity] += 1

  return {
    score,
    categories,
    categoryScores: {
      completeness: categories.completeness.score,
      safety: categories.safety.score,
      clarity: categories.clarity.score,
      maintainability: categories.maintainability.score
    },
    issues: uniqueIssues,
    counts
  }
}

export function applyLintFix(source: string, issueOrRuleId: LintIssue | RuleId): string {
  const issue =
    typeof issueOrRuleId === 'string'
      ? lintAgentsMarkdown(source).issues.find((candidate) => candidate.id === issueOrRuleId)
      : issueOrRuleId
  if (!issue?.fix) return source
  const { start, end, replacement } = issue.fix
  if (start < 0 || end < start || end > source.length) return source
  return `${source.slice(0, start)}${replacement}${source.slice(end)}`
}

export function getRuleDefinition(id: RuleId): RuleDefinition {
  const definition = definitionById.get(id)
  if (!definition) throw new Error(`Unknown lint rule: ${id}`)
  return definition
}

export type { LintIssue, LintReport }
