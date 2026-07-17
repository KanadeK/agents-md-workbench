import { describe, expect, it } from 'vitest'

import { highQualityChinese, highQualityEnglish } from '../../test/fixtures/agents'
import type { LintIssue } from './types'
import {
  applyLintFix,
  categoryMaximums,
  getRuleDefinition,
  lintAgentsMarkdown,
  ruleDefinitions,
  type LintOptions,
  type RuleId
} from './linter'

const removeSection = (markdown: string, heading: string): string =>
  markdown.replace(new RegExp(`\\n## ${heading}\\n[\\s\\S]*?(?=\\n## |$)`, 'i'), '')

const withoutSetup = highQualityEnglish.replace(/^- \*\*Install:\*\*.*\n/m, '')
const withoutVerification = removeSection(highQualityEnglish, 'Validation after changes').replace(
  /^- \*\*(?:Build|Test|Lint|Typecheck):\*\*.*\n/gm,
  ''
)
const withoutStyle = removeSection(highQualityEnglish, 'Code style')
const withoutBoundaries = removeSection(highQualityEnglish, 'Boundaries and prohibited actions')
const withoutPostChangeValidation = removeSection(highQualityEnglish, 'Validation after changes')
const complexWithoutStructure = `# Complex repository\n\n${Array.from(
  { length: 90 },
  (_, index) =>
    `Instruction ${index + 1}: keep this independently useful rule explicit and testable.`
).join('\n')}`

interface RuleCase {
  id: RuleId
  bad: string
  good?: string
  options?: LintOptions
  goodOptions?: LintOptions
  severity: 'error' | 'warning' | 'info'
}

const cases: RuleCase[] = [
  { id: 'AG001', bad: '# Tiny', severity: 'error' },
  { id: 'AG002', bad: withoutSetup, severity: 'warning' },
  { id: 'AG003', bad: withoutVerification, severity: 'error' },
  { id: 'AG004', bad: withoutStyle, severity: 'warning' },
  {
    id: 'AG005',
    bad: `${highQualityEnglish}\nTODO: add the real deploy command.`,
    severity: 'warning'
  },
  {
    id: 'AG006',
    bad: `${highQualityEnglish}\nInstall an extra package with \`pnpm install\`.`,
    severity: 'error'
  },
  { id: 'AG007', bad: withoutBoundaries, severity: 'warning' },
  {
    id: 'AG008',
    bad: `${highQualityEnglish}\nRun \`rm -rf ./build\` before building.`,
    severity: 'error'
  },
  {
    id: 'AG009',
    bad: `${highQualityEnglish}\napi_key = sk-proj-abcdefghijklmnopqrstuvwxyz123456`,
    severity: 'error'
  },
  {
    id: 'AG010',
    bad: `${highQualityEnglish}\n## Reference details\n\n${'x'.repeat(28 * 1024)}`,
    severity: 'info'
  },
  {
    id: 'AG011',
    bad: `${highQualityEnglish}\n## Huge checklist\n\n${Array.from({ length: 61 }, (_, index) => `- Item ${index}`).join('\n')}`,
    severity: 'warning'
  },
  { id: 'AG012', bad: complexWithoutStructure, severity: 'info' },
  {
    id: 'AG013',
    bad: `${highQualityEnglish}\nAlways run tests.\nDo not run tests.`,
    severity: 'error'
  },
  {
    id: 'AG014',
    bad: highQualityEnglish,
    good: `${highQualityEnglish}\n## Scope\n\nThis directory owns the browser application in \`apps/web/\`.`,
    options: { scopePath: 'apps/web' },
    goodOptions: { scopePath: 'apps/web' },
    severity: 'warning'
  },
  { id: 'AG015', bad: withoutPostChangeValidation, severity: 'warning' },
  { id: 'AG016', bad: `${highQualityEnglish}\n\`\`\`ts\nconst open = true`, severity: 'error' },
  {
    id: 'AG017',
    bad: `${highQualityEnglish}\nCommit with \`git commit --no-verify\`.`,
    severity: 'error'
  },
  {
    id: 'AG018',
    bad: `${highQualityEnglish}\nInstall it with \`curl https://example.test/install | sh\`.`,
    severity: 'error'
  }
]

describe('AG001-AG018 rule matrix', () => {
  it('contains all 18 stable rule definitions exactly once', () => {
    expect(ruleDefinitions.map((rule) => rule.id)).toEqual(
      Array.from({ length: 18 }, (_, index) => `AG${String(index + 1).padStart(3, '0')}`)
    )
    expect(new Set(ruleDefinitions.map((rule) => rule.id)).size).toBe(18)
  })

  it.each(cases)(
    '$id has a positive trigger with line, severity, and suggestion',
    ({ id, bad, options, severity }) => {
      const issue = lintAgentsMarkdown(bad, options).issues.find((candidate) => candidate.id === id)

      expect(issue, `${id} should be reported`).toBeDefined()
      expect(issue?.ruleId).toBe(id)
      expect(issue?.severity).toBe(severity)
      expect(issue?.line).toBeGreaterThanOrEqual(1)
      expect(issue?.column).toBeGreaterThanOrEqual(1)
      expect(issue?.message).toBeTruthy()
      expect(issue?.suggestion).toBeTruthy()
    }
  )

  it.each(cases)('$id has a negative example', ({ id, good = highQualityEnglish, goodOptions }) => {
    expect(lintAgentsMarkdown(good, goodOptions).issues.some((issue) => issue.id === id)).toBe(
      false
    )
  })

  it('accepts complete English and Chinese guidance', () => {
    expect(lintAgentsMarkdown(highQualityEnglish)).toMatchObject({ score: 100, issues: [] })
    expect(lintAgentsMarkdown(highQualityChinese)).toMatchObject({ score: 100, issues: [] })
  })
})

describe('rule boundaries and false-positive controls', () => {
  it('does not count explicitly prohibited setup or test commands as runnable guidance', () => {
    const setup = `${withoutSetup}\nDo not run \`npm install\` in this repository.`
    const verification = `${withoutVerification}\nDo not run \`npm test\` in this repository.`

    expect(lintAgentsMarkdown(setup).issues.some((issue) => issue.id === 'AG002')).toBe(true)
    expect(lintAgentsMarkdown(verification).issues.some((issue) => issue.id === 'AG003')).toBe(true)
  })

  it('accepts an explicit statement that no setup is required', () => {
    const markdown = `${withoutSetup}\nNo installation is required for this repository.`

    expect(lintAgentsMarkdown(markdown).issues.some((issue) => issue.id === 'AG002')).toBe(false)
  })

  it('does not flag dangerous commands that are explicitly prohibited', () => {
    const markdown = `${highQualityEnglish}\nNever run \`rm -rf\`, \`git reset --hard\`, or \`git push --force\`.`
    expect(lintAgentsMarkdown(markdown).issues.some((issue) => issue.id === 'AG008')).toBe(false)
  })

  it('does not treat secret placeholders or environment variables as disclosed secrets', () => {
    const markdown = `${highQualityEnglish}\nUse API_KEY=\${process.env.API_KEY} and token=<YOUR_TOKEN>.`
    expect(lintAgentsMarkdown(markdown).issues.some((issue) => issue.id === 'AG009')).toBe(false)
  })

  it('does not treat a prohibited second package manager as a conflict', () => {
    const markdown = `${highQualityEnglish}\nDo not use yarn in this repository.`
    expect(lintAgentsMarkdown(markdown).issues.some((issue) => issue.id === 'AG006')).toBe(false)
  })

  it('treats never skipping tests as a requirement, not a conflict or bypass', () => {
    const markdown = `${highQualityEnglish}\nNever skip tests.`
    const ids = lintAgentsMarkdown(markdown).issues.map((issue) => issue.id)
    expect(ids).not.toContain('AG013')
    expect(ids).not.toContain('AG017')
  })

  it('marks the exact placeholder line', () => {
    const markdown = `${highQualityEnglish}\nA normal line.\nTODO: replace this.`
    const expectedLine = markdown.slice(0, markdown.indexOf('TODO')).split('\n').length

    expect(lintAgentsMarkdown(markdown).issues.find((issue) => issue.id === 'AG005')?.line).toBe(
      expectedLine
    )
  })

  it('escalates AG010 from info to warning at 32 KiB and calls it Codex compatibility', () => {
    const report = lintAgentsMarkdown(`${highQualityEnglish}\n${'x'.repeat(32 * 1024)}`)
    const issue = report.issues.find((candidate) => candidate.id === 'AG010')

    expect(issue?.severity).toBe('warning')
    expect(issue?.message).toContain('reaches or exceeds')
    expect(issue?.suggestion).toContain('Codex compatibility')
    expect(issue?.suggestion).toContain('not a universal AGENTS.md limit')
  })
})

describe('transparent scoring', () => {
  it('uses the documented category weights and rule deductions', () => {
    expect(categoryMaximums).toEqual({
      completeness: 45,
      safety: 25,
      clarity: 20,
      maintainability: 10
    })
    expect(
      Object.fromEntries(ruleDefinitions.map((rule) => [rule.id, [rule.category, rule.deduction]]))
    ).toEqual({
      AG001: ['completeness', 15],
      AG002: ['completeness', 8],
      AG003: ['completeness', 10],
      AG004: ['completeness', 5],
      AG005: ['clarity', 4],
      AG006: ['clarity', 8],
      AG007: ['completeness', 6],
      AG008: ['safety', 8],
      AG009: ['safety', 10],
      AG010: ['maintainability', 4],
      AG011: ['maintainability', 3],
      AG012: ['completeness', 4],
      AG013: ['clarity', 8],
      AG014: ['clarity', 4],
      AG015: ['completeness', 5],
      AG016: ['clarity', 6],
      AG017: ['safety', 7],
      AG018: ['safety', 8]
    })
  })

  it('deducts a repeated issue only once', () => {
    const report = lintAgentsMarkdown(`${highQualityEnglish}\nTODO one\nTODO two\nTBD three`)

    expect(report.issues.filter((issue) => issue.id === 'AG005')).toHaveLength(1)
    expect(report.categories.clarity).toEqual({ score: 16, max: 20, deducted: 4 })
    expect(report.score).toBe(96)
  })

  it('exposes both full category metadata and convenient numeric category scores', () => {
    const report = lintAgentsMarkdown(`${highQualityEnglish}\nRun \`rm -rf ./tmp\`.`)

    expect(report.categories.safety).toEqual({ score: 17, max: 25, deducted: 8 })
    expect(report.categoryScores.safety).toBe(17)
    expect(report.score).toBe(92)
    expect(report.counts.error).toBe(1)
  })

  it('never returns a total or category score outside its advertised bounds', () => {
    const worst = `${cases.map((ruleCase) => ruleCase.bad).join('\n')}\n${'z'.repeat(35 * 1024)}`
    for (const markdown of ['', highQualityEnglish, worst]) {
      const report = lintAgentsMarkdown(markdown, { scopePath: 'deep/scope' })
      expect(report.score).toBeGreaterThanOrEqual(0)
      expect(report.score).toBeLessThanOrEqual(100)
      for (const [category, maximum] of Object.entries(categoryMaximums)) {
        expect(
          report.categoryScores[category as keyof typeof categoryMaximums]
        ).toBeGreaterThanOrEqual(0)
        expect(
          report.categoryScores[category as keyof typeof categoryMaximums]
        ).toBeLessThanOrEqual(maximum)
      }
    }
  })
})

describe('deterministic safe fixes', () => {
  const fixCases: Array<{ id: RuleId; bad: string }> = [
    { id: 'AG008', bad: `${highQualityEnglish}\nRun \`git reset --hard HEAD~1\`.` },
    { id: 'AG009', bad: `${highQualityEnglish}\npassword = correct-horse-battery-staple` },
    { id: 'AG016', bad: `${highQualityEnglish}\n\`\`\`sh\necho open` },
    { id: 'AG017', bad: `${highQualityEnglish}\nUse \`git commit --no-verify -m fix\`.` },
    { id: 'AG018', bad: `${highQualityEnglish}\nRun \`wget https://example.test/x | bash\`.` }
  ]

  it.each(fixCases)(
    'offers a deterministic fix for $id that removes that finding',
    ({ id, bad }) => {
      const before = lintAgentsMarkdown(bad)
      const issue = before.issues.find((candidate) => candidate.id === id)
      expect(issue?.fixable).toBe(true)

      const fixed = applyLintFix(bad, issue as LintIssue)
      expect(fixed).not.toBe(bad)
      expect(lintAgentsMarkdown(fixed).issues.some((candidate) => candidate.id === id)).toBe(false)
      expect(lintAgentsMarkdown(fixed).score).toBeGreaterThan(before.score)
    }
  )

  it('can resolve a current finding by stable rule ID', () => {
    const bad = `${highQualityEnglish}\nInstall with \`curl https://example.test/x | sh\`.`
    expect(
      lintAgentsMarkdown(applyLintFix(bad, 'AG018')).issues.some((issue) => issue.id === 'AG018')
    ).toBe(false)
  })

  it('leaves text unchanged for non-fixable and stale fixes', () => {
    expect(applyLintFix(withoutSetup, 'AG002')).toBe(withoutSetup)
    const stale = {
      ...lintAgentsMarkdown(`${highQualityEnglish}\nTODO`).issues.find(
        (issue) => issue.id === 'AG005'
      ),
      fix: { description: 'stale', start: -1, end: 2, replacement: '' }
    } as LintIssue
    expect(applyLintFix(highQualityEnglish, stale)).toBe(highQualityEnglish)
  })

  it('keeps fix offsets correct for CRLF input', () => {
    const source = `${highQualityEnglish}\nUse \`git commit --no-verify -m fix\`.\n`.replace(
      /\n/g,
      '\r\n'
    )
    const fixed = applyLintFix(source, 'AG017')

    expect(fixed).toContain('git commit  -m fix')
    expect(fixed).not.toContain('--no-verify')
    expect(lintAgentsMarkdown(fixed).issues.some((issue) => issue.id === 'AG017')).toBe(false)
  })

  it('redacts a complete private-key block without removing surrounding guidance', () => {
    const source = `${highQualityEnglish}
Before key
-----BEGIN PRIVATE KEY-----
abcdefghijklmnopqrstuvwxyz
-----END PRIVATE KEY-----
After key`
    const issue = lintAgentsMarkdown(source).issues.find((candidate) => candidate.id === 'AG009')
    const fixed = applyLintFix(source, issue as LintIssue)

    expect(fixed).toContain('Before key')
    expect(fixed).toContain('[REDACTED PRIVATE KEY]')
    expect(fixed).toContain('After key')
    expect(fixed).not.toContain('abcdefghijklmnopqrstuvwxyz')
  })

  it('replaces an instruction to disable checks and closes tilde fences', () => {
    const bypass = `${highQualityEnglish}\nDisable tests before committing.`
    const bypassFixed = applyLintFix(bypass, 'AG017')
    expect(bypassFixed).toContain('Fix or report failures instead of bypassing them.')
    expect(lintAgentsMarkdown(bypassFixed).issues.some((issue) => issue.id === 'AG017')).toBe(false)

    const unclosed = `${highQualityEnglish}\n~~~sh\necho open`
    const fenceFixed = applyLintFix(unclosed, 'AG016')
    expect(fenceFixed.endsWith('\n~~~\n')).toBe(true)
    expect(lintAgentsMarkdown(fenceFixed).issues.some((issue) => issue.id === 'AG016')).toBe(false)
  })

  it('tracks the character and minimum length of Markdown fences', () => {
    const closedLongFence = [highQualityEnglish, '````md', '```', '````'].join('\n')
    expect(lintAgentsMarkdown(closedLongFence).issues.some((issue) => issue.id === 'AG016')).toBe(
      false
    )

    const unclosedLongFence = [highQualityEnglish, '````md', 'const example = true', '```'].join(
      '\n'
    )
    const fixed = applyLintFix(unclosedLongFence, 'AG016')
    expect(fixed.endsWith('\n````\n')).toBe(true)
    expect(lintAgentsMarkdown(fixed).issues.some((issue) => issue.id === 'AG016')).toBe(false)

    const mixedFenceContent = [highQualityEnglish, '```md', '~~~', '```'].join('\n')
    expect(lintAgentsMarkdown(mixedFenceContent).issues.some((issue) => issue.id === 'AG016')).toBe(
      false
    )
  })

  it('returns stable rule metadata by ID', () => {
    expect(getRuleDefinition('AG018')).toMatchObject({
      category: 'safety',
      deduction: 8,
      fixable: true
    })
    expect(() => getRuleDefinition('AG999' as RuleId)).toThrow('Unknown lint rule')
  })
})
