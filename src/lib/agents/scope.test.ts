import JSZip from 'jszip'
import { describe, expect, it } from 'vitest'

import type { ScopeNode } from './types'
import {
  detectScopeConflicts,
  exportScopeZip,
  exportScopeZipBytes,
  isScopeFileLocationAvailable,
  mergeScopeGuidance,
  mergeScopeGuidanceText,
  nextScopeFileName,
  renameScopePath,
  validateScopePath
} from './scope'

const scopes: ScopeNode[] = [
  { id: 'root', path: '.', content: '# Root\n\nAlways run tests before finishing.' },
  { id: 'apps', path: 'apps', content: '# Apps\n\nUse shared UI conventions.' },
  { id: 'web', path: 'apps/web', content: '# Web\n\nRun browser tests for UI changes.' }
]

describe('scope path validation', () => {
  it.each(['', '   '])('rejects an empty path: %j', (path) => {
    expect(validateScopePath(path)).toMatchObject({ valid: false, code: 'empty' })
  })

  it.each(['C:\\secrets', '/etc/passwd', '\\\\server\\share'])(
    'rejects absolute path %s',
    (path) => {
      expect(validateScopePath(path)).toMatchObject({ valid: false, code: 'absolute' })
    }
  )

  it.each(['../secret', 'apps/../secret', 'apps/%2e%2e/secret'])(
    'blocks traversal path %s',
    (path) => {
      expect(validateScopePath(path)).toMatchObject({ valid: false, code: 'traversal' })
    }
  )

  it('normalizes safe relative paths', () => {
    expect(validateScopePath('./services\\payments//api')).toEqual({
      valid: true,
      normalized: 'services/payments/api'
    })
    expect(validateScopePath('.')).toEqual({ valid: true, normalized: '.' })
  })

  it.each(['apps/\u0000secret', 'apps/%0Asecret'])(
    'rejects decoded control characters in %j',
    (path) => {
      expect(validateScopePath(path)).toMatchObject({ valid: false, code: 'invalid-character' })
    }
  )

  it('treats malformed percent sequences as literal safe path text', () => {
    expect(validateScopePath('docs/%guide')).toEqual({
      valid: true,
      normalized: 'docs/%guide'
    })
  })
})

describe('scope inheritance', () => {
  it('merges parent and child guidance from root to the selected directory', () => {
    const result = mergeScopeGuidance(scopes, 'apps/web', 'portable')

    expect(result.sources.map((source) => source.path)).toEqual(['.', 'apps', 'apps/web'])
    expect(result.content.indexOf('# Root')).toBeLessThan(result.content.indexOf('# Apps'))
    expect(result.content.indexOf('# Apps')).toBeLessThan(result.content.indexOf('# Web'))
    expect(mergeScopeGuidanceText(scopes, 'apps/web')).toBe(result.content)
    expect(result.sizeBytes).toBeGreaterThan(0)
    expect(result.exceedsCodexLimit).toBe(false)
  })

  it('supports children stored as a nested tree', () => {
    const tree: ScopeNode[] = [
      {
        id: 'root',
        path: '.',
        content: 'Root guidance',
        children: [{ id: 'payments', path: 'services/payments', content: 'Payments guidance' }]
      }
    ]

    expect(
      mergeScopeGuidance(tree, 'services/payments').sources.map((source) => source.path)
    ).toEqual(['.', 'services/payments'])
  })

  it('combines child-relative paths in a nested tree', () => {
    const tree: ScopeNode[] = [
      {
        id: 'services',
        path: 'services',
        content: 'Services guidance',
        children: [{ id: 'payments', path: 'payments', content: 'Payments guidance' }]
      }
    ]

    expect(
      mergeScopeGuidance(tree, 'services/payments').sources.map((source) => source.path)
    ).toEqual(['services', 'services/payments'])
  })

  it('uses AGENTS.override.md instead of AGENTS.md in the same directory in Codex mode', () => {
    const nodes: ScopeNode[] = [
      { id: 'root', path: '.', fileName: 'AGENTS.md', content: 'Root base' },
      { id: 'base', path: 'apps/web', fileName: 'AGENTS.md', content: 'Web base' },
      { id: 'override', path: 'apps/web', fileName: 'AGENTS.override.md', content: 'Web override' }
    ]

    const codex = mergeScopeGuidance(nodes, 'apps/web', 'codex')
    expect(codex.sources.map((source) => source.nodeId)).toEqual(['root', 'override'])
    expect(codex.content).toContain('Web override')
    expect(codex.content).not.toContain('Web base')

    const portable = mergeScopeGuidance(nodes, 'apps/web', 'portable')
    expect(portable.sources.map((source) => source.nodeId)).toEqual(['root', 'base'])
  })

  it('retains override metadata while presenting an override-only scope as portable AGENTS.md', async () => {
    const nodes: ScopeNode[] = [
      {
        id: 'override',
        path: 'apps/web',
        fileName: 'AGENTS.override.md',
        content: 'Web guidance'
      }
    ]

    const portable = mergeScopeGuidance(nodes, 'apps/web', 'portable')
    expect(portable.sources).toEqual([
      {
        nodeId: 'override',
        path: 'apps/web',
        fileName: 'AGENTS.md',
        content: 'Web guidance'
      }
    ])
    expect(nodes[0]?.fileName).toBe('AGENTS.override.md')

    const zip = await JSZip.loadAsync(await exportScopeZipBytes(nodes, 'portable'))
    expect(await zip.file('apps/web/AGENTS.md')?.async('string')).toContain('Web guidance')
    expect(zip.file('apps/web/AGENTS.override.md')).toBeNull()
  })

  it('reports the Codex 32 KiB compatibility boundary without truncating content', () => {
    const content = `# Large\n\n${'a'.repeat(33 * 1024)}`
    const result = mergeScopeGuidance([{ id: 'large', path: '.', content }], '.', 'codex')

    expect(result.exceedsCodexLimit).toBe(true)
    expect(result.content).toContain('a'.repeat(1000))
  })

  it('rejects an invalid selected path', () => {
    expect(() => mergeScopeGuidance(scopes, '../outside')).toThrow('Parent-directory')
  })
})

describe('scope mutations', () => {
  it('cascades a renamed parent path to every file in that directory and its descendants', () => {
    const nodes: ScopeNode[] = [
      { id: 'root', path: '.', fileName: 'AGENTS.md', content: 'Root' },
      { id: 'base', path: 'apps', fileName: 'AGENTS.md', content: 'Apps' },
      { id: 'override', path: 'apps', fileName: 'AGENTS.override.md', content: 'Override' },
      { id: 'web', path: 'apps/web', fileName: 'AGENTS.md', content: 'Web' },
      { id: 'other', path: 'docs', fileName: 'AGENTS.md', content: 'Docs' }
    ]

    const result = renameScopePath(nodes, 'base', 'packages')

    expect(result).toMatchObject({ valid: true, normalizedPath: 'packages' })
    expect(result.nodes.map((node) => [node.id, node.path])).toEqual([
      ['root', '.'],
      ['base', 'packages'],
      ['override', 'packages'],
      ['web', 'packages/web'],
      ['other', 'docs']
    ])
  })

  it('rejects a cascading rename that would overwrite an existing guidance file', () => {
    const nodes: ScopeNode[] = [
      { id: 'apps', path: 'apps', content: 'Apps' },
      { id: 'web', path: 'apps/web', content: 'Web' },
      { id: 'existing', path: 'packages/web', content: 'Existing' }
    ]

    expect(renameScopePath(nodes, 'apps', 'packages')).toEqual({
      valid: false,
      nodes,
      code: 'duplicate-file'
    })
  })

  it('cascades paths through nodes stored as a nested tree', () => {
    const nodes: ScopeNode[] = [
      {
        id: 'services',
        path: 'services',
        content: 'Services',
        children: [{ id: 'payments', path: 'payments', content: 'Payments' }]
      }
    ]

    const result = renameScopePath(nodes, 'services', 'packages')

    expect(result.valid).toBe(true)
    expect(result.nodes[0]?.path).toBe('packages')
    expect(result.nodes[0]?.children?.[0]?.path).toBe('packages/payments')
    expect(
      mergeScopeGuidance(result.nodes, 'packages/payments').sources.map((source) => source.path)
    ).toEqual(['packages', 'packages/payments'])
  })

  it('offers one portable file or a base/override pair in Codex mode', () => {
    const base: ScopeNode = {
      id: 'base',
      path: 'apps/web',
      fileName: 'AGENTS.md',
      content: 'Base'
    }

    expect(nextScopeFileName([], 'apps/web', 'portable')).toBe('AGENTS.md')
    expect(nextScopeFileName([base], 'apps/web', 'portable')).toBeUndefined()
    expect(nextScopeFileName([base], 'apps/web', 'codex')).toBe('AGENTS.override.md')
    expect(
      nextScopeFileName(
        [base, { ...base, id: 'override', fileName: 'AGENTS.override.md' }],
        'apps/web',
        'codex'
      )
    ).toBeUndefined()
    expect(isScopeFileLocationAvailable([base], 'APPS/WEB', 'AGENTS.md')).toBe(false)
    expect(isScopeFileLocationAvailable([base], 'apps/web', 'AGENTS.override.md')).toBe(true)
  })
})

describe('scope conflicts', () => {
  it('finds direct parent-child instruction conflicts', () => {
    const conflicts = detectScopeConflicts([
      { id: 'parent', path: '.', content: 'Always run tests before finishing.' },
      { id: 'child', path: 'apps/web', content: 'Do not run tests in this directory.' }
    ])

    expect(conflicts).toHaveLength(1)
    expect(conflicts[0]).toMatchObject({ parentPath: '.', childPath: 'apps/web' })
    expect(conflicts[0]?.message).toContain('tests')
  })

  it('finds inherited conflicts across an unrelated intermediate scope', () => {
    const conflicts = detectScopeConflicts([
      { id: 'root', path: '.', content: 'Always run tests before finishing.' },
      { id: 'apps', path: 'apps', content: 'Use shared UI conventions.' },
      { id: 'web', path: 'apps/web', content: 'Do not run tests in this directory.' }
    ])

    expect(conflicts).toHaveLength(1)
    expect(conflicts[0]).toMatchObject({
      parentPath: '.',
      childPath: 'apps/web',
      parentInstruction: 'Always run tests before finishing.',
      childInstruction: 'Do not run tests in this directory.'
    })
  })

  it('finds explicit package-manager conflicts and ignores compatible scopes', () => {
    const conflict = detectScopeConflicts([
      { id: 'parent', path: '.', content: 'Install with `npm ci`.' },
      { id: 'child', path: 'packages/a', content: 'Install with `pnpm install`.' }
    ])
    const compatible = detectScopeConflicts([
      { id: 'parent', path: '.', content: 'Install with `npm ci`.' },
      { id: 'child', path: 'packages/a', content: 'Run `npm test`.' }
    ])

    expect(conflict.some((item) => item.id.endsWith('package-manager'))).toBe(true)
    expect(compatible).toHaveLength(0)
  })

  it('does not report compatible double-negative guidance or prohibited package managers', () => {
    const compatibleTests = detectScopeConflicts([
      { id: 'parent', path: '.', content: 'Always run tests.' },
      { id: 'child', path: 'app', content: 'Never skip tests in this directory.' }
    ])
    const prohibitedManager = detectScopeConflicts([
      { id: 'parent', path: '.', content: 'Install with `npm ci`.' },
      { id: 'child', path: 'app', content: 'Do not use `pnpm install` in this directory.' }
    ])

    expect(compatibleTests).toEqual([])
    expect(prohibitedManager).toEqual([])
  })

  it('checks only effective files for a selected Codex scope', () => {
    const nodes: ScopeNode[] = [
      { id: 'root', path: '.', content: 'Always run tests.' },
      { id: 'base', path: 'app', content: 'Do not run tests.' },
      {
        id: 'override',
        path: 'app',
        fileName: 'AGENTS.override.md',
        content: 'Always run tests for app changes.'
      }
    ]

    expect(detectScopeConflicts(nodes, 'app', 'codex')).toEqual([])
    expect(detectScopeConflicts(nodes, 'app', 'portable')).toHaveLength(1)
  })
})

describe('scope ZIP export', () => {
  it('preserves repository directory structure', async () => {
    const bytes = await exportScopeZipBytes(scopes)
    const zip = await JSZip.loadAsync(bytes)

    expect(Object.keys(zip.files).sort()).toEqual([
      'AGENTS.md',
      'apps/',
      'apps/AGENTS.md',
      'apps/web/',
      'apps/web/AGENTS.md'
    ])
    expect(await zip.file('apps/web/AGENTS.md')?.async('string')).toContain('# Web')
  })

  it('exports only the effective override for a Codex directory', async () => {
    const bytes = await exportScopeZipBytes(
      [
        { id: 'base', path: 'app', fileName: 'AGENTS.md', content: 'Base' },
        { id: 'override', path: 'app', fileName: 'AGENTS.override.md', content: 'Override' }
      ],
      'codex'
    )
    const zip = await JSZip.loadAsync(bytes)

    expect(zip.file('app/AGENTS.md')).toBeNull()
    expect(await zip.file('app/AGENTS.override.md')?.async('string')).toContain('Override')
  })

  it('creates the Blob used by the browser download path', async () => {
    const blob = await exportScopeZip(scopes)

    expect(blob).toBeInstanceOf(Blob)
    expect(blob.type).toBe('application/zip')
    expect(blob.size).toBeGreaterThan(0)
  })

  it('rejects duplicate files in one directory', async () => {
    await expect(
      exportScopeZipBytes([
        { id: 'one', path: 'app', content: 'One' },
        { id: 'two', path: 'app', content: 'Two' }
      ])
    ).rejects.toThrow('Only one AGENTS.md')
  })

  it('rejects case-insensitive duplicate output paths', async () => {
    await expect(
      exportScopeZipBytes([
        { id: 'one', path: 'App', content: 'One' },
        { id: 'two', path: 'app', content: 'Two' }
      ])
    ).rejects.toThrow('Only one AGENTS.md')
  })
})
