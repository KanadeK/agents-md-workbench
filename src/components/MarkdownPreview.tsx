import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

import { useI18n } from '../i18n'

interface MarkdownPreviewProps {
  markdown: string
  testId?: string
}

export function MarkdownPreview({ markdown, testId = 'markdown-preview' }: MarkdownPreviewProps) {
  const { t } = useI18n()
  return (
    <div className="markdown-body" data-testid={testId}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        skipHtml
        components={{
          a: ({ children, href, title }) =>
            href ? (
              <a href={href} title={title}>
                {children}
              </a>
            ) : (
              <span>{children}</span>
            ),
          img: ({ alt }) => (
            <span className="blocked-image" role="note" data-testid="blocked-markdown-image">
              {t('blockedImage', { alt: alt || 'untitled' })}
            </span>
          )
        }}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  )
}
