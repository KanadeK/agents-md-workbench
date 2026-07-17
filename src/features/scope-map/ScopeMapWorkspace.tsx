import {
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent
} from 'react'
import {
  ArrowDown,
  CheckCircle,
  DownloadSimple,
  FileMd,
  Folder,
  FolderOpen,
  Plus,
  Trash,
  Warning
} from '@phosphor-icons/react'

import { Button } from '../../components/Button'
import { MarkdownPreview } from '../../components/MarkdownPreview'
import { useI18n } from '../../i18n'
import {
  detectScopeConflicts,
  exportScopeZip,
  isScopeFileLocationAvailable,
  mergeScopeGuidance,
  nextScopeFileName,
  renameScopePath,
  validateScopePath
} from '../../lib/agents/scope'
import type { ScopeFileName, ScopeMode, ScopeNode } from '../../lib/agents/types'
import { loadWorkbenchState, saveWorkbenchState } from '../../lib/storage'

const starterNodes: ScopeNode[] = [
  {
    id: 'root',
    path: '.',
    fileName: 'AGENTS.md',
    content: `# Project guidance

## Commands

- Install dependencies with \`npm ci\`.
- Run \`npm test\` after changing code.

## Boundaries

- Keep changes focused and do not bypass repository checks.
`
  },
  {
    id: 'frontend',
    path: 'frontend',
    fileName: 'AGENTS.md',
    content: `# Frontend guidance

- Follow accessible React patterns.
- Run \`npm run typecheck\` and \`npm run test\` after UI changes.
`
  }
]

interface ScopeMapWorkspaceProps {
  active: boolean
  onStatus: (message: string) => void
}

function loadInitialState(): { nodes: ScopeNode[]; mode: ScopeMode; selectedId: string } {
  const stored = loadWorkbenchState()
  if (stored.scopeNodes.length) {
    return {
      nodes: stored.scopeNodes,
      mode: stored.scopeMode,
      selectedId: stored.scopeNodes[0]?.id ?? 'root'
    }
  }
  return { nodes: starterNodes, mode: 'portable', selectedId: 'frontend' }
}

function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

function pathDepth(path: string): number {
  return path === '.' ? 0 : path.split('/').length
}

function pathName(path: string): string {
  return path === '.' ? '.' : (path.split('/').at(-1) ?? path)
}

export function ScopeMapWorkspace({ onStatus }: ScopeMapWorkspaceProps) {
  const { t } = useI18n()
  const [initial] = useState(loadInitialState)
  const [nodes, setNodes] = useState<ScopeNode[]>(initial.nodes)
  const [mode, setMode] = useState<ScopeMode>(initial.mode)
  const [selectedId, setSelectedId] = useState(initial.selectedId)
  const [newPath, setNewPath] = useState('')
  const [pathDraft, setPathDraft] = useState(
    () => initial.nodes.find((node) => node.id === initial.selectedId)?.path ?? '.'
  )
  const [newPathError, setNewPathError] = useState('')
  const [pathDraftError, setPathDraftError] = useState('')
  const [fileNameError, setFileNameError] = useState('')
  const [exporting, setExporting] = useState(false)
  const selected = nodes.find((node) => node.id === selectedId) ?? nodes[0]

  useEffect(() => {
    saveWorkbenchState({ ...loadWorkbenchState(), scopeNodes: nodes, scopeMode: mode })
  }, [mode, nodes])

  useEffect(() => {
    const clear = () => {
      setNodes(starterNodes)
      setMode('portable')
      setSelectedId('frontend')
      setNewPath('')
      setPathDraft('frontend')
      setNewPathError('')
      setPathDraftError('')
      setFileNameError('')
    }
    window.addEventListener('workbench:clear', clear)
    return () => window.removeEventListener('workbench:clear', clear)
  }, [])

  const merged = useMemo(
    () => mergeScopeGuidance(nodes, selected?.path ?? '.', mode),
    [mode, nodes, selected?.path]
  )
  const conflicts = useMemo(
    () => detectScopeConflicts(nodes, selected?.path ?? '.', mode),
    [mode, nodes, selected?.path]
  )

  const updateSelected = (values: Partial<ScopeNode>) => {
    if (!selected) return
    setNodes((current) =>
      current.map((node) => (node.id === selected.id ? { ...node, ...values } : node))
    )
  }

  const selectScope = (id: string, path: string) => {
    setSelectedId(id)
    setPathDraft(path)
    setPathDraftError('')
    setFileNameError('')
  }

  const addScope = () => {
    const validation = validateScopePath(newPath)
    if (!validation.valid || !validation.normalized || validation.normalized === '.') {
      setNewPathError(t('invalidPath'))
      return
    }
    const fileName = nextScopeFileName(nodes, validation.normalized, mode)
    if (!fileName) {
      setNewPathError(t('duplicatePath'))
      return
    }
    const id = `scope-${Date.now().toString(36)}`
    setNodes((current) => [
      ...current,
      {
        id,
        path: validation.normalized as string,
        fileName,
        content: ''
      }
    ])
    selectScope(id, validation.normalized)
    setNewPath('')
    setNewPathError('')
  }

  const renameScope = () => {
    if (!selected || selected.path === '.') return
    const validation = validateScopePath(pathDraft)
    if (!validation.valid || !validation.normalized || validation.normalized === '.') {
      setPathDraftError(t('invalidPath'))
      return
    }
    const result = renameScopePath(nodes, selected.id, validation.normalized)
    if (!result.valid) {
      setPathDraftError(t('duplicatePath'))
      return
    }
    setNodes(result.nodes)
    setPathDraft(result.normalizedPath ?? validation.normalized)
    setPathDraftError('')
  }

  const removeSelected = () => {
    if (!selected || selected.path === '.') return
    if (!window.confirm(t('deleteScopeConfirm'))) return
    const next = nodes.filter((node) => node.id !== selected.id)
    setNodes(next)
    selectScope(next[0]?.id ?? 'root', next[0]?.path ?? '.')
  }

  const changeMode = (nextMode: ScopeMode) => {
    setMode(nextMode)
    setFileNameError('')
  }

  const changeFileName = (fileName: ScopeFileName) => {
    if (!selected) return
    if (!isScopeFileLocationAvailable(nodes, selected.path, fileName, selected.id)) {
      setFileNameError(t('duplicatePath'))
      return
    }
    updateSelected({ fileName })
    setFileNameError('')
  }

  const exportZip = async () => {
    setExporting(true)
    try {
      saveBlob(await exportScopeZip(nodes, mode), 'agents-md-scopes.zip')
      onStatus(t('zipDownloaded'))
    } catch {
      onStatus(t('exportError'))
    } finally {
      setExporting(false)
    }
  }

  const sortedNodes = [...nodes].sort(
    (first, second) =>
      pathDepth(first.path) - pathDepth(second.path) || first.path.localeCompare(second.path)
  )
  const navigateTree = (event: ReactKeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    let nextIndex: number | undefined
    if (event.key === 'ArrowUp') nextIndex = Math.max(0, currentIndex - 1)
    if (event.key === 'ArrowDown') nextIndex = Math.min(sortedNodes.length - 1, currentIndex + 1)
    if (event.key === 'Home') nextIndex = 0
    if (event.key === 'End') nextIndex = sortedNodes.length - 1
    if (nextIndex === undefined || nextIndex === currentIndex) return

    event.preventDefault()
    const nextNode = sortedNodes[nextIndex]
    if (!nextNode) return
    selectScope(nextNode.id, nextNode.path)
    event.currentTarget.parentElement
      ?.querySelectorAll<HTMLButtonElement>('[role="treeitem"]')
      .item(nextIndex)
      .focus()
  }
  const sizeKiB = (merged.sizeBytes / 1024).toFixed(1)

  return (
    <div className="workspace-view scope-workspace" data-testid="scope-workspace">
      <div className="workspace-heading">
        <div>
          <h1>{t('scopeTitle')}</h1>
          <p>{t('scopeDescription')}</p>
        </div>
        <div className="workspace-heading__actions">
          <div className="mode-switch" aria-label={t('mode')}>
            <button
              type="button"
              aria-pressed={mode === 'portable'}
              onClick={() => changeMode('portable')}
            >
              {t('portableMode')}
            </button>
            <button
              type="button"
              aria-pressed={mode === 'codex'}
              onClick={() => changeMode('codex')}
            >
              {t('codexMode')}
            </button>
          </div>
          <Button
            variant="primary"
            icon={<DownloadSimple />}
            onClick={() => void exportZip()}
            disabled={exporting}
            data-testid="export-scope-zip"
          >
            {exporting ? t('loading') : t('exportZip')}
          </Button>
        </div>
      </div>

      <div className={`mode-notice mode-notice--${mode}`}>
        <FileMd aria-hidden="true" />
        <p>{mode === 'codex' ? t('codexHelp') : t('portableHelp')}</p>
      </div>

      <div className="scope-grid">
        <aside className="scope-tree-pane" aria-labelledby="scope-tree-heading">
          <div className="pane-heading">
            <div>
              <h2 id="scope-tree-heading">{t('directoryTree')}</h2>
              <p>{t('fileCount', { count: nodes.length })}</p>
            </div>
          </div>

          <div className="scope-tree" role="tree" data-testid="scope-tree">
            {sortedNodes.map((node, index) => {
              const current = node.id === selected?.id
              return (
                <button
                  className="scope-tree__row"
                  style={{ '--tree-depth': pathDepth(node.path) } as CSSProperties}
                  key={node.id}
                  type="button"
                  role="treeitem"
                  aria-level={pathDepth(node.path) + 1}
                  aria-selected={current}
                  aria-label={`${node.path}/${node.fileName ?? 'AGENTS.md'}`}
                  tabIndex={current ? 0 : -1}
                  onClick={() => selectScope(node.id, node.path)}
                  onKeyDown={(event) => navigateTree(event, index)}
                  data-testid={`scope-node-${node.path}`}
                >
                  {current ? (
                    <FolderOpen weight="fill" aria-hidden="true" />
                  ) : (
                    <Folder weight="fill" aria-hidden="true" />
                  )}
                  <span>
                    <strong>{node.path === '.' ? t('rootDirectory') : pathName(node.path)}</strong>
                    <small>{node.fileName ?? 'AGENTS.md'}</small>
                  </span>
                </button>
              )
            })}
          </div>

          <form
            className="add-scope-form"
            onSubmit={(event) => {
              event.preventDefault()
              addScope()
            }}
          >
            <label className="field">
              <span className="field__label">{t('addDirectory')}</span>
              <input
                value={newPath}
                onChange={(event) => {
                  setNewPath(event.target.value)
                  setNewPathError('')
                }}
                placeholder={t('pathPlaceholder')}
                aria-invalid={newPathError ? true : undefined}
                aria-describedby={newPathError ? 'new-path-help new-path-error' : 'new-path-help'}
                data-testid="new-scope-path"
              />
              <small id="new-path-help">{t('pathHelp')}</small>
            </label>
            <Button variant="secondary" icon={<Plus />} type="submit" data-testid="add-scope">
              {t('add')}
            </Button>
          </form>
          {newPathError ? (
            <div className="inline-message inline-message--error" id="new-path-error" role="alert">
              <Warning weight="fill" aria-hidden="true" /> {newPathError}
            </div>
          ) : null}
        </aside>

        <section className="scope-editor-pane" aria-labelledby="scope-editor-heading">
          <div className="pane-heading">
            <div>
              <h2 id="scope-editor-heading">{t('selectedGuidance')}</h2>
              <p>{selected?.path ?? '.'}</p>
            </div>
            <Button
              compact
              variant="danger"
              icon={<Trash />}
              onClick={removeSelected}
              disabled={!selected || selected.path === '.'}
              title={selected?.path === '.' ? t('rootCannotDelete') : t('deleteScope')}
              data-testid="delete-scope"
            >
              {t('deleteScope')}
            </Button>
          </div>

          <div className="scope-meta-fields">
            <label className="field">
              <span className="field__label">{t('renamePath')}</span>
              <span className="inline-field-action">
                <input
                  value={pathDraft}
                  onChange={(event) => {
                    setPathDraft(event.target.value)
                    setPathDraftError('')
                  }}
                  disabled={selected?.path === '.'}
                  aria-invalid={pathDraftError ? true : undefined}
                  aria-describedby={pathDraftError ? 'scope-path-error' : undefined}
                  data-testid="scope-path-editor"
                />
                <Button compact onClick={renameScope} disabled={selected?.path === '.'}>
                  {t('apply')}
                </Button>
              </span>
              {pathDraftError ? (
                <small className="field-error" id="scope-path-error" role="alert">
                  {pathDraftError}
                </small>
              ) : null}
            </label>
            <label className="field">
              <span className="field__label">{t('fileName')}</span>
              <select
                value={selected?.fileName ?? 'AGENTS.md'}
                disabled={mode !== 'codex'}
                onChange={(event) => changeFileName(event.target.value as ScopeFileName)}
                aria-invalid={fileNameError ? true : undefined}
                aria-describedby={fileNameError ? 'scope-file-name-error' : undefined}
                data-testid="scope-file-name"
              >
                <option value="AGENTS.md">{t('regularFile')}</option>
                <option value="AGENTS.override.md">{t('overrideFile')}</option>
              </select>
              {mode !== 'codex' ? <small>{t('overrideOnlyCodex')}</small> : null}
              {fileNameError ? (
                <small className="field-error" id="scope-file-name-error" role="alert">
                  {fileNameError}
                </small>
              ) : null}
            </label>
          </div>

          <label className="scope-content-field">
            <span>{t('guidanceEditor')}</span>
            <textarea
              value={selected?.content ?? ''}
              onChange={(event) => updateSelected({ content: event.target.value })}
              placeholder={t('guidancePlaceholder')}
              spellCheck={false}
              data-testid="scope-content-editor"
            />
          </label>
        </section>

        <aside className="inheritance-pane" aria-labelledby="inheritance-heading">
          <div className="pane-heading">
            <div>
              <h2 id="inheritance-heading">{t('inheritedGuidance')}</h2>
              <p>
                {mode === 'codex'
                  ? t('sizeHint', { size: sizeKiB })
                  : t('portableSizeHint', { size: sizeKiB })}
              </p>
            </div>
          </div>

          {mode === 'codex' && merged.exceedsCodexLimit ? (
            <div
              className="mode-notice mode-notice--codex"
              role="alert"
              data-testid="codex-size-warning"
            >
              <Warning weight="fill" aria-hidden="true" />
              <p>{t('codexSizeExceeded', { size: sizeKiB })}</p>
            </div>
          ) : null}

          {merged.sources.length ? (
            <>
              <div className="merge-order">
                <strong>{t('mergeOrder')}</strong>
                <ol>
                  {merged.sources.map((source, index) => (
                    <li key={source.nodeId}>
                      <span>{source.path === '.' ? t('rootDirectory') : source.path}</span>
                      <code>{source.fileName}</code>
                      {index < merged.sources.length - 1 ? <ArrowDown aria-hidden="true" /> : null}
                    </li>
                  ))}
                </ol>
                {mode === 'codex' ? <p>{t('closerWins')}</p> : null}
              </div>
              <div className="effective-preview">
                <MarkdownPreview markdown={merged.content} testId="effective-guidance" />
              </div>
            </>
          ) : (
            <div className="empty-state">
              <FileMd />
              <strong>{t('scopeEmptyTitle')}</strong>
              <p>{t('inheritedEmpty')}</p>
            </div>
          )}

          <section className="conflict-section" aria-labelledby="conflict-heading">
            <div className="conflict-section__heading">
              <h3 id="conflict-heading">{t('conflicts')}</h3>
              <span>{conflicts.length}</span>
            </div>
            {conflicts.length ? (
              <div className="conflict-list">
                {conflicts.map((conflict) => (
                  <details className="conflict-item" key={conflict.id} open>
                    <summary>
                      <Warning weight="fill" />
                      {conflict.parentPath} → {conflict.childPath}
                    </summary>
                    <div>
                      <code>{conflict.parentInstruction}</code>
                      <code>{conflict.childInstruction}</code>
                    </div>
                  </details>
                ))}
              </div>
            ) : (
              <p className="no-conflicts">
                <CheckCircle weight="fill" /> {t('noConflicts')}
              </p>
            )}
          </section>
        </aside>
      </div>
    </div>
  )
}
