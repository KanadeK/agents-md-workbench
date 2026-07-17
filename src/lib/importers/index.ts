import { emptyComposerForm } from '../agents/composer'
import type { ComposerForm, ImportSuggestion, ProjectFileInput } from '../agents/types'

export interface ImportError {
  source: string
  code: 'read-error' | 'invalid-json' | 'invalid-manifest' | 'conflicting-lockfiles'
  message: string
}

export interface ImportInferenceResult {
  suggestions: ImportSuggestion[]
  errors: ImportError[]
}

type ReadableProjectFile = ProjectFileInput | File

const basename = (name: string): string =>
  name.replace(/\\/g, '/').split('/').pop()?.toLowerCase() ?? ''

const isProjectFileInput = (file: ReadableProjectFile): file is ProjectFileInput =>
  'content' in file && typeof file.content === 'string'

const readFile = async (file: ReadableProjectFile): Promise<ProjectFileInput> => {
  if (isProjectFileInput(file)) {
    return { name: file.name, content: file.content }
  }
  if (typeof file.text === 'function') return { name: file.name, content: await file.text() }
  if (typeof file.arrayBuffer === 'function') {
    return { name: file.name, content: new TextDecoder().decode(await file.arrayBuffer()) }
  }
  if (typeof FileReader !== 'undefined') {
    const content = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.addEventListener('load', () =>
        resolve(typeof reader.result === 'string' ? reader.result : '')
      )
      reader.addEventListener('error', () =>
        reject(reader.error ?? new Error('FileReader failed.'))
      )
      reader.readAsText(file)
    })
    return { name: file.name, content }
  }
  throw new Error('This browser could not read the selected file.')
}

const commandFor = (manager: string, script: string): string => {
  if (manager === 'pnpm') return `pnpm ${script}`
  if (manager === 'yarn') return `yarn ${script}`
  if (script === 'test') return 'npm test'
  return `npm run ${script}`
}

const normalizeManager = (value: unknown): 'npm' | 'pnpm' | 'yarn' | undefined => {
  if (typeof value !== 'string') return undefined
  const name = value.trim().toLowerCase().split('@')[0]
  return name === 'npm' || name === 'pnpm' || name === 'yarn' ? name : undefined
}

const hasTomlTable = (content: string, table: string): boolean =>
  new RegExp(`^\\s*\\[${table.replace('.', '\\.')}(?:\\]|\\.)`, 'm').test(content)

const tomlString = (content: string, key: string): string => {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = content.match(new RegExp(`^\\s*${escaped}\\s*=\\s*["']([^"']+)["']`, 'm'))
  return match?.[1]?.trim() ?? ''
}

const projectNameFromGodot = (content: string): string => {
  const match = content.match(/^\s*config\/name\s*=\s*["']([^"']+)["']/m)
  return match?.[1]?.trim() ?? ''
}

const addUnique = <T>(values: T[], value: T): void => {
  if (!values.includes(value)) values.push(value)
}

export async function inferProjectFiles(
  inputFiles: ReadableProjectFile[],
  currentForm: Partial<ComposerForm> = emptyComposerForm
): Promise<ImportInferenceResult> {
  const files: ProjectFileInput[] = []
  const errors: ImportError[] = []
  for (const file of inputFiles) {
    try {
      files.push(await readFile(file))
    } catch (error) {
      errors.push({
        source: file.name,
        code: 'read-error',
        message: `Could not read ${file.name}: ${error instanceof Error ? error.message : 'unknown read error'}`
      })
    }
  }

  const byName = new Map(files.map((file) => [basename(file.name), file]))
  let packageJson: Record<string, unknown> | undefined
  const packageFile = byName.get('package.json')
  if (packageFile) {
    try {
      const parsed: unknown = JSON.parse(packageFile.content)
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
        throw new Error('expected a JSON object')
      packageJson = parsed as Record<string, unknown>
    } catch (error) {
      errors.push({
        source: packageFile.name,
        code: 'invalid-json',
        message: `Could not parse ${packageFile.name}. Check that it contains valid JSON (${error instanceof Error ? error.message : 'invalid input'}).`
      })
    }
  }

  const validLocks: Array<'npm' | 'pnpm' | 'yarn'> = []
  const validLockSources: Partial<Record<'npm' | 'pnpm' | 'yarn', string>> = {}
  const packageLock = byName.get('package-lock.json')
  if (packageLock) {
    try {
      const parsed: unknown = JSON.parse(packageLock.content)
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('expected a JSON object')
      }
      validLocks.push('npm')
      validLockSources.npm = packageLock.name
    } catch {
      errors.push({
        source: packageLock.name,
        code: 'invalid-json',
        message: `Could not parse ${packageLock.name}; it will not be used to infer a package manager.`
      })
    }
  }
  const pnpmLock = byName.get('pnpm-lock.yaml')
  if (pnpmLock) {
    if (!/^\s*lockfileVersion\s*:/m.test(pnpmLock.content)) {
      errors.push({
        source: pnpmLock.name,
        code: 'invalid-manifest',
        message: `${pnpmLock.name} does not contain a lockfileVersion and will not be used.`
      })
    } else {
      validLocks.push('pnpm')
      validLockSources.pnpm = pnpmLock.name
    }
  }
  const yarnLock = byName.get('yarn.lock')
  if (yarnLock) {
    if (!/^\s*(?:#\s*yarn lockfile|__metadata:)/m.test(yarnLock.content)) {
      errors.push({
        source: yarnLock.name,
        code: 'invalid-manifest',
        message: `${yarnLock.name} does not look like a Yarn lockfile and will not be used.`
      })
    } else {
      validLocks.push('yarn')
      validLockSources.yarn = yarnLock.name
    }
  }

  const declaredManager = normalizeManager(packageJson?.packageManager)
  if (!declaredManager && validLocks.length > 1) {
    errors.push({
      source: validLocks.map((manager) => `${manager} lockfile`).join(', '),
      code: 'conflicting-lockfiles',
      message: `Multiple package-manager lockfiles were supplied (${validLocks.join(', ')}). Review the suggestion before applying it.`
    })
  }
  const packageManager = declaredManager ?? validLocks[0] ?? (packageJson ? 'npm' : undefined)
  const managerSource = declaredManager
    ? (packageFile?.name ?? 'package.json')
    : packageManager
      ? (validLockSources[packageManager] ?? packageFile?.name ?? 'package.json')
      : undefined

  const proposed = new Map<keyof ComposerForm, { value: string; source: string; reason: string }>()
  const propose = (
    field: keyof ComposerForm,
    value: string,
    source: string,
    reason: string
  ): void => {
    const normalized = value.trim()
    if (!normalized || proposed.has(field)) return
    proposed.set(field, { value: normalized, source, reason })
  }

  const stacks: string[] = []
  if (packageJson && packageFile) {
    if (typeof packageJson.name === 'string') {
      propose(
        'projectName',
        packageJson.name,
        packageFile.name,
        'Read the package name from package.json.'
      )
    }
    if (typeof packageJson.description === 'string') {
      propose(
        'description',
        packageJson.description,
        packageFile.name,
        'Read the project description from package.json.'
      )
    }
    addUnique(stacks, 'Node.js')
    const dependencies = {
      ...(typeof packageJson.dependencies === 'object' && packageJson.dependencies
        ? packageJson.dependencies
        : {}),
      ...(typeof packageJson.devDependencies === 'object' && packageJson.devDependencies
        ? packageJson.devDependencies
        : {})
    } as Record<string, unknown>
    if ('typescript' in dependencies) addUnique(stacks, 'TypeScript')
    else if (Object.keys(dependencies).length > 0) addUnique(stacks, 'JavaScript')
    if ('react' in dependencies) addUnique(stacks, 'React')
    if ('vite' in dependencies) addUnique(stacks, 'Vite')
    if ('next' in dependencies) addUnique(stacks, 'Next.js')
    if ('vue' in dependencies) addUnique(stacks, 'Vue')
    if ('svelte' in dependencies) addUnique(stacks, 'Svelte')

    const scripts =
      packageJson.scripts &&
      typeof packageJson.scripts === 'object' &&
      !Array.isArray(packageJson.scripts)
        ? (packageJson.scripts as Record<string, unknown>)
        : {}
    const scriptFields: Array<[keyof ComposerForm, string, string[]]> = [
      ['devCommand', 'development', ['dev', 'start']],
      ['buildCommand', 'build', ['build']],
      ['testCommand', 'tests', ['test', 'test:unit']],
      ['lintCommand', 'lint', ['lint']],
      ['typecheckCommand', 'type checking', ['typecheck', 'type-check', 'check:types']],
      ['formatCommand', 'formatting', ['format', 'fmt']]
    ]
    for (const [field, purpose, names] of scriptFields) {
      const script = names.find((name) => typeof scripts[name] === 'string')
      if (script && packageManager) {
        propose(
          field,
          commandFor(packageManager, script),
          packageFile.name,
          `Found the ${script} script for ${purpose}.`
        )
      }
    }
  }
  if (packageManager && managerSource) {
    propose(
      'packageManager',
      packageManager,
      managerSource,
      declaredManager
        ? 'Read packageManager from package.json.'
        : 'Inferred from the supplied lockfile.'
    )
    const install =
      packageManager === 'npm' && validLocks.includes('npm')
        ? 'npm ci'
        : `${packageManager} install`
    propose(
      'installCommand',
      install,
      managerSource,
      'Selected the non-interactive dependency installation command for the inferred package manager.'
    )
  }

  const pyproject = byName.get('pyproject.toml')
  if (pyproject) {
    if (
      !hasTomlTable(pyproject.content, 'project') &&
      !hasTomlTable(pyproject.content, 'tool') &&
      !hasTomlTable(pyproject.content, 'build-system')
    ) {
      errors.push({
        source: pyproject.name,
        code: 'invalid-manifest',
        message: `${pyproject.name} does not contain a [project] or [tool.*] table.`
      })
    } else {
      addUnique(stacks, 'Python')
      const name = tomlString(pyproject.content, 'name')
      if (name)
        propose('projectName', name, pyproject.name, 'Read the project name from pyproject.toml.')
      propose(
        'installCommand',
        'python -m pip install -e .',
        pyproject.name,
        'Detected a Python project manifest.'
      )
      propose(
        'testCommand',
        'python -m pytest',
        pyproject.name,
        'Detected a Python project manifest.'
      )
      if (/\bruff\b/i.test(pyproject.content))
        propose(
          'lintCommand',
          'python -m ruff check .',
          pyproject.name,
          'Detected Ruff configuration.'
        )
      if (/\b(?:mypy|pyright)\b/i.test(pyproject.content)) {
        const tool = /\bmypy\b/i.test(pyproject.content) ? 'mypy' : 'pyright'
        propose(
          'typecheckCommand',
          `python -m ${tool} .`,
          pyproject.name,
          `Detected ${tool} configuration.`
        )
      }
    }
  }

  const cargo = byName.get('cargo.toml')
  if (cargo) {
    if (!hasTomlTable(cargo.content, 'package') && !hasTomlTable(cargo.content, 'workspace')) {
      errors.push({
        source: cargo.name,
        code: 'invalid-manifest',
        message: `${cargo.name} does not contain a [package] or [workspace] table.`
      })
    } else {
      addUnique(stacks, 'Rust')
      const name = tomlString(cargo.content, 'name')
      if (name) propose('projectName', name, cargo.name, 'Read the crate name from Cargo.toml.')
      propose('installCommand', 'cargo fetch --locked', cargo.name, 'Detected a Cargo manifest.')
      propose('buildCommand', 'cargo build --locked', cargo.name, 'Detected a Cargo manifest.')
      propose('testCommand', 'cargo test --all-targets', cargo.name, 'Detected a Cargo manifest.')
      propose(
        'lintCommand',
        'cargo clippy --all-targets -- -D warnings',
        cargo.name,
        'Detected a Cargo manifest.'
      )
      propose(
        'typecheckCommand',
        'cargo check --all-targets',
        cargo.name,
        'Detected a Cargo manifest.'
      )
      propose('formatCommand', 'cargo fmt --all', cargo.name, 'Detected a Cargo manifest.')
    }
  }

  const goMod = byName.get('go.mod')
  if (goMod) {
    const module = goMod.content.match(/^\s*module\s+(\S+)/m)?.[1]
    if (!module) {
      errors.push({
        source: goMod.name,
        code: 'invalid-manifest',
        message: `${goMod.name} does not contain a module declaration.`
      })
    } else {
      addUnique(stacks, 'Go')
      propose(
        'projectName',
        module.split('/').pop() ?? module,
        goMod.name,
        'Read the module name from go.mod.'
      )
      propose('installCommand', 'go mod download', goMod.name, 'Detected a Go module.')
      propose('buildCommand', 'go build ./...', goMod.name, 'Detected a Go module.')
      propose('testCommand', 'go test ./...', goMod.name, 'Detected a Go module.')
      propose('lintCommand', 'go vet ./...', goMod.name, 'Detected a Go module.')
      propose('formatCommand', 'gofmt -w .', goMod.name, 'Detected a Go module.')
    }
  }

  const godot = byName.get('project.godot')
  if (godot) {
    if (!/^\s*(?:;.*\n)*config_version\s*=|^\s*\[application\]/m.test(godot.content)) {
      errors.push({
        source: godot.name,
        code: 'invalid-manifest',
        message: `${godot.name} does not look like a Godot project file.`
      })
    } else {
      addUnique(stacks, 'Godot')
      const name = projectNameFromGodot(godot.content)
      if (name)
        propose('projectName', name, godot.name, 'Read the application name from project.godot.')
      propose('devCommand', 'godot --editor --path .', godot.name, 'Detected a Godot project.')
      propose(
        'testCommand',
        'godot --headless --path . --quit-after 1',
        godot.name,
        'Detected a Godot project and suggested a headless smoke check.'
      )
    }
  }

  if (stacks.length > 0) {
    propose(
      'techStack',
      stacks.join(', '),
      files.map((file) => file.name).join(', '),
      'Inferred from the supplied project manifests.'
    )
  }

  const suggestions: ImportSuggestion[] = [...proposed.entries()].map(([field, proposal]) => {
    const currentValue = String(currentForm[field] ?? '').trim()
    return {
      field,
      ...proposal,
      currentValue: currentValue || undefined,
      wouldOverwrite: Boolean(currentValue && currentValue !== proposal.value)
    }
  })

  return { suggestions, errors }
}

export function applyImportSuggestions(
  form: ComposerForm,
  suggestions: ImportSuggestion[],
  options: { overwrite?: boolean; fields?: Array<keyof ComposerForm> } = {}
): ComposerForm {
  const next = { ...form }
  for (const suggestion of suggestions) {
    if (options.fields && !options.fields.includes(suggestion.field)) continue
    const current = String(next[suggestion.field] ?? '').trim()
    if (current && !options.overwrite) continue
    Object.assign(next, { [suggestion.field]: suggestion.value })
  }
  return next
}

export type { ImportSuggestion, ProjectFileInput }
