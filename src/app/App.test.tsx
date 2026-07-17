import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { App } from './App'

describe('App preferences', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
    document.documentElement.lang = ''
  })

  it('switches the complete interface language without changing generated file language', async () => {
    const user = userEvent.setup()
    render(<App />)

    expect(
      screen.getByRole('heading', { name: 'Compose clear project guidance' })
    ).toBeInTheDocument()
    const outputLanguage = screen.getByRole('combobox', { name: 'Generated file language' })
    expect(outputLanguage).toHaveValue('en')

    await user.selectOptions(screen.getByRole('combobox', { name: 'Interface language' }), 'zh-CN')

    expect(screen.getByRole('heading', { name: '编写清晰的项目指导' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: '生成文件语言' })).toHaveValue('en')
    expect(document.documentElement).toHaveAttribute('lang', 'zh-CN')
  })

  it('applies manual dark and light themes to the whole document', async () => {
    const user = userEvent.setup()
    render(<App />)

    const theme = screen.getByRole('combobox', { name: 'Theme' })
    await user.selectOptions(theme, 'dark')
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe('dark'))

    await user.selectOptions(theme, 'light')
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe('light'))
    expect(localStorage.getItem('agents-md-workbench:theme')).toBe('light')
  })

  it('keeps keyboard focus inside the clear-data dialog and restores it on Escape', async () => {
    const user = userEvent.setup()
    render(<App />)

    const trigger = screen.getByTestId('clear-local-data')
    await user.click(trigger)

    const dialog = screen.getByRole('dialog', { name: 'Clear local data' })
    const cancel = screen.getByRole('button', { name: 'Cancel' })
    const confirm = screen.getByTestId('confirm-clear-data')
    await waitFor(() => expect(cancel).toHaveFocus())

    await user.tab({ shift: true })
    expect(confirm).toHaveFocus()
    await user.tab()
    expect(cancel).toHaveFocus()

    await user.keyboard('{Escape}')
    expect(dialog).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('prevents only the shortcuts owned by the active workspace', async () => {
    const user = userEvent.setup()
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:shortcut-test')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) }
    })
    render(<App />)

    const shortcut = (key: string, values: KeyboardEventInit = {}) => {
      const event = new KeyboardEvent('keydown', {
        key,
        bubbles: true,
        cancelable: true,
        ...values
      })
      act(() => window.dispatchEvent(event))
      return event
    }

    expect(shortcut('s').defaultPrevented).toBe(false)
    expect(shortcut('Enter', { ctrlKey: true }).defaultPrevented).toBe(false)
    expect(shortcut('s', { ctrlKey: true }).defaultPrevented).toBe(true)
    expect(shortcut('c', { ctrlKey: true, shiftKey: true }).defaultPrevented).toBe(true)

    await user.click(screen.getByTestId('nav-linter'))
    expect(shortcut('s', { ctrlKey: true }).defaultPrevented).toBe(false)
    expect(shortcut('Enter', { metaKey: true }).defaultPrevented).toBe(true)

    await user.click(screen.getByTestId('nav-scope'))
    expect(shortcut('s', { metaKey: true }).defaultPrevented).toBe(false)
    expect(shortcut('Enter', { ctrlKey: true }).defaultPrevented).toBe(false)

    await user.click(screen.getByTestId('nav-composer'))
    expect(shortcut('s', { metaKey: true }).defaultPrevented).toBe(true)
  })

  it('confirms clearing Workbench data, restores initial controls, and preserves unrelated storage', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.clear(screen.getByTestId('composer-projectName'))
    await user.type(screen.getByTestId('composer-projectName'), 'Private local draft')
    await user.selectOptions(screen.getByTestId('theme-select'), 'dark')
    localStorage.setItem('agents-workbench:legacy-extra', 'remove me')
    localStorage.setItem('unrelated-application', 'keep me')

    await user.click(screen.getByTestId('clear-local-data'))
    await user.click(screen.getByTestId('confirm-clear-data'))

    await waitFor(() =>
      expect(screen.getByTestId('composer-projectName')).toHaveValue('My Project')
    )
    expect(screen.getByTestId('theme-select')).toHaveValue('system')
    expect(localStorage.getItem('agents-workbench:legacy-extra')).toBeNull()
    expect(localStorage.getItem('unrelated-application')).toBe('keep me')
    expect(screen.getByTestId('toast')).toHaveTextContent('Local data cleared.')
  })
})
