import { useCallback, useEffect, useRef, useState } from 'react'
import { CheckCircle, HardDrives, Keyboard } from '@phosphor-icons/react'

import { Button } from '../components/Button'
import { Header, type ThemePreference, type WorkspaceId } from '../components/Header'
import { ComposerWorkspace } from '../features/composer/ComposerWorkspace'
import { LinterWorkspace } from '../features/linter/LinterWorkspace'
import { ScopeMapWorkspace } from '../features/scope-map/ScopeMapWorkspace'
import { I18nProvider, useI18n } from '../i18n'
import type { Language } from '../lib/agents/types'
import {
  LEGACY_STORAGE_KEYS,
  STORAGE_KEY,
  clearWorkbenchState,
  loadWorkbenchState,
  saveWorkbenchState
} from '../lib/storage'

const LOCALE_KEY = 'agents-md-workbench:ui-language'
const THEME_KEY = 'agents-md-workbench:theme'

function initialLocale(): Language {
  const saved = localStorage.getItem(LOCALE_KEY)
  if (saved === 'en' || saved === 'zh-CN') return saved
  if ([STORAGE_KEY, ...LEGACY_STORAGE_KEYS].some((key) => localStorage.getItem(key))) {
    return loadWorkbenchState().uiLanguage
  }
  return navigator.language.toLowerCase().startsWith('zh') ? 'zh-CN' : 'en'
}

function initialTheme(): ThemePreference {
  const saved = localStorage.getItem(THEME_KEY)
  if (saved === 'light' || saved === 'dark' || saved === 'system') return saved
  return loadWorkbenchState().theme
}

export function App() {
  const [locale, setLocale] = useState<Language>(initialLocale)

  const handleLocaleChange = useCallback((nextLocale: Language) => {
    setLocale(nextLocale)
    localStorage.setItem(LOCALE_KEY, nextLocale)
    saveWorkbenchState({ ...loadWorkbenchState(), uiLanguage: nextLocale })
  }, [])

  return (
    <I18nProvider locale={locale} onLocaleChange={handleLocaleChange}>
      <WorkbenchShell onResetLocale={() => handleLocaleChange(initialLocale())} />
    </I18nProvider>
  )
}

interface WorkbenchShellProps {
  onResetLocale: () => void
}

function WorkbenchShell({ onResetLocale }: WorkbenchShellProps) {
  const { locale, t } = useI18n()
  const [activeWorkspace, setActiveWorkspace] = useState<WorkspaceId>('composer')
  const [theme, setTheme] = useState<ThemePreference>(initialTheme)
  const [status, setStatus] = useState('')
  const [confirmClear, setConfirmClear] = useState(false)
  const clearDialogRef = useRef<HTMLDivElement>(null)
  const returnFocusRef = useRef<HTMLElement | null>(null)

  const announce = useCallback((message: string) => setStatus(message), [])
  const closeClearDialog = useCallback(() => setConfirmClear(false), [])
  const openClearDialog = useCallback(() => {
    returnFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    setConfirmClear(true)
  }, [])

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const applyTheme = () => {
      const resolved = theme === 'system' ? (media.matches ? 'dark' : 'light') : theme
      document.documentElement.dataset.theme = resolved
      document.documentElement.style.colorScheme = resolved
    }
    applyTheme()
    media.addEventListener('change', applyTheme)
    localStorage.setItem(THEME_KEY, theme)
    saveWorkbenchState({ ...loadWorkbenchState(), theme })
    return () => media.removeEventListener('change', applyTheme)
  }, [theme])

  useEffect(() => {
    if (!status) return
    const timeout = window.setTimeout(() => setStatus(''), 3200)
    return () => window.clearTimeout(timeout)
  }, [status])

  useEffect(() => {
    if (!confirmClear) return
    const dialog = clearDialogRef.current
    if (!dialog) return

    const getFocusable = () =>
      Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
        )
      )
    getFocusable()[0]?.focus()

    const handleDialogKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeClearDialog()
        return
      }
      if (event.key !== 'Tab') return

      const focusable = getFocusable()
      if (!focusable.length) {
        event.preventDefault()
        return
      }
      const first = focusable[0]
      const last = focusable.at(-1)
      const activeElement = document.activeElement
      if (event.shiftKey && (activeElement === first || !dialog.contains(activeElement))) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
    }

    document.addEventListener('keydown', handleDialogKeyDown)
    return () => {
      document.removeEventListener('keydown', handleDialogKeyDown)
      if (returnFocusRef.current?.isConnected) returnFocusRef.current.focus()
    }
  }, [closeClearDialog, confirmClear])

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return
      if (activeWorkspace === 'composer' && event.key.toLowerCase() === 's') {
        event.preventDefault()
        window.dispatchEvent(new CustomEvent('workbench:shortcut', { detail: 'save' }))
      } else if (
        activeWorkspace === 'composer' &&
        event.shiftKey &&
        event.key.toLowerCase() === 'c'
      ) {
        event.preventDefault()
        window.dispatchEvent(new CustomEvent('workbench:shortcut', { detail: 'copy' }))
      } else if (activeWorkspace === 'linter' && event.key === 'Enter') {
        event.preventDefault()
        window.dispatchEvent(new CustomEvent('workbench:shortcut', { detail: 'check' }))
      }
    }
    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [activeWorkspace])

  const clearLocalData = () => {
    clearWorkbenchState()
    for (let index = localStorage.length - 1; index >= 0; index -= 1) {
      const key = localStorage.key(index)
      if (key?.startsWith('agents-md-workbench') || key?.startsWith('agents-workbench')) {
        localStorage.removeItem(key)
      }
    }
    setTheme('system')
    onResetLocale()
    window.dispatchEvent(new CustomEvent('workbench:clear'))
    closeClearDialog()
    announce(t('cleared'))
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#workspace-main">
        {t('skipToContent')}
      </a>
      <Header
        activeWorkspace={activeWorkspace}
        onWorkspaceChange={setActiveWorkspace}
        theme={theme}
        onThemeChange={setTheme}
        onClearData={openClearDialog}
      />

      <div className="trust-strip">
        <span>
          <HardDrives aria-hidden="true" />
          <strong>{t('localOnly')}</strong>
          <span>{t('localOnlyDetail')}</span>
        </span>
        <span className="shortcut-summary">
          <Keyboard aria-hidden="true" />
          {t('shortcutHint')}
        </span>
      </div>

      <main id="workspace-main" className="workspace-main" tabIndex={-1}>
        <section hidden={activeWorkspace !== 'composer'} aria-label={t('navComposer')}>
          <ComposerWorkspace active={activeWorkspace === 'composer'} onStatus={announce} />
        </section>
        <section hidden={activeWorkspace !== 'linter'} aria-label={t('navLinter')}>
          <LinterWorkspace active={activeWorkspace === 'linter'} onStatus={announce} />
        </section>
        <section hidden={activeWorkspace !== 'scope'} aria-label={t('navScope')}>
          <ScopeMapWorkspace active={activeWorkspace === 'scope'} onStatus={announce} />
        </section>
      </main>

      <div className="sr-only" role="status" aria-live="polite">
        {status}
      </div>
      {status ? (
        <div className="toast" aria-hidden="true" data-testid="toast">
          <CheckCircle weight="fill" />
          {status}
        </div>
      ) : null}

      {confirmClear ? (
        <div className="dialog-backdrop" role="presentation" onMouseDown={closeClearDialog}>
          <div
            ref={clearDialogRef}
            className="confirm-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="clear-dialog-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <h2 id="clear-dialog-title">{t('clearData')}</h2>
            <p>{t('clearDataConfirm')}</p>
            <div className="confirm-dialog__actions">
              <Button onClick={closeClearDialog}>{t('cancel')}</Button>
              <Button variant="danger" onClick={clearLocalData} data-testid="confirm-clear-data">
                {t('clearData')}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
