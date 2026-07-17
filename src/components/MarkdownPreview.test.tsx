import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { I18nProvider } from '../i18n'
import { MarkdownPreview } from './MarkdownPreview'

describe('MarkdownPreview security', () => {
  it('ignores raw HTML and blocks Markdown images from creating network-capable elements', () => {
    const markdown = `# Safe preview

<script>window.evil = true</script>
<img src="https://example.invalid/raw.png" onerror="window.evil = true">

![tracking pixel](https://example.invalid/track.gif)

[unsafe link](javascript:window.evil=true)
`
    const { container } = render(
      <I18nProvider locale="en" onLocaleChange={() => undefined}>
        <MarkdownPreview markdown={markdown} />
      </I18nProvider>
    )

    expect(container.querySelector('script')).not.toBeInTheDocument()
    expect(container.querySelector('img')).not.toBeInTheDocument()
    expect(screen.getByTestId('blocked-markdown-image')).toHaveTextContent('tracking pixel')
    expect(screen.getByText('unsafe link')).not.toHaveAttribute('href')
    expect(container.querySelector('a[href^="javascript:"]')).not.toBeInTheDocument()
    expect((window as typeof window & { evil?: boolean }).evil).toBeUndefined()
  })
})
