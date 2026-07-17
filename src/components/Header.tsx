import { Broom, FileText, GithubLogo, ShieldCheck, TreeStructure } from '@phosphor-icons/react'

import { useI18n } from '../i18n'
import { Button } from './Button'

export type WorkspaceId = 'composer' | 'linter' | 'scope'
export type ThemePreference = 'system' | 'light' | 'dark'

interface HeaderProps {
  activeWorkspace: WorkspaceId
  onWorkspaceChange: (workspace: WorkspaceId) => void
  theme: ThemePreference
  onThemeChange: (theme: ThemePreference) => void
  onClearData: () => void
}

export function Header({
  activeWorkspace,
  onWorkspaceChange,
  theme,
  onThemeChange,
  onClearData
}: HeaderProps) {
  const { locale, setLocale, t } = useI18n()
  const workspaces = [
    { id: 'composer' as const, label: t('navComposer'), icon: <FileText /> },
    { id: 'linter' as const, label: t('navLinter'), icon: <ShieldCheck /> },
    { id: 'scope' as const, label: t('navScope'), icon: <TreeStructure /> }
  ]

  return (
    <header className="app-header" data-testid="app-header">
      <div className="app-header__main">
        <button
          className="brand"
          onClick={() => onWorkspaceChange('composer')}
          type="button"
          aria-label={t('productName')}
        >
          <img className="brand__mark" src="./favicon.svg" alt="" width="34" height="34" />
          <span className="brand__copy">
            <strong>{t('productName')}</strong>
            <span>{t('productTagline')}</span>
          </span>
        </button>

        <nav className="workspace-tabs" aria-label={t('productName')}>
          {workspaces.map((workspace) => (
            <button
              key={workspace.id}
              type="button"
              className="workspace-tab"
              aria-current={activeWorkspace === workspace.id ? 'page' : undefined}
              onClick={() => onWorkspaceChange(workspace.id)}
              data-testid={`nav-${workspace.id}`}
            >
              {workspace.icon}
              <span>{workspace.label}</span>
            </button>
          ))}
        </nav>
      </div>

      <div className="app-header__tools">
        <label className="compact-control">
          <span className="sr-only">{t('uiLanguage')}</span>
          <select
            aria-label={t('uiLanguage')}
            value={locale}
            onChange={(event) => setLocale(event.target.value as 'en' | 'zh-CN')}
            data-testid="language-select"
          >
            <option value="en">English</option>
            <option value="zh-CN">简体中文</option>
          </select>
        </label>

        <label className="compact-control">
          <span className="sr-only">{t('theme')}</span>
          <select
            aria-label={t('theme')}
            value={theme}
            onChange={(event) => onThemeChange(event.target.value as ThemePreference)}
            data-testid="theme-select"
          >
            <option value="system">{t('themeSystem')}</option>
            <option value="light">{t('themeLight')}</option>
            <option value="dark">{t('themeDark')}</option>
          </select>
        </label>

        <Button
          compact
          variant="quiet"
          icon={<Broom />}
          onClick={onClearData}
          data-testid="clear-local-data"
        >
          {t('clearData')}
        </Button>

        <a
          className="icon-link"
          href="https://github.com/KanadeK/agents-md-workbench"
          target="_blank"
          rel="noreferrer"
          aria-label={t('github')}
          title={t('github')}
        >
          <GithubLogo weight="fill" />
        </a>
      </div>
    </header>
  )
}
