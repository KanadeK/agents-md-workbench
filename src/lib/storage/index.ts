import { defaultComposerForm } from '../agents/composer'
import { validateScopePath } from '../agents/scope'
import type { ComposerForm, Language, ScopeMode, ScopeNode } from '../agents/types'

export const STORAGE_SCHEMA_VERSION = 2 as const
export const STORAGE_KEY = 'agents-md-workbench:state:v2'
export const LEGACY_STORAGE_KEYS = ['agents-md-workbench:state:v1', 'agents-md-workbench'] as const

export type ThemePreference = 'system' | 'light' | 'dark'

export interface WorkbenchStorageState {
  version: typeof STORAGE_SCHEMA_VERSION
  composer: ComposerForm
  linterContent: string
  scopeNodes: ScopeNode[]
  scopeMode: ScopeMode
  uiLanguage: Language
  theme: ThemePreference
}

interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export const createDefaultStorageState = (): WorkbenchStorageState => ({
  version: STORAGE_SCHEMA_VERSION,
  composer: { ...defaultComposerForm },
  linterContent: '',
  scopeNodes: [],
  scopeMode: 'portable',
  uiLanguage: 'en',
  theme: 'system'
})

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value && typeof value === 'object' && !Array.isArray(value))

const asString = (value: unknown, fallback = ''): string =>
  typeof value === 'string' ? value : fallback

const asLanguage = (value: unknown): Language =>
  value === 'zh' || value === 'zh-CN' ? 'zh-CN' : 'en'

const asTheme = (value: unknown): ThemePreference =>
  value === 'light' || value === 'dark' || value === 'system' ? value : 'system'

const asScopeMode = (value: unknown): ScopeMode => (value === 'codex' ? 'codex' : 'portable')

const migrateComposer = (value: unknown): ComposerForm => {
  if (!isRecord(value)) return { ...defaultComposerForm }
  const fallback = defaultComposerForm
  return {
    projectName: asString(value.projectName ?? value.name, fallback.projectName),
    description: asString(value.description ?? value.projectDescription, fallback.description),
    language: asLanguage(value.language ?? value.outputLanguage ?? fallback.language),
    techStack: asString(value.techStack ?? value.stack, fallback.techStack),
    packageManager: asString(value.packageManager, fallback.packageManager),
    workingDirectory: asString(value.workingDirectory ?? value.workdir, fallback.workingDirectory),
    installCommand: asString(value.installCommand ?? value.install, fallback.installCommand),
    devCommand: asString(value.devCommand ?? value.dev, fallback.devCommand),
    buildCommand: asString(value.buildCommand ?? value.build, fallback.buildCommand),
    testCommand: asString(value.testCommand ?? value.test, fallback.testCommand),
    lintCommand: asString(value.lintCommand ?? value.lint, fallback.lintCommand),
    typecheckCommand: asString(
      value.typecheckCommand ?? value.typecheck,
      fallback.typecheckCommand
    ),
    formatCommand: asString(value.formatCommand ?? value.format, fallback.formatCommand),
    projectStructure: asString(
      value.projectStructure ?? value.structure,
      fallback.projectStructure
    ),
    codeStyle: asString(value.codeStyle ?? value.style, fallback.codeStyle),
    architectureConstraints: asString(
      value.architectureConstraints ?? value.architecture,
      fallback.architectureConstraints
    ),
    protectedAreas: asString(value.protectedAreas ?? value.doNotModify, fallback.protectedAreas),
    prohibitedActions: asString(
      value.prohibitedActions ?? value.prohibitions,
      fallback.prohibitedActions
    ),
    validationRequirements: asString(
      value.validationRequirements ?? value.validation,
      fallback.validationRequirements
    ),
    contributionGuidelines: asString(
      value.contributionGuidelines ?? value.contribution,
      fallback.contributionGuidelines
    ),
    additionalNotes: asString(value.additionalNotes ?? value.notes, fallback.additionalNotes)
  }
}

const migrateNode = (value: unknown, indexPath: string): ScopeNode | undefined => {
  if (!isRecord(value)) return undefined
  const path = validateScopePath(asString(value.path ?? value.directory))
  if (!path.valid || !path.normalized) return undefined
  const content = asString(value.content ?? value.guidance ?? value.markdown)
  const rawName = value.fileName ?? (value.override === true ? 'AGENTS.override.md' : 'AGENTS.md')
  const fileName = rawName === 'AGENTS.override.md' ? 'AGENTS.override.md' : 'AGENTS.md'
  const children = Array.isArray(value.children)
    ? value.children
        .map((child, childIndex) => migrateNode(child, `${indexPath}-${childIndex}`))
        .filter((node): node is ScopeNode => Boolean(node))
    : undefined
  return {
    id: asString(value.id).trim() || `migrated-scope-${indexPath}`,
    path: path.normalized,
    content,
    fileName,
    ...(children?.length ? { children } : {})
  }
}

const migrateNodes = (value: unknown): ScopeNode[] =>
  Array.isArray(value)
    ? value
        .map((node, index) => migrateNode(node, String(index)))
        .filter((node): node is ScopeNode => Boolean(node))
    : []

const parseRaw = (raw: unknown): unknown => {
  if (typeof raw !== 'string') return raw
  try {
    return JSON.parse(raw) as unknown
  } catch {
    return undefined
  }
}

export function migrateStorage(raw: unknown): WorkbenchStorageState {
  const value = parseRaw(raw)
  if (!isRecord(value)) return createDefaultStorageState()

  const scopeMap = isRecord(value.scopeMap) ? value.scopeMap : undefined
  const composer = value.composer ?? value.composerDraft ?? value.form ?? value.draft
  const linterContent = value.linterContent ?? value.linterDraft ?? value.markdown ?? value.linter
  const scopeNodes = value.scopeNodes ?? scopeMap?.nodes ?? value.scopes
  const scopeMode = value.scopeMode ?? scopeMap?.mode ?? value.mode
  return {
    version: STORAGE_SCHEMA_VERSION,
    composer: migrateComposer(composer),
    linterContent: asString(linterContent),
    scopeNodes: migrateNodes(scopeNodes),
    scopeMode: asScopeMode(scopeMode),
    uiLanguage: asLanguage(value.uiLanguage ?? value.locale ?? value.language),
    theme: asTheme(value.theme)
  }
}

const resolveStorage = (storage?: StorageLike): StorageLike | undefined => {
  if (storage) return storage
  try {
    return globalThis.localStorage
  } catch {
    return undefined
  }
}

export function loadStorage(storage?: StorageLike): WorkbenchStorageState {
  const target = resolveStorage(storage)
  if (!target) return createDefaultStorageState()
  try {
    const current = target.getItem(STORAGE_KEY)
    if (current !== null) return migrateStorage(current)
    for (const key of LEGACY_STORAGE_KEYS) {
      const legacy = target.getItem(key)
      if (legacy !== null) return migrateStorage(legacy)
    }
  } catch {
    return createDefaultStorageState()
  }
  return createDefaultStorageState()
}

export function saveStorage(state: WorkbenchStorageState, storage?: StorageLike): boolean {
  const target = resolveStorage(storage)
  if (!target) return false
  try {
    const migrated = migrateStorage(state)
    target.setItem(STORAGE_KEY, JSON.stringify(migrated))
    return true
  } catch {
    return false
  }
}

export function clearStorage(storage?: StorageLike): boolean {
  const target = resolveStorage(storage)
  if (!target) return false
  try {
    target.removeItem(STORAGE_KEY)
    for (const key of LEGACY_STORAGE_KEYS) target.removeItem(key)
    return true
  } catch {
    return false
  }
}

export const loadWorkbenchState = loadStorage
export const saveWorkbenchState = saveStorage
export const clearWorkbenchState = clearStorage
