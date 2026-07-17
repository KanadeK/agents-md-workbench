import { describe, expect, it } from 'vitest'

import { highQualityEnglish } from '../../test/fixtures/agents'
import {
  defaultComposerForm,
  emptyComposerForm,
  generateAgentsMarkdown,
  parseAgentsMarkdown
} from './composer'

describe('AGENTS.md composer', () => {
  it('generates actionable English Markdown', () => {
    const markdown = generateAgentsMarkdown(defaultComposerForm)

    expect(markdown).toContain('# My Project - AGENTS.md')
    expect(markdown).toContain('## Commands')
    expect(markdown).toContain('- **Test:** `npm test`')
    expect(markdown).toContain('## Validation after changes')
    expect(markdown.endsWith('\n')).toBe(true)
  })

  it('generates simplified Chinese Markdown independently from the UI language', () => {
    const markdown = generateAgentsMarkdown({
      ...defaultComposerForm,
      language: 'zh-CN',
      projectName: '示例项目',
      description: '这是一个完全在浏览器本地运行的工具。',
      validationRequirements: '修改后运行测试和类型检查。'
    })

    expect(markdown).toContain('# 示例项目 - AGENTS.md')
    expect(markdown).toContain('## 项目概览')
    expect(markdown).toContain('## 常用命令')
    expect(markdown).toContain('## 修改后的验证要求')
    expect(markdown).not.toContain('## Project overview')
  })

  it('omits every empty section instead of emitting decorative headings', () => {
    const markdown = generateAgentsMarkdown({ ...emptyComposerForm, projectName: 'Minimal' })

    expect(markdown).toBe('# Minimal - AGENTS.md\n')
    expect(markdown).not.toContain('##')
  })

  it('omits only empty command rows and keeps populated rows', () => {
    const markdown = generateAgentsMarkdown({
      ...emptyComposerForm,
      projectName: 'Commands',
      testCommand: 'go test ./...'
    })

    expect(markdown).toContain('## Commands')
    expect(markdown).toContain('- **Test:** `go test ./...`')
    expect(markdown).not.toContain('Install')
  })

  it('parses a generated file back into editable fields', () => {
    const original = {
      ...defaultComposerForm,
      projectName: 'Round trip',
      additionalNotes: 'Keep examples deterministic.'
    }
    const parsed = parseAgentsMarkdown(generateAgentsMarkdown(original))

    expect(parsed.projectName).toBe('Round trip')
    expect(parsed.techStack).toBe(original.techStack)
    expect(parsed.packageManager).toBe('npm')
    expect(parsed.installCommand).toBe('npm install')
    expect(parsed.testCommand).toBe('npm test')
    expect(parsed.validationRequirements).toContain('After changes')
    expect(parsed.additionalNotes).toBe('Keep examples deterministic.')
  })

  it('round-trips generated Chinese commands, boundaries, and notes', () => {
    const original = {
      ...defaultComposerForm,
      language: 'zh-CN' as const,
      projectName: '往返测试',
      description: '验证中文字段解析。',
      workingDirectory: './应用',
      protectedAreas: '不要修改生成目录。',
      prohibitedActions: '禁止发布或强制推送。',
      additionalNotes: '示例必须保持确定性。'
    }
    const parsed = parseAgentsMarkdown(generateAgentsMarkdown(original))

    expect(parsed).toMatchObject({
      language: 'zh-CN',
      projectName: original.projectName,
      description: original.description,
      workingDirectory: original.workingDirectory,
      testCommand: original.testCommand,
      protectedAreas: original.protectedAreas,
      prohibitedActions: original.prohibitedActions,
      additionalNotes: original.additionalNotes
    })
  })

  it('falls back to English labels for an unsupported runtime language value', () => {
    const markdown = generateAgentsMarkdown({
      ...emptyComposerForm,
      language: 'unsupported' as never,
      description: 'Runtime data may predate the current schema.'
    })

    expect(markdown).toContain('## Project overview')
    expect(markdown).not.toContain('## 项目概览')
  })

  it('parses a pre-existing non-generated AGENTS.md', () => {
    const parsed = parseAgentsMarkdown(highQualityEnglish)

    expect(parsed.projectName).toBe('Acme Workbench')
    expect(parsed.description).toContain('local-first')
    expect(parsed.techStack).toContain('React')
    expect(parsed.workingDirectory).toBe('./')
    expect(parsed.buildCommand).toBe('npm run build')
    expect(parsed.codeStyle).toContain('TypeScript conventions')
    expect(parsed.protectedAreas).toContain('generated files')
  })

  it('detects Chinese input and preserves unknown sections as notes', () => {
    const parsed = parseAgentsMarkdown(
      `# 现有项目\n\n项目说明。\n\n## 自定义规则\n\n保留这段内容。`
    )

    expect(parsed.language).toBe('zh-CN')
    expect(parsed.projectName).toBe('现有项目')
    expect(parsed.description).toBe('项目说明。')
    expect(parsed.additionalNotes).toContain('## 自定义规则')
  })

  it('parses a BOM-prefixed override title and unlabeled commands', () => {
    const parsed = parseAgentsMarkdown(
      '\uFEFF# Payments - AGENTS.override.md\n\n' +
        '## Commands\n\n' +
        '- `go mod download`\n' +
        '- `go test ./...`\n\n' +
        '## Scope\n\nThis directory owns payments.'
    )

    expect(parsed.projectName).toBe('Payments')
    expect(parsed.installCommand).toBe('go mod download')
    expect(parsed.testCommand).toBe('go test ./...')
    expect(parsed.additionalNotes).toContain('## Scope')
  })
})
