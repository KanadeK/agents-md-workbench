import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { I18nProvider } from '../../i18n'
import { ComposerWorkspace } from './ComposerWorkspace'

const renderComposer = (
  options: { active?: boolean; onStatus?: (message: string) => void } = {}
) => {
  const onStatus = options.onStatus ?? vi.fn()
  const result = render(
    <I18nProvider locale="en" onLocaleChange={() => undefined}>
      <ComposerWorkspace active={options.active ?? true} onStatus={onStatus} />
    </I18nProvider>
  )
  return { ...result, onStatus }
}

const dropFiles = (files: File[]) => {
  fireEvent.drop(screen.getByTestId('composer-dropzone'), { dataTransfer: { files } })
}

const localFile = (name: string, content: string): File =>
  ({ name, text: vi.fn().mockResolvedValue(content) }) as unknown as File

describe('ComposerWorkspace', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:workbench-test')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) }
    })
  })

  afterEach(() => {
    cleanup()
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('loads the localized template when unmodified and preserves edited content on language change', async () => {
    const user = userEvent.setup()
    renderComposer()

    await user.selectOptions(screen.getByTestId('template-select'), 'react-vite')
    expect(screen.getByTestId('composer-projectName')).toHaveValue('React Vite App')

    await user.selectOptions(screen.getByTestId('output-language-select'), 'zh-CN')
    expect(screen.getByTestId('composer-projectName')).toHaveValue('React Vite 应用')
    expect(screen.getByTestId('composer-description')).toHaveValue(
      '使用 Vite 构建的本地优先 React 应用。'
    )
    expect(screen.getByTestId('markdown-preview')).toHaveTextContent('项目概览')

    await user.clear(screen.getByTestId('composer-projectName'))
    await user.type(screen.getByTestId('composer-projectName'), '保留我的自定义名称')
    await user.selectOptions(screen.getByTestId('output-language-select'), 'en')

    expect(screen.getByTestId('composer-projectName')).toHaveValue('保留我的自定义名称')
    expect(screen.getByTestId('composer-description')).toHaveValue(
      '使用 Vite 构建的本地优先 React 应用。'
    )
    expect(screen.getByTestId('markdown-preview')).toHaveTextContent('Project overview')
  })

  it('loads examples, restores localized defaults, edits every field, and toggles source preview', async () => {
    const user = userEvent.setup()
    renderComposer()

    await user.click(screen.getByTestId('load-example'))
    expect(screen.getByTestId('template-select')).toHaveValue('react-vite')
    expect(screen.getByTestId('composer-techStack')).toHaveValue('React, Vite, TypeScript')

    const editableFields = [
      'description',
      'workingDirectory',
      'installCommand',
      'devCommand',
      'buildCommand',
      'testCommand',
      'lintCommand',
      'typecheckCommand',
      'formatCommand',
      'projectStructure',
      'codeStyle',
      'architectureConstraints',
      'protectedAreas',
      'prohibitedActions',
      'validationRequirements',
      'contributionGuidelines',
      'additionalNotes'
    ]
    for (const field of editableFields) {
      const control = screen.getByTestId(`composer-${field}`)
      fireEvent.change(control, { target: { value: `${field} value` } })
    }
    fireEvent.change(screen.getByTestId('composer-packageManager'), {
      target: { value: 'pnpm' }
    })

    await user.click(screen.getByRole('button', { name: 'Markdown source' }))
    expect(screen.getByTestId('markdown-source')).toHaveTextContent('additionalNotes value')
    expect(screen.queryByTestId('markdown-preview')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Markdown preview' }))
    expect(screen.getByTestId('markdown-preview')).toBeInTheDocument()

    await user.click(screen.getByTestId('reset-composer'))
    expect(screen.getByTestId('template-select')).toHaveValue('general')
    expect(screen.getByTestId('composer-projectName')).toHaveValue('My Project')
    expect(screen.getByTestId('composer-packageManager')).toHaveValue('')

    await user.clear(screen.getByTestId('composer-projectName'))
    await user.type(screen.getByTestId('composer-projectName'), 'Clear me')
    act(() => window.dispatchEvent(new CustomEvent('workbench:clear')))
    expect(screen.getByTestId('composer-projectName')).toHaveValue('My Project')
    expect(screen.getByTestId('composer-packageManager')).toHaveValue('npm')
  })

  it('reviews inferred package settings, supports checkbox selection, and applies only selected values', async () => {
    const user = userEvent.setup()
    renderComposer()
    const packageFile = localFile(
      'package.json',
      JSON.stringify({
        name: 'reviewed-package',
        packageManager: 'pnpm@10.0.0',
        scripts: { dev: 'vite', test: 'vitest run', lint: 'eslint .' },
        devDependencies: { typescript: '^6.0.0', vite: '^8.0.0' }
      })
    )

    dropFiles([packageFile])
    const apply = await screen.findByTestId('apply-import-suggestions')
    expect(screen.getByText('Review detected settings')).toBeInTheDocument()

    const developmentCheckbox = () => {
      const label = screen.getByText('Development', { selector: 'strong' }).closest('label')
      expect(label).not.toBeNull()
      return within(label as HTMLLabelElement).getByRole('checkbox')
    }
    await user.click(developmentCheckbox())
    expect(developmentCheckbox()).not.toBeChecked()
    await user.click(developmentCheckbox())
    expect(developmentCheckbox()).toBeChecked()
    await user.click(developmentCheckbox())
    expect(developmentCheckbox()).not.toBeChecked()

    await user.click(apply)
    expect(screen.getByTestId('composer-projectName')).toHaveValue('reviewed-package')
    expect(screen.getByTestId('composer-packageManager')).toHaveValue('pnpm')
    expect(screen.getByTestId('composer-testCommand')).toHaveValue('pnpm test')
    expect(screen.getByTestId('composer-devCommand')).toHaveValue('npm run dev')
    expect(screen.queryByText('Review detected settings')).not.toBeInTheDocument()

    dropFiles([packageFile])
    await screen.findByText('Review detected settings')
    await user.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(screen.queryByText('Review detected settings')).not.toBeInTheDocument()
  })

  it('imports existing guidance and reports unsupported, damaged, and unreadable files without crashing', async () => {
    const onStatus = vi.fn()
    renderComposer({ onStatus })

    dropFiles([
      localFile(
        'AGENTS.md',
        '# Imported project - AGENTS.md\n\n## Commands\n\n- **Test:** `npm test`\n'
      )
    ])
    await waitFor(() =>
      expect(screen.getByTestId('composer-projectName')).toHaveValue('Imported project')
    )
    expect(onStatus).toHaveBeenCalledWith('Existing AGENTS.md imported into the form.')

    dropFiles([localFile('README.txt', 'not a supported project manifest')])
    await waitFor(() =>
      expect(onStatus).toHaveBeenCalledWith('No new settings were detected from these files.')
    )

    dropFiles([localFile('package.json', '{broken')])
    const damagedAlert = await screen.findByRole('alert')
    expect(damagedAlert).toHaveTextContent('Could not parse package.json')

    const unreadable = {
      name: 'AGENTS.override.md',
      text: vi.fn().mockRejectedValue(new Error('read denied'))
    } as unknown as File
    dropFiles([unreadable])
    const unreadableAlert = await screen.findByRole('alert')
    expect(unreadableAlert).toHaveTextContent('This file could not be read')
  })

  it('copies and downloads from buttons and active shortcuts while inactive shortcuts do nothing', async () => {
    const user = userEvent.setup()
    const clipboardWrite = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: clipboardWrite }
    })
    const onStatus = vi.fn()
    const { rerender } = renderComposer({ onStatus })
    const writeText = clipboardWrite
    const anchorClick = vi.mocked(HTMLAnchorElement.prototype.click)

    await user.click(screen.getByTestId('copy-markdown'))
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('# My Project - AGENTS.md'))
    expect(onStatus).toHaveBeenCalledWith('Markdown copied.')

    writeText.mockRejectedValueOnce(new Error('permission denied'))
    await user.click(screen.getByTestId('copy-markdown'))
    expect(onStatus).toHaveBeenCalledWith('Copy failed. Select the preview and copy it manually.')

    await user.click(screen.getByTestId('download-agents'))
    expect(URL.createObjectURL).toHaveBeenCalled()
    expect(anchorClick).toHaveBeenCalled()
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:workbench-test')
    expect(onStatus).toHaveBeenCalledWith('AGENTS.md downloaded.')

    await act(async () => {
      window.dispatchEvent(new CustomEvent('workbench:shortcut', { detail: 'copy' }))
    })
    act(() => window.dispatchEvent(new CustomEvent('workbench:shortcut', { detail: 'save' })))
    expect(writeText).toHaveBeenCalledTimes(3)
    expect(anchorClick).toHaveBeenCalledTimes(2)

    rerender(
      <I18nProvider locale="en" onLocaleChange={() => undefined}>
        <ComposerWorkspace active={false} onStatus={onStatus} />
      </I18nProvider>
    )
    act(() => {
      window.dispatchEvent(new CustomEvent('workbench:shortcut', { detail: 'copy' }))
      window.dispatchEvent(new CustomEvent('workbench:shortcut', { detail: 'save' }))
    })
    expect(writeText).toHaveBeenCalledTimes(3)
    expect(anchorClick).toHaveBeenCalledTimes(2)
  })

  it('resizes the split view with keyboard and pointer interactions', () => {
    const { container } = renderComposer()
    const separator = screen.getByRole('separator')
    const panels = container.querySelector('.composer-panels') as HTMLDivElement

    expect(separator).toHaveAttribute('aria-valuenow', '51')
    fireEvent.keyDown(separator, { key: 'ArrowLeft' })
    expect(separator).toHaveAttribute('aria-valuenow', '49')
    fireEvent.keyDown(separator, { key: 'ArrowRight', shiftKey: true })
    expect(separator).toHaveAttribute('aria-valuenow', '54')
    fireEvent.keyDown(separator, { key: 'Home' })
    expect(separator).toHaveAttribute('aria-valuenow', '35')
    fireEvent.keyDown(separator, { key: 'End' })
    expect(separator).toHaveAttribute('aria-valuenow', '68')
    fireEvent.keyDown(separator, { key: 'PageDown' })
    expect(separator).toHaveAttribute('aria-valuenow', '68')

    Object.defineProperty(separator, 'setPointerCapture', {
      configurable: true,
      value: vi.fn()
    })
    vi.spyOn(panels, 'getBoundingClientRect').mockReturnValue({
      bottom: 600,
      height: 600,
      left: 0,
      right: 1000,
      top: 0,
      width: 1000,
      x: 0,
      y: 0,
      toJSON: () => ({})
    })

    fireEvent.pointerDown(separator, { pointerId: 1, clientX: 680 })
    fireEvent.pointerMove(window, { clientX: 640 })
    expect(panels.style.getPropertyValue('--composer-left')).toBe('64%')
    fireEvent.pointerUp(window)
    expect(separator).toHaveAttribute('aria-valuenow', '64')
  })
})
