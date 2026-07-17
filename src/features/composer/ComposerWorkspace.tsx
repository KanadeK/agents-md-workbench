import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent
} from 'react'
import {
  ArrowsOutLineHorizontal,
  Check,
  ClipboardText,
  DownloadSimple,
  FileMd,
  FloppyDisk,
  MagicWand,
  X
} from '@phosphor-icons/react'

import { Button } from '../../components/Button'
import { DropZone } from '../../components/DropZone'
import { MarkdownPreview } from '../../components/MarkdownPreview'
import { getTemplate, templates, type TemplateId } from '../../data/templates'
import { useI18n, type TranslationKey } from '../../i18n'
import {
  defaultComposerForm,
  generateAgentsMarkdown,
  parseAgentsMarkdown
} from '../../lib/agents/composer'
import type { ComposerForm, ImportSuggestion } from '../../lib/agents/types'
import { applyImportSuggestions, inferProjectFiles, type ImportError } from '../../lib/importers'
import { loadWorkbenchState, saveWorkbenchState } from '../../lib/storage'

interface ComposerWorkspaceProps {
  active: boolean
  onStatus: (message: string) => void
}

type TextField = Exclude<keyof ComposerForm, 'language' | 'packageManager'>

interface FieldDefinition {
  field: TextField
  label: TranslationKey
  multiline?: boolean
  code?: boolean
}

const basics: FieldDefinition[] = [
  { field: 'projectName', label: 'fieldProjectName' },
  { field: 'description', label: 'fieldDescription', multiline: true },
  { field: 'techStack', label: 'fieldTechStack' },
  { field: 'workingDirectory', label: 'fieldWorkingDirectory', code: true }
]

const commands: FieldDefinition[] = [
  { field: 'installCommand', label: 'fieldInstallCommand', code: true },
  { field: 'devCommand', label: 'fieldDevCommand', code: true },
  { field: 'buildCommand', label: 'fieldBuildCommand', code: true },
  { field: 'testCommand', label: 'fieldTestCommand', code: true },
  { field: 'lintCommand', label: 'fieldLintCommand', code: true },
  { field: 'typecheckCommand', label: 'fieldTypecheckCommand', code: true },
  { field: 'formatCommand', label: 'fieldFormatCommand', code: true }
]

const guidance: FieldDefinition[] = [
  { field: 'projectStructure', label: 'fieldProjectStructure', multiline: true },
  { field: 'codeStyle', label: 'fieldCodeStyle', multiline: true },
  {
    field: 'architectureConstraints',
    label: 'fieldArchitectureConstraints',
    multiline: true
  },
  { field: 'protectedAreas', label: 'fieldProtectedAreas', multiline: true },
  { field: 'prohibitedActions', label: 'fieldProhibitedActions', multiline: true },
  {
    field: 'validationRequirements',
    label: 'fieldValidationRequirements',
    multiline: true
  },
  {
    field: 'contributionGuidelines',
    label: 'fieldContributionGuidelines',
    multiline: true
  },
  { field: 'additionalNotes', label: 'fieldAdditionalNotes', multiline: true }
]

const fieldLabel: Partial<Record<keyof ComposerForm, TranslationKey>> = Object.fromEntries(
  [...basics, ...commands, ...guidance].map((item) => [item.field, item.label])
) as Partial<Record<keyof ComposerForm, TranslationKey>>

const templateLabel: Record<TemplateId, TranslationKey> = {
  general: 'templateGeneral',
  'node-typescript': 'templateNode',
  'react-vite': 'templateReact',
  python: 'templatePython',
  go: 'templateGo',
  rust: 'templateRust',
  godot: 'templateGodot',
  monorepo: 'templateMonorepo'
}

function loadInitialForm(): ComposerForm {
  return loadWorkbenchState().composer
}

function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

export function ComposerWorkspace({ active, onStatus }: ComposerWorkspaceProps) {
  const { t } = useI18n()
  const [form, setForm] = useState<ComposerForm>(loadInitialForm)
  const [templateId, setTemplateId] = useState<TemplateId>('general')
  const [previewMode, setPreviewMode] = useState<'rendered' | 'source'>('rendered')
  const [suggestions, setSuggestions] = useState<ImportSuggestion[]>([])
  const [selectedSuggestions, setSelectedSuggestions] = useState<Set<number>>(new Set())
  const [importErrors, setImportErrors] = useState<ImportError[]>([])
  const [importing, setImporting] = useState(false)
  const [panelPercent, setPanelPercent] = useState(51)
  const panelRef = useRef<HTMLDivElement>(null)
  const markdown = useMemo(() => generateAgentsMarkdown(form), [form])

  useEffect(() => {
    saveWorkbenchState({ ...loadWorkbenchState(), composer: form })
  }, [form])

  useEffect(() => {
    const clear = () => {
      setForm({ ...defaultComposerForm })
      setTemplateId('general')
      setSuggestions([])
      setImportErrors([])
    }
    window.addEventListener('workbench:clear', clear)
    return () => window.removeEventListener('workbench:clear', clear)
  }, [])

  const copyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(markdown)
      onStatus(t('copied'))
    } catch {
      onStatus(t('copyFailed'))
    }
  }

  const downloadMarkdown = () => {
    downloadBlob(new Blob([markdown], { type: 'text/markdown;charset=utf-8' }), 'AGENTS.md')
    onStatus(t('downloaded'))
  }

  useEffect(() => {
    const shortcut = (event: Event) => {
      if (!active) return
      const action = (event as CustomEvent<string>).detail
      if (action === 'save') downloadMarkdown()
      if (action === 'copy') void copyMarkdown()
    }
    window.addEventListener('workbench:shortcut', shortcut)
    return () => window.removeEventListener('workbench:shortcut', shortcut)
  })

  const update = <K extends keyof ComposerForm>(field: K, value: ComposerForm[K]) => {
    setForm((current) => ({ ...current, [field]: value }))
  }

  const chooseTemplate = (id: TemplateId) => {
    setTemplateId(id)
    setForm(getTemplate(id, form.language))
  }

  const chooseOutputLanguage = (language: ComposerForm['language']) => {
    const currentTemplate = getTemplate(templateId, form.language)
    const templateIsUnmodified = (Object.keys(currentTemplate) as Array<keyof ComposerForm>).every(
      (field) => form[field] === currentTemplate[field]
    )
    setForm(templateIsUnmodified ? getTemplate(templateId, language) : { ...form, language })
  }

  const handleFiles = async (files: File[]) => {
    setImporting(true)
    setImportErrors([])
    try {
      const agentsFiles = files.filter((file) => /^AGENTS(?:\.override)?\.md$/i.test(file.name))
      const projectFiles = files.filter((file) => !agentsFiles.includes(file))

      if (agentsFiles[0]) {
        const imported = parseAgentsMarkdown(await agentsFiles[0].text())
        setForm(imported)
        onStatus(t('agentsImported'))
      }

      if (projectFiles.length) {
        const result = await inferProjectFiles(projectFiles, form)
        setSuggestions(result.suggestions)
        setSelectedSuggestions(new Set(result.suggestions.map((_, index) => index)))
        setImportErrors(result.errors)
        if (!result.suggestions.length && !result.errors.length) onStatus(t('noSuggestions'))
      }
    } catch {
      setImportErrors([
        { source: files[0]?.name ?? 'file', code: 'read-error', message: t('importError') }
      ])
    } finally {
      setImporting(false)
    }
  }

  const applySuggestions = () => {
    const picked = suggestions.filter((_, index) => selectedSuggestions.has(index))
    setForm((current) => applyImportSuggestions(current, picked, { overwrite: true }))
    setSuggestions([])
    setSelectedSuggestions(new Set())
  }

  const startResize = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const container = panelRef.current
    if (!container) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    let latestPercent = panelPercent
    const controller = new AbortController()
    const updateWidth = (pointerEvent: PointerEvent) => {
      const bounds = container.getBoundingClientRect()
      latestPercent = Math.min(
        68,
        Math.max(35, ((pointerEvent.clientX - bounds.left) / bounds.width) * 100)
      )
      container.style.setProperty('--composer-left', `${latestPercent}%`)
    }
    const stop = () => {
      controller.abort()
      setPanelPercent(latestPercent)
    }
    window.addEventListener('pointermove', updateWidth, { signal: controller.signal })
    window.addEventListener('pointerup', stop, { once: true, signal: controller.signal })
    window.addEventListener('pointercancel', stop, { once: true, signal: controller.signal })
    window.addEventListener('blur', stop, { once: true, signal: controller.signal })
  }

  const resizeWithKeyboard = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    const step = event.shiftKey ? 5 : 2
    let nextPercent: number | undefined
    if (event.key === 'ArrowLeft') nextPercent = panelPercent - step
    if (event.key === 'ArrowRight') nextPercent = panelPercent + step
    if (event.key === 'Home') nextPercent = 35
    if (event.key === 'End') nextPercent = 68
    if (nextPercent === undefined) return
    event.preventDefault()
    setPanelPercent(Math.min(68, Math.max(35, nextPercent)))
  }

  const renderFields = (items: FieldDefinition[]) =>
    items.map(({ code, field, label, multiline }) => (
      <label className={`field${multiline ? ' field--wide' : ''}`} key={field}>
        <span className="field__label">{t(label)}</span>
        {multiline ? (
          <textarea
            rows={field === 'description' ? 2 : 3}
            value={form[field]}
            onChange={(event) => update(field, event.target.value)}
            data-testid={`composer-${field}`}
          />
        ) : (
          <input
            className={code ? 'code-input' : undefined}
            value={form[field]}
            onChange={(event) => update(field, event.target.value)}
            data-testid={`composer-${field}`}
          />
        )}
      </label>
    ))

  const panelStyle = { '--composer-left': `${panelPercent}%` } as CSSProperties

  return (
    <div className="workspace-view composer-workspace" data-testid="composer-workspace">
      <div className="workspace-heading">
        <div>
          <h1>{t('composerTitle')}</h1>
          <p>{t('composerDescription')}</p>
        </div>
        <div className="workspace-heading__actions">
          <Button
            icon={<MagicWand />}
            onClick={() => {
              setTemplateId('react-vite')
              setForm(getTemplate('react-vite', form.language))
            }}
            data-testid="load-example"
          >
            {t('loadExample')}
          </Button>
          <Button
            icon={<FloppyDisk />}
            onClick={() => {
              setForm(getTemplate('general', form.language))
              setTemplateId('general')
            }}
            data-testid="reset-composer"
          >
            {t('restoreDefaults')}
          </Button>
        </div>
      </div>

      <div className="composer-toolbar" aria-label={t('composerTitle')}>
        <label className="toolbar-field">
          <span>{t('template')}</span>
          <select
            value={templateId}
            onChange={(event) => chooseTemplate(event.target.value as TemplateId)}
            data-testid="template-select"
          >
            {templates.map((item) => (
              <option key={item.id} value={item.id}>
                {t(templateLabel[item.id])}
              </option>
            ))}
          </select>
        </label>
        <label className="toolbar-field">
          <span>{t('outputLanguage')}</span>
          <select
            value={form.language}
            onChange={(event) =>
              chooseOutputLanguage(event.target.value as ComposerForm['language'])
            }
            data-testid="output-language-select"
          >
            <option value="en">{t('english')}</option>
            <option value="zh-CN">{t('chinese')}</option>
          </select>
        </label>
        <span className="toolbar-spacer" />
        <Button
          icon={<ClipboardText />}
          onClick={() => void copyMarkdown()}
          data-testid="copy-markdown"
        >
          {t('copyMarkdown')}
        </Button>
        <Button
          variant="primary"
          icon={<DownloadSimple />}
          onClick={downloadMarkdown}
          data-testid="download-agents"
        >
          {t('downloadAgents')}
        </Button>
      </div>

      <div className="composer-panels" ref={panelRef} style={panelStyle}>
        <div className="composer-form-panel scroll-panel">
          <DropZone
            label={t('dropComposer')}
            detail={t('supportedFiles')}
            browseLabel={t('browseFiles')}
            multiple
            onFiles={handleFiles}
            testId="composer-dropzone"
          >
            {importing ? <span className="drop-zone__status">{t('loading')}</span> : null}
          </DropZone>

          {importErrors.length ? (
            <div className="inline-message inline-message--error" role="alert">
              <strong>{t('importError')}</strong>
              <ul>
                {importErrors.map((error) => (
                  <li key={`${error.source}-${error.code}`}>{error.message}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {suggestions.length ? (
            <section className="suggestion-panel" aria-labelledby="suggestion-title">
              <div className="suggestion-panel__heading">
                <div>
                  <h2 id="suggestion-title">{t('importReview')}</h2>
                  <p>{t('importReviewDetail')}</p>
                </div>
                <Button
                  compact
                  variant="quiet"
                  icon={<X />}
                  onClick={() => setSuggestions([])}
                  aria-label={t('dismissSuggestions')}
                >
                  {t('dismissSuggestions')}
                </Button>
              </div>
              <div className="suggestion-list">
                {suggestions.map((suggestion, index) => {
                  const checked = selectedSuggestions.has(index)
                  const labelKey = fieldLabel[suggestion.field]
                  return (
                    <label
                      className="suggestion-item"
                      key={`${suggestion.source}-${suggestion.field}`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          setSelectedSuggestions((current) => {
                            const next = new Set(current)
                            if (next.has(index)) next.delete(index)
                            else next.add(index)
                            return next
                          })
                        }}
                      />
                      <span>
                        <strong>{labelKey ? t(labelKey) : suggestion.field}</strong>
                        <code>{suggestion.value}</code>
                        <small>
                          {t('suggestionSource', { source: suggestion.source })}
                          {' · '}
                          {suggestion.wouldOverwrite
                            ? t('suggestionOverwrite')
                            : t('suggestionNew')}
                        </small>
                      </span>
                    </label>
                  )
                })}
              </div>
              <Button
                variant="primary"
                icon={<Check />}
                disabled={!selectedSuggestions.size}
                onClick={applySuggestions}
                data-testid="apply-import-suggestions"
              >
                {t('applySelected')}
              </Button>
            </section>
          ) : null}

          <div className="form-section">
            <h2>{t('projectBasics')}</h2>
            <div className="field-grid">
              {renderFields(basics)}
              <label className="field">
                <span className="field__label">{t('fieldPackageManager')}</span>
                <input
                  value={form.packageManager}
                  onChange={(event) => update('packageManager', event.target.value)}
                  list="package-managers"
                  data-testid="composer-packageManager"
                />
                <datalist id="package-managers">
                  <option value="npm" />
                  <option value="pnpm" />
                  <option value="yarn" />
                  <option value="pip" />
                  <option value="Cargo" />
                  <option value="Go modules" />
                </datalist>
              </label>
            </div>
          </div>

          <div className="form-section">
            <h2>{t('commands')}</h2>
            <div className="field-grid">{renderFields(commands)}</div>
          </div>

          <div className="form-section">
            <h2>{t('guidance')}</h2>
            <div className="field-grid">{renderFields(guidance)}</div>
          </div>
        </div>

        <button
          className="panel-resizer"
          type="button"
          role="separator"
          aria-orientation="vertical"
          aria-valuemin={35}
          aria-valuemax={68}
          aria-valuenow={Math.round(panelPercent)}
          aria-label={t('resizePanels')}
          title={t('resizePanels')}
          onPointerDown={startResize}
          onKeyDown={resizeWithKeyboard}
        >
          <ArrowsOutLineHorizontal aria-hidden="true" />
        </button>

        <div className="preview-panel scroll-panel">
          <div className="preview-panel__header">
            <div>
              <h2>{t('preview')}</h2>
              <p>{t('previewDescription')}</p>
            </div>
            <div className="segmented-control" aria-label={t('preview')}>
              <button
                type="button"
                aria-pressed={previewMode === 'rendered'}
                onClick={() => setPreviewMode('rendered')}
              >
                <FileMd /> {t('preview')}
              </button>
              <button
                type="button"
                aria-pressed={previewMode === 'source'}
                onClick={() => setPreviewMode('source')}
              >
                <ClipboardText /> {t('markdownSource')}
              </button>
            </div>
          </div>
          {previewMode === 'rendered' ? (
            <MarkdownPreview markdown={markdown} />
          ) : (
            <pre className="markdown-source" data-testid="markdown-source">
              <code>{markdown}</code>
            </pre>
          )}
        </div>
      </div>
    </div>
  )
}
