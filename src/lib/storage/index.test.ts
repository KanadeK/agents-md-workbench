import { describe, expect, it } from 'vitest'

import { defaultComposerForm } from '../agents/composer'
import {
  LEGACY_STORAGE_KEYS,
  STORAGE_KEY,
  STORAGE_SCHEMA_VERSION,
  clearStorage,
  createDefaultStorageState,
  loadStorage,
  migrateStorage,
  saveStorage
} from './index'

class MemoryStorage {
  readonly values = new Map<string, string>()

  getItem(key: string): string | null {
    return this.values.get(key) ?? null
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value)
  }

  removeItem(key: string): void {
    this.values.delete(key)
  }
}

describe('versioned local storage', () => {
  it('returns an isolated default state for missing data', () => {
    const storage = new MemoryStorage()
    const first = loadStorage(storage)
    first.composer.projectName = 'Mutated'
    first.scopeNodes.push({ id: 'root', path: '.', content: 'test' })

    const second = loadStorage(storage)
    expect(second.version).toBe(STORAGE_SCHEMA_VERSION)
    expect(second.composer.projectName).toBe(defaultComposerForm.projectName)
    expect(second.scopeNodes).toEqual([])
  })

  it('migrates a version 1 state and renamed composer fields', () => {
    const migrated = migrateStorage({
      version: 1,
      composerDraft: {
        name: 'Legacy project',
        projectDescription: 'Legacy description',
        outputLanguage: 'zh',
        stack: 'Python',
        workdir: 'backend',
        install: 'uv sync',
        test: 'uv run pytest',
        style: 'Use Ruff.',
        doNotModify: 'migrations',
        validation: '修改后运行测试。'
      },
      linterDraft: '# legacy',
      scopeMap: {
        mode: 'codex',
        nodes: [{ directory: '.', guidance: 'Root rules', override: true }]
      },
      locale: 'zh',
      theme: 'dark'
    })

    expect(migrated).toMatchObject({
      version: 2,
      linterContent: '# legacy',
      scopeMode: 'codex',
      uiLanguage: 'zh-CN',
      theme: 'dark'
    })
    expect(migrated.composer).toMatchObject({
      projectName: 'Legacy project',
      description: 'Legacy description',
      language: 'zh-CN',
      techStack: 'Python',
      workingDirectory: 'backend',
      installCommand: 'uv sync',
      testCommand: 'uv run pytest',
      codeStyle: 'Use Ruff.',
      protectedAreas: 'migrations'
    })
    expect(migrated.scopeNodes[0]).toMatchObject({
      id: 'migrated-scope-0',
      path: '.',
      content: 'Root rules',
      fileName: 'AGENTS.override.md'
    })
  })

  it('migrates an unversioned legacy shape', () => {
    const migrated = migrateStorage(
      JSON.stringify({
        form: { projectName: 'Unversioned', language: 'en' },
        markdown: 'lint me',
        scopes: [{ id: 'docs', path: 'docs', markdown: 'Docs guidance' }],
        mode: 'portable'
      })
    )

    expect(migrated.composer.projectName).toBe('Unversioned')
    expect(migrated.linterContent).toBe('lint me')
    expect(migrated.scopeNodes[0]?.content).toBe('Docs guidance')
  })

  it('normalizes safe migrated paths, drops unsafe paths, and generates unique nested IDs', () => {
    const migrated = migrateStorage({
      scopes: [
        {
          directory: './services//',
          guidance: 'Services guidance',
          children: [
            { directory: 'payments', guidance: 'Payments guidance' },
            { directory: '../outside', guidance: 'Unsafe guidance' }
          ]
        },
        { directory: 'C:\\private', guidance: 'Unsafe absolute guidance' }
      ]
    })

    expect(migrated.scopeNodes).toHaveLength(1)
    expect(migrated.scopeNodes[0]).toMatchObject({
      id: 'migrated-scope-0',
      path: 'services',
      children: [
        {
          id: 'migrated-scope-0-0',
          path: 'payments',
          content: 'Payments guidance'
        }
      ]
    })
    expect(migrated.scopeNodes[0]?.children?.[0]?.id).not.toBe(migrated.scopeNodes[0]?.id)
  })

  it('loads a legacy key when the current key is absent', () => {
    const storage = new MemoryStorage()
    storage.setItem(
      LEGACY_STORAGE_KEYS[0],
      JSON.stringify({ version: 1, composerDraft: { name: 'Old key' } })
    )

    expect(loadStorage(storage).composer.projectName).toBe('Old key')
  })

  it('saves and reloads only the current schema', () => {
    const storage = new MemoryStorage()
    const state = createDefaultStorageState()
    state.composer.projectName = 'Saved locally'
    state.scopeNodes = [{ id: 'root', path: '.', content: 'Root guidance', fileName: 'AGENTS.md' }]

    expect(saveStorage(state, storage)).toBe(true)
    expect(storage.values.has(STORAGE_KEY)).toBe(true)
    expect(loadStorage(storage)).toEqual(state)
  })

  it('clears current and legacy keys', () => {
    const storage = new MemoryStorage()
    storage.setItem(STORAGE_KEY, '{}')
    for (const key of LEGACY_STORAGE_KEYS) storage.setItem(key, '{}')

    expect(clearStorage(storage)).toBe(true)
    expect(storage.values.size).toBe(0)
  })

  it('recovers from malformed and unsupported values', () => {
    expect(migrateStorage('{not json')).toEqual(createDefaultStorageState())
    expect(migrateStorage(null)).toEqual(createDefaultStorageState())
    expect(
      migrateStorage({ version: 999, theme: 'neon', scopeNodes: [null, { path: '' }] })
    ).toMatchObject({
      version: 2,
      theme: 'system',
      scopeNodes: []
    })
  })

  it('fails closed when the storage implementation throws', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
      removeItem: () => {
        throw new Error('blocked')
      }
    }

    expect(loadStorage(broken)).toEqual(createDefaultStorageState())
    expect(saveStorage(createDefaultStorageState(), broken)).toBe(false)
    expect(clearStorage(broken)).toBe(false)
  })
})
