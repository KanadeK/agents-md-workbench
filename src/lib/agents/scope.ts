import JSZip from 'jszip'

import type {
  ScopeConflict,
  ScopeFileName,
  ScopeMergeResult,
  ScopeMergeSource,
  ScopeMode,
  ScopeNode
} from './types'

export const CODEX_DEFAULT_GUIDANCE_LIMIT_BYTES = 32 * 1024

export interface ScopePathValidation {
  valid: boolean
  normalized?: string
  error?: string
  code?: 'empty' | 'absolute' | 'traversal' | 'invalid-character'
}

export function validateScopePath(input: string): ScopePathValidation {
  const trimmed = input.trim()
  if (!trimmed)
    return { valid: false, code: 'empty', error: 'Enter a repository-relative directory path.' }

  let decoded = trimmed
  try {
    decoded = decodeURIComponent(trimmed)
  } catch {
    // A malformed percent sequence is harmless as a literal repository path.
  }
  if (/^[a-zA-Z]:[\\/]/.test(decoded) || /^[/\\]{1,2}/.test(decoded)) {
    return { valid: false, code: 'absolute', error: 'Absolute paths are not allowed.' }
  }
  if ([...decoded].some((character) => (character.codePointAt(0) ?? 0) <= 0x1f)) {
    return {
      valid: false,
      code: 'invalid-character',
      error: 'Control characters are not allowed in paths.'
    }
  }

  const withSlashes = decoded.replace(/\\/g, '/')
  const rawSegments = withSlashes.split('/')
  if (rawSegments.some((segment) => segment === '..')) {
    return {
      valid: false,
      code: 'traversal',
      error: 'Parent-directory segments (..) are not allowed.'
    }
  }
  const segments = rawSegments.filter((segment) => segment && segment !== '.')
  if (segments.some((segment) => segment.trim() === '..')) {
    return {
      valid: false,
      code: 'traversal',
      error: 'Parent-directory segments (..) are not allowed.'
    }
  }
  return { valid: true, normalized: segments.length === 0 ? '.' : segments.join('/') }
}

interface FlatScopeNode extends ScopeNode {
  normalizedPath: string
}

export interface ScopePathRenameResult {
  valid: boolean
  nodes: ScopeNode[]
  normalizedPath?: string
  code?: 'invalid-path' | 'missing-node' | 'root' | 'duplicate-file'
}

const combineChildPath = (parentPath: string, candidate: string): string => {
  const validated = validateScopePath(candidate)
  if (!validated.valid || !validated.normalized) return candidate
  if (parentPath === '.' || validated.normalized === '.')
    return validated.normalized === '.' ? parentPath : validated.normalized
  if (validated.normalized === parentPath || validated.normalized.startsWith(`${parentPath}/`))
    return validated.normalized
  return `${parentPath}/${validated.normalized}`
}

const flattenNodes = (nodes: ScopeNode[], parentPath = '.'): FlatScopeNode[] => {
  const flattened: FlatScopeNode[] = []
  for (const node of nodes) {
    const path = parentPath === '.' ? node.path : combineChildPath(parentPath, node.path)
    const validation = validateScopePath(path)
    if (!validation.valid || !validation.normalized) {
      throw new Error(
        `Invalid scope path "${node.path}": ${validation.error ?? 'unknown path error'}`
      )
    }
    const normalized: FlatScopeNode = {
      ...node,
      path: validation.normalized,
      normalizedPath: validation.normalized
    }
    flattened.push(normalized)
    if (node.children?.length) flattened.push(...flattenNodes(node.children, validation.normalized))
  }
  return flattened
}

const pathDepth = (path: string): number => (path === '.' ? 0 : path.split('/').length)

const isAncestor = (ancestor: string, target: string): boolean =>
  ancestor === '.' || ancestor === target || target.startsWith(`${ancestor}/`)

const fileNameFor = (node: ScopeNode): ScopeFileName => node.fileName ?? 'AGENTS.md'

const sameScopePath = (first: string, second: string): boolean =>
  first.localeCompare(second, undefined, { sensitivity: 'accent' }) === 0

export function isScopeFileLocationAvailable(
  nodes: ScopeNode[],
  path: string,
  fileName: ScopeFileName,
  excludedNodeId?: string
): boolean {
  const validation = validateScopePath(path)
  if (!validation.valid || !validation.normalized) return false

  return !flattenNodes(nodes).some(
    (node) =>
      node.id !== excludedNodeId &&
      sameScopePath(node.normalizedPath, validation.normalized as string) &&
      fileNameFor(node) === fileName
  )
}

export function nextScopeFileName(
  nodes: ScopeNode[],
  path: string,
  mode: ScopeMode
): ScopeFileName | undefined {
  const validation = validateScopePath(path)
  if (!validation.valid || !validation.normalized) return undefined
  const atPath = flattenNodes(nodes).filter((node) =>
    sameScopePath(node.normalizedPath, validation.normalized as string)
  )

  if (mode === 'portable') return atPath.length === 0 ? 'AGENTS.md' : undefined
  if (!atPath.some((node) => fileNameFor(node) === 'AGENTS.md')) return 'AGENTS.md'
  if (!atPath.some((node) => fileNameFor(node) === 'AGENTS.override.md'))
    return 'AGENTS.override.md'
  return undefined
}

export function renameScopePath(
  nodes: ScopeNode[],
  nodeId: string,
  nextPath: string
): ScopePathRenameResult {
  const validation = validateScopePath(nextPath)
  if (!validation.valid || !validation.normalized || validation.normalized === '.') {
    return { valid: false, nodes, code: 'invalid-path' }
  }

  const flat = flattenNodes(nodes)
  const selected = flat.find((node) => node.id === nodeId)
  if (!selected) return { valid: false, nodes, code: 'missing-node' }
  if (selected.normalizedPath === '.') return { valid: false, nodes, code: 'root' }

  const relocatedPaths = new Map<string, string>()
  for (const node of flat) {
    if (
      node.normalizedPath === selected.normalizedPath ||
      node.normalizedPath.startsWith(`${selected.normalizedPath}/`)
    ) {
      const suffix = node.normalizedPath.slice(selected.normalizedPath.length)
      relocatedPaths.set(node.id, `${validation.normalized}${suffix}`)
    }
  }

  const fileKeys = new Set<string>()
  for (const node of flat) {
    const path = relocatedPaths.get(node.id) ?? node.normalizedPath
    const key = `${path}/${fileNameFor(node)}`.toLocaleLowerCase()
    if (fileKeys.has(key)) return { valid: false, nodes, code: 'duplicate-file' }
    fileKeys.add(key)
  }

  const applyRelocatedPaths = (current: ScopeNode[]): ScopeNode[] =>
    current.map((node) => {
      const relocatedPath = relocatedPaths.get(node.id)
      const children = node.children?.length ? applyRelocatedPaths(node.children) : node.children
      if (!relocatedPath && children === node.children) return node
      return {
        ...node,
        ...(relocatedPath ? { path: relocatedPath } : {}),
        ...(children ? { children } : {})
      }
    })

  return {
    valid: true,
    nodes: applyRelocatedPaths(nodes),
    normalizedPath: validation.normalized
  }
}

const chooseEffectiveNodes = (
  nodes: FlatScopeNode[],
  targetPath: string,
  mode: ScopeMode
): FlatScopeNode[] => {
  const paths = [
    ...new Set(
      nodes.map((node) => node.normalizedPath).filter((path) => isAncestor(path, targetPath))
    )
  ].sort((a, b) => pathDepth(a) - pathDepth(b) || a.localeCompare(b))
  const selected: FlatScopeNode[] = []
  for (const path of paths) {
    const atPath = nodes.filter((node) => node.normalizedPath === path && node.content.trim())
    if (mode === 'portable') {
      const portable = atPath.filter((node) => fileNameFor(node) === 'AGENTS.md')
      const effective = portable[portable.length - 1] ?? atPath[atPath.length - 1]
      if (effective) selected.push(effective)
      continue
    }
    const overrides = atPath.filter((node) => fileNameFor(node) === 'AGENTS.override.md')
    const regular = atPath.filter((node) => fileNameFor(node) === 'AGENTS.md')
    const effective = overrides[overrides.length - 1] ?? regular[regular.length - 1]
    if (effective) selected.push(effective)
  }
  return selected
}

export function mergeScopeGuidance(
  nodes: ScopeNode[],
  selectedPath: string,
  mode: ScopeMode = 'portable'
): ScopeMergeResult {
  const validation = validateScopePath(selectedPath)
  if (!validation.valid || !validation.normalized)
    throw new Error(validation.error ?? 'Invalid selected path.')
  const effective = chooseEffectiveNodes(flattenNodes(nodes), validation.normalized, mode)
  const sources: ScopeMergeSource[] = effective.map((node) => ({
    nodeId: node.id,
    path: node.normalizedPath,
    fileName: mode === 'portable' ? 'AGENTS.md' : fileNameFor(node),
    content: node.content.trim()
  }))
  const content = sources
    .map((source) => {
      const prefix = source.path === '.' ? '' : `${source.path}/`
      return `<!-- Source: ${prefix}${source.fileName} -->\n${source.content}`
    })
    .join('\n\n')
  const sizeBytes = new TextEncoder().encode(content).byteLength
  return {
    content,
    sources,
    sizeBytes,
    exceedsCodexLimit: mode === 'codex' && sizeBytes > CODEX_DEFAULT_GUIDANCE_LIMIT_BYTES
  }
}

export const mergeScopeGuidanceText = (
  nodes: ScopeNode[],
  selectedPath: string,
  mode: ScopeMode = 'portable'
): string => mergeScopeGuidance(nodes, selectedPath, mode).content

interface Stance {
  concept: string
  polarity: 'required' | 'forbidden'
  line: string
}

const concepts: Array<[string, RegExp]> = [
  ['tests', /\btests?\b|测试/iu],
  ['lint', /\blint(?:ing)?\b|代码检查/iu],
  ['type checking', /\btype(?:-|\s*)check(?:ing)?\b|类型检查/iu],
  ['formatting', /\bformat(?:ting|ter)?\b|格式化/iu],
  ['lockfiles', /\blockfiles?\b|(?:package-lock|pnpm-lock|yarn\.lock)|锁文件/iu],
  ['generated files', /\bgenerated (?:files?|output)\b|生成(?:文件|产物)/iu],
  ['documentation', /\b(?:docs?|documentation)\b|文档/iu]
]

const extractStances = (content: string): Stance[] => {
  const stances: Stance[] = []
  for (const originalLine of content.split(/\r?\n/)) {
    const line = originalLine
      .replace(/[`*_>#-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
    if (!line) continue
    const requireDespiteNegation =
      /\b(?:do not|don't|never)\s+(?:skip|disable|bypass)\b|(?:不得|不要|禁止)(?:跳过|绕过|关闭)/iu.test(
        line
      )
    const forbidden =
      !requireDespiteNegation &&
      /\b(?:do not|don't|never|must not|forbidden|prohibited|skip|disable)\b|(?:禁止|不得|不要|跳过|关闭)/iu.test(
        line
      )
    const required =
      requireDespiteNegation ||
      (!forbidden &&
        /\b(?:must|always|required|run|use|modify|edit|update|ensure)\b|(?:必须|始终|运行|使用|修改|更新|确保)/iu.test(
          line
        ))
    if (!forbidden && !required) continue
    for (const [concept, pattern] of concepts) {
      if (pattern.test(line))
        stances.push({
          concept,
          polarity: forbidden ? 'forbidden' : 'required',
          line: originalLine.trim()
        })
    }
  }
  return stances
}

const commandManagers = (content: string): string[] => {
  const managers: string[] = []
  for (const line of content.split(/\r?\n/)) {
    if (/\b(?:do not|don't|never|must not|avoid)\b|(?:禁止|不得|不要|避免)/iu.test(line)) {
      continue
    }
    if (/(?:^|[`\s])npm\s+(?:ci|install|run|test)\b/iu.test(line) && !managers.includes('npm')) {
      managers.push('npm')
    }
    if (/(?:^|[`\s])pnpm\s+(?:install|run|test|dev|build|lint|typecheck)\b/iu.test(line)) {
      if (!managers.includes('pnpm')) managers.push('pnpm')
    }
    if (/(?:^|[`\s])yarn(?:\s+(?:install|run|test|dev|build|lint|typecheck))?\b/iu.test(line)) {
      if (!managers.includes('yarn')) managers.push('yarn')
    }
  }
  return managers
}

const conflictsBetween = (parent: FlatScopeNode, child: FlatScopeNode): ScopeConflict[] => {
  const conflicts: ScopeConflict[] = []
  const parentStances = extractStances(parent.content)
  const childStances = extractStances(child.content)
  for (const parentStance of parentStances) {
    const opposite = childStances.find(
      (candidate) =>
        candidate.concept === parentStance.concept && candidate.polarity !== parentStance.polarity
    )
    if (opposite) {
      conflicts.push({
        id: `${parent.id}:${child.id}:${parentStance.concept}`,
        parentPath: parent.normalizedPath,
        childPath: child.normalizedPath,
        message: `The child scope directly contradicts the parent requirement for ${parentStance.concept}.`,
        parentInstruction: parentStance.line,
        childInstruction: opposite.line
      })
    }
  }

  const parentManagers = commandManagers(parent.content)
  const childManagers = commandManagers(child.content)
  if (
    parentManagers.length === 1 &&
    childManagers.length === 1 &&
    parentManagers[0] !== childManagers[0]
  ) {
    conflicts.push({
      id: `${parent.id}:${child.id}:package-manager`,
      parentPath: parent.normalizedPath,
      childPath: child.normalizedPath,
      message: `The parent requires ${parentManagers[0]}, while the child requires ${childManagers[0]}. Confirm that this package-manager override is intentional.`,
      parentInstruction: parentManagers[0] ?? '',
      childInstruction: childManagers[0] ?? ''
    })
  }
  return conflicts
}

export function detectScopeConflicts(
  nodes: ScopeNode[],
  selectedPath?: string,
  mode: ScopeMode = 'portable'
): ScopeConflict[] {
  const flat = flattenNodes(nodes)
  const considered = selectedPath
    ? chooseEffectiveNodes(
        flat,
        (() => {
          const validation = validateScopePath(selectedPath)
          if (!validation.valid || !validation.normalized)
            throw new Error(validation.error ?? 'Invalid selected path.')
          return validation.normalized
        })(),
        mode
      )
    : flat.filter((node) => node.content.trim())

  const conflicts: ScopeConflict[] = []
  for (const child of considered) {
    const parents = considered
      .filter(
        (candidate) =>
          candidate.id !== child.id &&
          pathDepth(candidate.normalizedPath) < pathDepth(child.normalizedPath) &&
          isAncestor(candidate.normalizedPath, child.normalizedPath)
      )
      .sort((a, b) => pathDepth(b.normalizedPath) - pathDepth(a.normalizedPath))
    for (const parent of parents) conflicts.push(...conflictsBetween(parent, child))
  }
  return [...new Map(conflicts.map((conflict) => [conflict.id, conflict])).values()]
}

const assertNoDuplicateFiles = (nodes: FlatScopeNode[]): void => {
  const seen = new Set<string>()
  for (const node of nodes) {
    const key = `${node.normalizedPath}/${fileNameFor(node)}`.toLowerCase()
    if (seen.has(key))
      throw new Error(`Only one ${fileNameFor(node)} is allowed in ${node.normalizedPath}.`)
    seen.add(key)
  }
}

export async function exportScopeZip(
  nodes: ScopeNode[],
  mode: ScopeMode = 'portable'
): Promise<Blob> {
  const zip = buildScopeZip(nodes, mode)
  return zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 }
  })
}

const buildScopeZip = (nodes: ScopeNode[], mode: ScopeMode): JSZip => {
  const flat = flattenNodes(nodes).filter((node) => node.content.trim())
  assertNoDuplicateFiles(flat)
  const zip = new JSZip()
  const paths = [...new Set(flat.map((node) => node.normalizedPath))]
  for (const path of paths) {
    const chosen = chooseEffectiveNodes(flat, path, mode)
      .filter((node) => node.normalizedPath === path)
      .at(-1)
    if (!chosen) continue
    const prefix = path === '.' ? '' : `${path}/`
    const outputFileName = mode === 'portable' ? 'AGENTS.md' : fileNameFor(chosen)
    zip.file(`${prefix}${outputFileName}`, `${chosen.content.trim()}\n`)
  }
  return zip
}

export async function exportScopeZipBytes(
  nodes: ScopeNode[],
  mode: ScopeMode = 'portable'
): Promise<Uint8Array> {
  return buildScopeZip(nodes, mode).generateAsync({
    type: 'uint8array',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 }
  })
}

export type { ScopeConflict, ScopeMergeResult, ScopeMode, ScopeNode }
