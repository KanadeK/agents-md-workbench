import { describe, expect, it } from 'vitest'

import { emptyComposerForm } from '../agents/composer'
import { nodePackageFiles } from '../../test/fixtures/agents'
import { applyImportSuggestions, inferProjectFiles } from './index'

const valueFor = (
  suggestions: Awaited<ReturnType<typeof inferProjectFiles>>['suggestions'],
  field: string
): string | undefined => suggestions.find((suggestion) => suggestion.field === field)?.value

describe('project file inference', () => {
  it('reads package.json scripts and packageManager without modifying the form', async () => {
    const current = { ...emptyComposerForm, testCommand: 'npm run test:custom' }
    const result = await inferProjectFiles(nodePackageFiles, current)

    expect(valueFor(result.suggestions, 'packageManager')).toBe('pnpm')
    expect(valueFor(result.suggestions, 'installCommand')).toBe('pnpm install')
    expect(valueFor(result.suggestions, 'devCommand')).toBe('pnpm dev')
    expect(valueFor(result.suggestions, 'buildCommand')).toBe('pnpm build')
    expect(valueFor(result.suggestions, 'testCommand')).toBe('pnpm test')
    expect(valueFor(result.suggestions, 'lintCommand')).toBe('pnpm lint')
    expect(valueFor(result.suggestions, 'typecheckCommand')).toBe('pnpm typecheck')
    expect(valueFor(result.suggestions, 'formatCommand')).toBe('pnpm format')
    expect(valueFor(result.suggestions, 'techStack')).toBe('Node.js, TypeScript, React, Vite')
    expect(result.suggestions.find((item) => item.field === 'testCommand')?.wouldOverwrite).toBe(
      true
    )
    expect(current.testCommand).toBe('npm run test:custom')
  })

  it('infers npm from package-lock.json and uses npm ci', async () => {
    const result = await inferProjectFiles([
      { name: 'package.json', content: JSON.stringify({ scripts: { test: 'vitest' } }) },
      { name: 'package-lock.json', content: '{"lockfileVersion":3}' }
    ])

    expect(valueFor(result.suggestions, 'packageManager')).toBe('npm')
    expect(valueFor(result.suggestions, 'installCommand')).toBe('npm ci')
    expect(valueFor(result.suggestions, 'testCommand')).toBe('npm test')
  })

  it('reads browser File objects without uploading or mutating them', async () => {
    const content = JSON.stringify({
      name: 'browser-file',
      scripts: { build: 'vite build', test: 'vitest' }
    })
    const file = new File([content], 'nested/PACKAGE.JSON', { type: 'application/json' })
    const result = await inferProjectFiles([file])

    expect(valueFor(result.suggestions, 'projectName')).toBe('browser-file')
    expect(valueFor(result.suggestions, 'packageManager')).toBe('npm')
    expect(valueFor(result.suggestions, 'buildCommand')).toBe('npm run build')
    expect(result.errors).toEqual([])
  })

  it('supports the arrayBuffer file-reading fallback and reports read failures', async () => {
    const goFile = {
      name: 'go.mod',
      arrayBuffer: async () => new TextEncoder().encode('module example.com/acme/fallback').buffer
    } as unknown as File
    const unreadable = {
      name: 'package.json',
      text: async () => {
        throw new Error('permission denied')
      }
    } as unknown as File
    const result = await inferProjectFiles([goFile, unreadable])

    expect(valueFor(result.suggestions, 'projectName')).toBe('fallback')
    expect(result.errors).toContainEqual({
      source: 'package.json',
      code: 'read-error',
      message: 'Could not read package.json: permission denied'
    })
  })

  it('infers pnpm and yarn from their valid lockfiles', async () => {
    const pnpm = await inferProjectFiles([
      { name: 'pnpm-lock.yaml', content: "lockfileVersion: '9.0'" }
    ])
    const yarn = await inferProjectFiles([
      { name: 'yarn.lock', content: '# yarn lockfile v1\nreact@^19:' }
    ])

    expect(valueFor(pnpm.suggestions, 'packageManager')).toBe('pnpm')
    expect(valueFor(yarn.suggestions, 'packageManager')).toBe('yarn')
  })

  it('uses the packageManager field ahead of a different lockfile', async () => {
    const result = await inferProjectFiles([
      { name: 'package.json', content: JSON.stringify({ packageManager: 'yarn@4.7.0' }) },
      { name: 'package-lock.json', content: '{"lockfileVersion":3}' }
    ])

    expect(valueFor(result.suggestions, 'packageManager')).toBe('yarn')
    expect(result.errors.some((error) => error.code === 'conflicting-lockfiles')).toBe(false)
  })

  it('infers Python tooling from pyproject.toml', async () => {
    const result = await inferProjectFiles([
      {
        name: 'pyproject.toml',
        content:
          '[project]\nname = "python-fixture"\n[tool.ruff]\nline-length = 100\n[tool.mypy]\nstrict = true'
      }
    ])

    expect(valueFor(result.suggestions, 'projectName')).toBe('python-fixture')
    expect(valueFor(result.suggestions, 'techStack')).toBe('Python')
    expect(valueFor(result.suggestions, 'testCommand')).toContain('pytest')
    expect(valueFor(result.suggestions, 'lintCommand')).toContain('ruff')
    expect(valueFor(result.suggestions, 'typecheckCommand')).toContain('mypy')
  })

  it('infers Rust tooling from Cargo.toml', async () => {
    const result = await inferProjectFiles([
      { name: 'Cargo.toml', content: '[package]\nname = "rust-fixture"\nversion = "0.1.0"' }
    ])

    expect(valueFor(result.suggestions, 'projectName')).toBe('rust-fixture')
    expect(valueFor(result.suggestions, 'techStack')).toBe('Rust')
    expect(valueFor(result.suggestions, 'buildCommand')).toContain('cargo build')
    expect(valueFor(result.suggestions, 'testCommand')).toContain('cargo test')
  })

  it('infers Go tooling and module name from go.mod', async () => {
    const result = await inferProjectFiles([
      { name: 'go.mod', content: 'module example.com/acme/payments\n\ngo 1.24' }
    ])

    expect(valueFor(result.suggestions, 'projectName')).toBe('payments')
    expect(valueFor(result.suggestions, 'techStack')).toBe('Go')
    expect(valueFor(result.suggestions, 'testCommand')).toBe('go test ./...')
  })

  it('infers Godot tooling and project name', async () => {
    const result = await inferProjectFiles([
      {
        name: 'project.godot',
        content: 'config_version=5\n\n[application]\nconfig/name="Tiny Game"'
      }
    ])

    expect(valueFor(result.suggestions, 'projectName')).toBe('Tiny Game')
    expect(valueFor(result.suggestions, 'techStack')).toBe('Godot')
    expect(valueFor(result.suggestions, 'devCommand')).toContain('godot --editor')
  })

  it('returns friendly errors for every damaged manifest instead of throwing', async () => {
    const result = await inferProjectFiles([
      { name: 'package.json', content: '{broken' },
      { name: 'package-lock.json', content: 'not-json' },
      { name: 'pnpm-lock.yaml', content: 'packages: ???' },
      { name: 'yarn.lock', content: 'not a lock' },
      { name: 'pyproject.toml', content: 'name = nope' },
      { name: 'Cargo.toml', content: 'name = nope' },
      { name: 'go.mod', content: 'go 1.24' },
      { name: 'project.godot', content: 'not a Godot file' }
    ])

    expect(result.errors).toHaveLength(8)
    expect(result.errors.every((error) => error.message.length > 20)).toBe(true)
    expect(result.errors.some((error) => error.code === 'conflicting-lockfiles')).toBe(false)
    expect(valueFor(result.suggestions, 'packageManager')).toBeUndefined()
  })

  it('does not use a damaged npm lockfile for npm ci or as the suggestion source', async () => {
    const result = await inferProjectFiles([
      { name: 'package.json', content: JSON.stringify({ name: 'valid-package' }) },
      { name: 'package-lock.json', content: '[]' }
    ])

    expect(valueFor(result.suggestions, 'packageManager')).toBe('npm')
    expect(valueFor(result.suggestions, 'installCommand')).toBe('npm install')
    expect(
      result.suggestions.find((suggestion) => suggestion.field === 'packageManager')?.source
    ).toBe('package.json')
    expect(result.errors).toContainEqual(
      expect.objectContaining({ source: 'package-lock.json', code: 'invalid-json' })
    )
  })

  it('reports ambiguous lockfiles for review', async () => {
    const result = await inferProjectFiles([
      { name: 'package-lock.json', content: '{"lockfileVersion":3}' },
      { name: 'pnpm-lock.yaml', content: 'lockfileVersion: 9' }
    ])

    expect(result.errors.some((error) => error.code === 'conflicting-lockfiles')).toBe(true)
    expect(result.suggestions.find((item) => item.field === 'packageManager')).toBeDefined()
  })

  it('does not overwrite existing values unless explicitly requested', async () => {
    const form = {
      ...emptyComposerForm,
      packageManager: 'npm',
      testCommand: 'npm run test:focused'
    }
    const { suggestions } = await inferProjectFiles(nodePackageFiles, form)

    expect(applyImportSuggestions(form, suggestions).testCommand).toBe('npm run test:focused')
    expect(applyImportSuggestions(form, suggestions, { overwrite: true }).testCommand).toBe(
      'pnpm test'
    )
    expect(
      applyImportSuggestions(form, suggestions, { overwrite: true, fields: ['packageManager'] })
        .testCommand
    ).toBe('npm run test:focused')
  })
})
