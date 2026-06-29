import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { translations, Lang, TranslationKey } from './i18n'

export type Theme = 'dark' | 'light' | 'system'

interface Settings {
  theme: Theme
  lang: Lang
}

interface SettingsCtx extends Settings {
  setTheme: (t: Theme) => void
  setLang: (l: Lang) => void
  t: (key: TranslationKey) => string
}

const Ctx = createContext<SettingsCtx>(null!)

const STORAGE_KEY = 'multi-cc-settings'

function load(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {}
  return { theme: 'dark', lang: 'zh' }
}

function resolveTheme(theme: Theme): 'dark' | 'light' {
  if (theme === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  return theme
}

function applyTheme(theme: Theme) {
  document.documentElement.setAttribute('data-theme', resolveTheme(theme))
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(load)

  useEffect(() => {
    applyTheme(settings.theme)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  }, [settings])

  useEffect(() => {
    if (settings.theme !== 'system') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = () => applyTheme('system')
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [settings.theme])

  const ctx: SettingsCtx = {
    ...settings,
    setTheme: (theme) => setSettings(s => ({ ...s, theme })),
    setLang: (lang) => setSettings(s => ({ ...s, lang })),
    t: (key) => translations[settings.lang][key] ?? translations['en'][key] ?? key,
  }

  return <Ctx.Provider value={ctx}>{children}</Ctx.Provider>
}

export function useSettings() {
  return useContext(Ctx)
}
