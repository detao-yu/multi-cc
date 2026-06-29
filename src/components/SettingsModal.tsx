import { X, Moon, Sun, Monitor, Languages } from 'lucide-react'
import { useSettings, Theme } from '../settings'
import { Lang } from '../i18n'

interface Props {
  onClose: () => void
}

export function SettingsModal({ onClose }: Props) {
  const { t, theme, lang, setTheme, setLang } = useSettings()

  const themes: { id: Theme; icon: typeof Moon; label: string }[] = [
    { id: 'dark',   icon: Moon,    label: t('themeDark')   },
    { id: 'light',  icon: Sun,     label: t('themeLight')  },
    { id: 'system', icon: Monitor, label: t('themeSystem') },
  ]

  const langs: { id: Lang; label: string; sub: string }[] = [
    { id: 'en', label: 'English', sub: 'en' },
    { id: 'zh', label: '简体中文',  sub: 'zh' },
  ]

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ width: 360 }}>
        <div className="modal-header">
          <div className="modal-title">{t('settingsTitle')}</div>
          <button className="modal-close" onClick={onClose}><X size={13} /></button>
        </div>

        {/* Language */}
        <div className="form-group">
          <label style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 8 }}>
            <Languages size={12} style={{ color: 'var(--text-muted)' }} />
            {t('language')}
          </label>
          <div style={{ display: 'flex', gap: 6 }}>
            {langs.map(l => (
              <button
                key={l.id}
                onClick={() => setLang(l.id)}
                style={{
                  flex: 1, padding: '8px 10px', borderRadius: 7, cursor: 'pointer',
                  border: `1px solid ${lang === l.id ? 'var(--accent)' : 'var(--border)'}`,
                  background: lang === l.id ? 'rgba(59,130,246,0.12)' : 'var(--bg-card)',
                  color: lang === l.id ? 'var(--accent)' : 'var(--text-secondary)',
                  fontSize: 12, fontWeight: lang === l.id ? 600 : 400,
                  transition: 'all 0.15s', textAlign: 'center',
                }}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        {/* Theme */}
        <div className="form-group" style={{ marginBottom: 20 }}>
          <label style={{ marginBottom: 8 }}>{t('theme')}</label>
          <div style={{ display: 'flex', gap: 6 }}>
            {themes.map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                onClick={() => setTheme(id)}
                style={{
                  flex: 1, padding: '10px 8px', borderRadius: 7, cursor: 'pointer',
                  border: `1px solid ${theme === id ? 'var(--accent)' : 'var(--border)'}`,
                  background: theme === id ? 'rgba(59,130,246,0.12)' : 'var(--bg-card)',
                  color: theme === id ? 'var(--accent)' : 'var(--text-secondary)',
                  fontSize: 11, fontWeight: theme === id ? 600 : 400,
                  transition: 'all 0.15s', textAlign: 'center',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5,
                }}
              >
                <Icon size={16} />
                {label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button className="btn btn-primary" onClick={onClose}>{t('done')}</button>
        </div>
      </div>
    </div>
  )
}
