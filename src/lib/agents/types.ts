export type Language = 'en' | 'zh-CN'

export type PackageManager = string

export interface ComposerForm {
  projectName: string
  description: string
  language: Language
  techStack: string
  packageManager: PackageManager
  workingDirectory: string
  installCommand: string
  devCommand: string
  buildCommand: string
  testCommand: string
  lintCommand: string
  typecheckCommand: string
  formatCommand: string
  projectStructure: string
  codeStyle: string
  architectureConstraints: string
  protectedAreas: string
  prohibitedActions: string
  validationRequirements: string
  contributionGuidelines: string
  additionalNotes: string
}

export type LintSeverity = 'error' | 'warning' | 'info'
export type ScoreCategory = 'completeness' | 'safety' | 'clarity' | 'maintainability'

export interface LintFix {
  description: string
  start: number
  end: number
  replacement: string
}

export interface LintIssue {
  id: `AG${string}`
  ruleId: `AG${string}`
  severity: LintSeverity
  category: ScoreCategory
  message: string
  suggestion: string
  line: number
  column: number
  deduction: number
  fixable: boolean
  fix?: LintFix
}

export interface CategoryScore {
  score: number
  max: number
  deducted: number
}

export interface LintReport {
  score: number
  categories: Record<ScoreCategory, CategoryScore>
  categoryScores: Record<ScoreCategory, number>
  issues: LintIssue[]
  counts: Record<LintSeverity, number>
}

export type ScopeMode = 'portable' | 'codex'
export type ScopeFileName = 'AGENTS.md' | 'AGENTS.override.md'

export interface ScopeNode {
  id: string
  path: string
  content: string
  fileName?: ScopeFileName
  children?: ScopeNode[]
}

export interface ScopeMergeSource {
  nodeId: string
  path: string
  fileName: ScopeFileName
  content: string
}

export interface ScopeMergeResult {
  content: string
  sources: ScopeMergeSource[]
  sizeBytes: number
  exceedsCodexLimit: boolean
}

export interface ScopeConflict {
  id: string
  parentPath: string
  childPath: string
  message: string
  parentInstruction: string
  childInstruction: string
}

export interface ImportSuggestion {
  field: keyof ComposerForm
  value: string
  source: string
  reason: string
  currentValue?: string
  wouldOverwrite: boolean
}

export interface ProjectFileInput {
  name: string
  content: string
}
