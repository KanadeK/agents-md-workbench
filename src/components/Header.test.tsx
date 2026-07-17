import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { I18nProvider } from '../i18n'
import { Header } from './Header'

describe('Header', () => {
  afterEach(cleanup)

  it('routes workspace, language, theme, clear-data, brand, and repository controls', async () => {
    const user = userEvent.setup()
    const onWorkspaceChange = vi.fn()
    const onLocaleChange = vi.fn()
    const onThemeChange = vi.fn()
    const onClearData = vi.fn()

    const { container } = render(
      <I18nProvider locale="en" onLocaleChange={onLocaleChange}>
        <Header
          activeWorkspace="linter"
          onWorkspaceChange={onWorkspaceChange}
          theme="system"
          onThemeChange={onThemeChange}
          onClearData={onClearData}
        />
      </I18nProvider>
    )

    expect(screen.getByTestId('nav-linter')).toHaveAttribute('aria-current', 'page')
    expect(screen.getByTestId('nav-composer')).not.toHaveAttribute('aria-current')
    expect(container.querySelector('.brand__mark')).toHaveAttribute('src', './favicon.svg')

    await user.click(screen.getByRole('button', { name: 'AGENTS.md Workbench' }))
    await user.click(screen.getByTestId('nav-scope'))
    expect(onWorkspaceChange).toHaveBeenNthCalledWith(1, 'composer')
    expect(onWorkspaceChange).toHaveBeenNthCalledWith(2, 'scope')

    await user.selectOptions(screen.getByTestId('language-select'), 'zh-CN')
    await user.selectOptions(screen.getByTestId('theme-select'), 'dark')
    await user.click(screen.getByTestId('clear-local-data'))
    expect(onLocaleChange).toHaveBeenCalledWith('zh-CN')
    expect(onThemeChange).toHaveBeenCalledWith('dark')
    expect(onClearData).toHaveBeenCalledOnce()

    expect(screen.getByRole('link', { name: 'View source on GitHub' })).toHaveAttribute(
      'href',
      'https://github.com/KanadeK/agents-md-workbench'
    )
    expect(screen.getByRole('link', { name: 'View source on GitHub' })).toHaveAttribute(
      'rel',
      'noreferrer'
    )
  })
})
