import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLineUp,
  CheckCircle,
  FileText,
  MagicWand,
  Play,
  WarningCircle
} from '@phosphor-icons/react'

import { Button } from '../../components/Button'
import { DropZone } from '../../components/DropZone'
import { useI18n, type TranslationKey } from '../../i18n'
import { applyLintFix, lintAgentsMarkdown } from '../../lib/agents/linter'
import type { LintIssue, LintSeverity, ScoreCategory } from '../../lib/agents/types'
import { loadWorkbenchState, saveWorkbenchState } from '../../lib/storage'
const weakExample = `# Atlas Web

TODO: add project instructions.

## Commands

- Install: npm install
- Test: your-command-here

## Notes

Keep the code clean.
`

interface LinterWorkspaceProps {
  active: boolean
  onStatus: (message: string) => void
}

type SeverityFilter = 'all' | LintSeverity

function loadInitialContent(): string {
  return loadWorkbenchState().linterContent || weakExample
}

export function LinterWorkspace({ active, onStatus }: LinterWorkspaceProps) {
  const { t } = useI18n()
  const [content, setContent] = useState(loadInitialContent)
  const [scopePath, setScopePath] = useState('')
  const [filter, setFilter] = useState<SeverityFilter>('all')
  const [fileError, setFileError] = useState('')
  const editorRef = useRef<HTMLTextAreaElement>(null)
  const gutterRef = useRef<HTMLDivElement>(null)
  const resultsRef = useRef<HTMLDivElement>(null)
  const report = useMemo(
    () => lintAgentsMarkdown(content, { scopePath: scopePath.trim() || undefined }),
    [content, scopePath]
  )
  const filteredIssues = useMemo(
    () => report.issues.filter((issue) => filter === 'all' || issue.severity === filter),
    [filter, report.issues]
  )
  const lineNumbers = useMemo(
    () => Array.from({ length: Math.max(1, content.split('\n').length) }, (_, index) => index + 1),
    [content]
  )

  useEffect(() => {
    saveWorkbenchState({ ...loadWorkbenchState(), linterContent: content })
  }, [content])

  useEffect(() => {
    const clear = () => {
      setContent(weakExample)
      setScopePath('')
      setFilter('all')
      setFileError('')
    }
    window.addEventListener('workbench:clear', clear)
    return () => window.removeEventListener('workbench:clear', clear)
  }, [])

  const runCheck = () => {
    resultsRef.current?.focus()
    onStatus(t('issueCount', { count: report.issues.length }))
  }

  useEffect(() => {
    const shortcut = (event: Event) => {
      if (active && (event as CustomEvent<string>).detail === 'check') runCheck()
    }
    window.addEventListener('workbench:shortcut', shortcut)
    return () => window.removeEventListener('workbench:shortcut', shortcut)
  })

  const jumpToIssue = (issue: LintIssue) => {
    const editor = editorRef.current
    if (!editor) return
    const lines = content.split('\n')
    const offset = lines
      .slice(0, Math.max(0, issue.line - 1))
      .reduce((sum, line) => sum + line.length + 1, 0)
    const start = Math.min(content.length, Math.max(0, offset + Math.max(0, issue.column - 1)))
    const end = issue.fix
      ? Math.max(start + 1, issue.fix.end)
      : Math.min(content.length, start + (lines[issue.line - 1]?.length ?? 1))
    editor.focus()
    editor.setSelectionRange(start, Math.min(content.length, end))
    const lineHeight = 21
    editor.scrollTop = Math.max(0, (issue.line - 3) * lineHeight)
    if (gutterRef.current) gutterRef.current.style.transform = `translateY(-${editor.scrollTop}px)`
  }

  const applyFix = (issue: LintIssue) => {
    setContent((current) => applyLintFix(current, issue))
    onStatus(t('fixed', { rule: issue.ruleId }))
  }

  const handleFiles = async (files: File[]) => {
    const file = files[0]
    if (!file) return
    try {
      setContent(await file.text())
      setFileError('')
    } catch {
      setFileError(t('importError'))
    }
  }

  const categories: ScoreCategory[] = ['completeness', 'safety', 'clarity', 'maintainability']
  const severityFilters: Array<{ id: SeverityFilter; label: TranslationKey; count: number }> = [
    { id: 'all', label: 'filterAll', count: report.issues.length },
    { id: 'error', label: 'errors', count: report.counts.error },
    { id: 'warning', label: 'warnings', count: report.counts.warning },
    { id: 'info', label: 'information', count: report.counts.info }
  ]

  const issueText = (issue: LintIssue, kind: 'rule' | 'fix') => {
    const key = `${kind}${issue.ruleId}` as TranslationKey
    try {
      return t(key) || (kind === 'rule' ? issue.message : issue.suggestion)
    } catch {
      return kind === 'rule' ? issue.message : issue.suggestion
    }
  }

  return (
    <div className="workspace-view linter-workspace" data-testid="linter-workspace">
      <div className="workspace-heading">
        <div>
          <h1>{t('linterTitle')}</h1>
          <p>{t('linterDescription')}</p>
        </div>
        <div className="workspace-heading__actions">
          <Button
            icon={<FileText />}
            onClick={() => setContent(weakExample)}
            data-testid="load-linter-example"
          >
            {t('loadLinterExample')}
          </Button>
          <Button
            variant="primary"
            icon={<Play weight="fill" />}
            onClick={runCheck}
            data-testid="run-lint"
          >
            {t('runCheck')}
          </Button>
        </div>
      </div>

      <div className="linter-panels">
        <section className="editor-pane" aria-labelledby="linter-editor-heading">
          <div className="pane-heading">
            <div>
              <h2 id="linter-editor-heading">{t('linterEditor')}</h2>
              <p>{t('editorShortcut')}</p>
            </div>
            <span className="editor-stat">
              {t('characterCount', { count: content.length.toLocaleString() })}
            </span>
          </div>

          <DropZone
            compact
            label={t('dropLinter')}
            browseLabel={t('browseFiles')}
            accept=".md,text/markdown,text/plain"
            onFiles={handleFiles}
            testId="linter-dropzone"
          />
          {fileError ? (
            <div className="inline-message inline-message--error" role="alert">
              <WarningCircle weight="fill" /> {fileError}
            </div>
          ) : null}

          <div className="form-section">
            <div className="field">
              <label className="field__label" htmlFor="linter-scope-path">
                {t('linterScopePath')}
              </label>
              <input
                id="linter-scope-path"
                type="text"
                value={scopePath}
                onChange={(event) => setScopePath(event.target.value)}
                placeholder={t('linterScopePathPlaceholder')}
                aria-describedby="linter-scope-path-help"
                autoComplete="off"
                spellCheck={false}
                data-testid="linter-scope-path"
              />
              <small id="linter-scope-path-help">{t('linterScopePathHelp')}</small>
            </div>
          </div>

          <div className="editor-frame">
            <div className="line-number-viewport" aria-hidden="true">
              <div className="line-numbers" ref={gutterRef}>
                {lineNumbers.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </div>
            </div>
            <textarea
              ref={editorRef}
              className="code-editor"
              aria-label={t('linterEditor')}
              placeholder={t('linterPlaceholder')}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              onScroll={(event) => {
                if (gutterRef.current) {
                  gutterRef.current.style.transform = `translateY(-${event.currentTarget.scrollTop}px)`
                }
              }}
              spellCheck={false}
              data-testid="linter-editor"
            />
          </div>
        </section>

        <section className="results-pane" aria-labelledby="results-heading">
          <div className="score-overview" ref={resultsRef} tabIndex={-1}>
            <div
              className={`score-number score-number--${report.score >= 80 ? 'good' : report.score >= 55 ? 'medium' : 'low'}`}
            >
              <span>{report.score}</span>
              <small>/ 100</small>
            </div>
            <div>
              <h2 id="results-heading">{t('overallScore')}</h2>
              <p>{t('scoreOutOf', { score: report.score })}</p>
              <div className="severity-counts" aria-label={t('issues')}>
                <span className="severity-count severity-count--error">
                  {report.counts.error} {t('errors')}
                </span>
                <span className="severity-count severity-count--warning">
                  {report.counts.warning} {t('warnings')}
                </span>
                <span className="severity-count severity-count--info">
                  {report.counts.info} {t('information')}
                </span>
              </div>
            </div>
          </div>

          <div className="category-scores">
            {categories.map((category) => {
              const score = report.categories[category]
              return (
                <div className="category-score" key={category}>
                  <span>{t(category)}</span>
                  <strong>
                    {score.score}
                    <small>/{score.max}</small>
                  </strong>
                </div>
              )
            })}
          </div>

          <div className="lint-notice">
            <CheckCircle aria-hidden="true" />
            <div>
              <p>{t('lintDisclaimer')}</p>
              <p>{t('secretDisclaimer')}</p>
            </div>
          </div>

          <div className="issues-heading">
            <div>
              <h2>{t('issues')}</h2>
              <span>{t('issueCount', { count: report.issues.length })}</span>
            </div>
            <div className="filter-tabs" aria-label={t('filterIssues')}>
              {severityFilters.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={filter === item.id}
                  onClick={() => setFilter(item.id)}
                  data-testid={`filter-${item.id}`}
                >
                  {t(item.label)} <span>{item.count}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="issue-list" data-testid="lint-issues">
            {filteredIssues.length ? (
              filteredIssues.map((issue) => (
                <details
                  className={`issue issue--${issue.severity}`}
                  key={`${issue.id}-${issue.line}`}
                  open
                >
                  <summary>
                    <span className="issue__severity">{t(issue.severity)}</span>
                    <strong>{issue.ruleId}</strong>
                    <span className="issue__message">{issueText(issue, 'rule')}</span>
                    <span className="issue__location">
                      {t('lineColumn', { line: issue.line, column: issue.column })}
                    </span>
                  </summary>
                  <div className="issue__detail">
                    <p>{issueText(issue, 'fix')}</p>
                    <div className="issue__actions">
                      <Button
                        compact
                        variant="quiet"
                        icon={<ArrowLineUp />}
                        onClick={() => jumpToIssue(issue)}
                      >
                        {t('jumpToIssue')}
                      </Button>
                      {issue.fixable ? (
                        <Button
                          compact
                          variant="primary"
                          icon={<MagicWand />}
                          onClick={() => applyFix(issue)}
                          data-testid={`fix-${issue.ruleId}`}
                        >
                          {t('safeFix')}
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </details>
              ))
            ) : (
              <div className="empty-state">
                <CheckCircle weight="fill" />
                <strong>{t('noIssues')}</strong>
                <p>{t('noIssuesDetail')}</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
