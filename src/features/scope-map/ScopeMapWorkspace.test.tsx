import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { I18nProvider } from '../../i18n'
import { createDefaultStorageState, saveWorkbenchState } from '../../lib/storage'
import { ScopeMapWorkspace } from './ScopeMapWorkspace'

const renderWorkspace = () =>
  render(
    <I18nProvider locale="en" onLocaleChange={vi.fn()}>
      <ScopeMapWorkspace active onStatus={vi.fn()} />
    </I18nProvider>
  )

describe('ScopeMapWorkspace', () => {
  afterEach(cleanup)

  beforeEach(() => {
    localStorage.clear()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
  })

  it('cascades a parent directory rename to its child scopes', async () => {
    const user = userEvent.setup()
    renderWorkspace()

    await user.type(screen.getByTestId('new-scope-path'), 'frontend/components')
    await user.click(screen.getByTestId('add-scope'))
    await user.click(screen.getByTestId('scope-node-frontend'))

    const pathEditor = screen.getByTestId('scope-path-editor')
    await user.clear(pathEditor)
    await user.type(pathEditor, 'client')
    await user.click(screen.getByRole('button', { name: 'Apply' }))

    expect(screen.getByTestId('scope-node-client')).toBeInTheDocument()
    expect(screen.getByTestId('scope-node-client/components')).toBeInTheDocument()
    expect(screen.queryByTestId('scope-node-frontend')).not.toBeInTheDocument()
    expect(screen.queryByTestId('scope-node-frontend/components')).not.toBeInTheDocument()
  })

  it('keeps override metadata across mode switches and permits a Codex base/override pair', async () => {
    const user = userEvent.setup()
    renderWorkspace()

    await user.click(screen.getByRole('button', { name: 'Codex mode' }))
    await user.type(screen.getByTestId('new-scope-path'), 'frontend')
    await user.click(screen.getByTestId('add-scope'))

    const fileName = screen.getByTestId('scope-file-name')
    expect(fileName).toHaveValue('AGENTS.override.md')
    expect(screen.getAllByRole('treeitem', { name: /frontend\/AGENTS/ })).toHaveLength(2)

    await user.click(screen.getByRole('button', { name: 'Portable mode' }))
    expect(fileName).toBeDisabled()
    expect(fileName).toHaveValue('AGENTS.override.md')

    await user.click(screen.getByRole('button', { name: 'Codex mode' }))
    expect(fileName).toBeEnabled()
    expect(fileName).toHaveValue('AGENTS.override.md')
  })

  it('shows an explicit Codex compatibility warning above the 32 KiB combined limit', () => {
    saveWorkbenchState({
      ...createDefaultStorageState(),
      scopeMode: 'codex',
      scopeNodes: [
        {
          id: 'large',
          path: '.',
          fileName: 'AGENTS.md',
          content: `# Large\n\n${'a'.repeat(33 * 1024)}`
        }
      ]
    })

    renderWorkspace()

    expect(screen.getByTestId('codex-size-warning')).toHaveTextContent(
      /Codex compatibility warning: .* exceeds the default 32 KiB/
    )
  })
})
