import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { I18nProvider } from '../../i18n'
import type { Language } from '../../lib/agents/types'
import { LinterWorkspace } from './LinterWorkspace'

const renderWorkspace = (locale: Language = 'en') =>
  render(
    <I18nProvider locale={locale} onLocaleChange={vi.fn()}>
      <LinterWorkspace active onStatus={vi.fn()} />
    </I18nProvider>
  )

describe('LinterWorkspace', () => {
  afterEach(cleanup)

  beforeEach(() => {
    localStorage.clear()
  })

  it('runs nested-scope checks when a relative scope path is provided', async () => {
    const user = userEvent.setup()
    renderWorkspace()
    const issues = within(screen.getByTestId('lint-issues'))

    expect(issues.queryByText('AG014')).not.toBeInTheDocument()
    await user.type(screen.getByTestId('linter-scope-path'), 'services/payments')

    expect(await issues.findByText('AG014')).toBeInTheDocument()
    await user.clear(screen.getByTestId('linter-scope-path'))
    await waitFor(() => expect(issues.queryByText('AG014')).not.toBeInTheDocument())
  })

  it('localizes the scope-path field and helper text in Simplified Chinese', () => {
    renderWorkspace('zh-CN')

    expect(screen.getByLabelText('嵌套作用域路径（可选）')).toBeInTheDocument()
    expect(screen.getByText('填写此文件适用的相对目录；项目根级指导请留空。')).toBeInTheDocument()
  })
})
