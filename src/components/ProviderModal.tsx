import { useState, useEffect } from 'react'
import { X } from 'lucide-react'
import type { Provider } from '../types'
import { api } from '../api'
import { useSettings } from '../settings'

interface Props {
  initial?: Provider | null
  onSave: (p: Provider) => void
  onClose: () => void
}

export function ProviderModal({ initial, onSave, onClose }: Props) {
  const { t } = useSettings()
  const [presets, setPresets] = useState<Provider[]>([])
  const [form, setForm] = useState<Provider>(initial ?? {
    id: '', name: '', base_url: '',
    api_key: '', auth_token: '', model: '', is_preset: false,
  })
  const [useAuthToken, setUseAuthToken] = useState(!!(initial?.auth_token))

  useEffect(() => {
    api.getBuiltinPresets().then(setPresets).catch(() => {})
  }, [])

  function applyPreset(preset: Provider) {
    setForm(f => ({ ...f, name: preset.name, base_url: preset.base_url, model: preset.model }))
  }

  function set(key: keyof Provider, val: string) {
    setForm(f => ({ ...f, [key]: val }))
  }

  function handleSave() {
    if (!form.name.trim() || !form.base_url.trim()) return
    onSave({
      ...form,
      id: form.id || crypto.randomUUID(),
      is_preset: false,
      api_key: useAuthToken ? undefined : (form.api_key || undefined),
      auth_token: useAuthToken ? (form.auth_token || undefined) : undefined,
    })
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <div className="modal-title">
            {initial?.id ? t('editProviderTitle') : t('addProviderTitle')}
          </div>
          <button className="modal-close" onClick={onClose}><X size={13} /></button>
        </div>

        {!initial?.id && presets.length > 0 && (
          <div className="form-group">
            <label>{t('quickPreset')}</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
              {presets.map(p => (
                <button key={p.id} className="preset-chip" onClick={() => applyPreset(p)}>
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <hr className="divider" />

        <div className="form-group">
          <label>{t('providerName')}</label>
          <input value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. 百炼 plan-1" />
        </div>
        <div className="form-group">
          <label>{t('baseUrl')}</label>
          <input value={form.base_url} onChange={e => set('base_url', e.target.value)} placeholder="https://api.example.com/v1" />
        </div>
        <div className="form-group">
          <label>{t('model')}</label>
          <input value={form.model} onChange={e => set('model', e.target.value)} placeholder="claude-opus-4-8" />
        </div>

        <div className="form-group">
          <label>{t('credentialType')}</label>
          <div className="seg-control" style={{ marginBottom: 8 }}>
            <button className={`seg-btn${!useAuthToken ? ' seg-active' : ''}`} onClick={() => setUseAuthToken(false)}>
              {t('apiKey')}
            </button>
            <button className={`seg-btn${useAuthToken ? ' seg-active' : ''}`} onClick={() => setUseAuthToken(true)}>
              {t('authToken')}
            </button>
          </div>
          {!useAuthToken ? (
            <>
              <label>ANTHROPIC_API_KEY</label>
              <input
                type="password"
                value={form.api_key ?? ''}
                onChange={e => set('api_key', e.target.value)}
                placeholder="sk-ant-..."
              />
            </>
          ) : (
            <>
              <label>ANTHROPIC_AUTH_TOKEN</label>
              <input
                type="password"
                value={form.auth_token ?? ''}
                onChange={e => set('auth_token', e.target.value)}
                placeholder="oauth token..."
              />
            </>
          )}
        </div>

        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 20 }}>
          <button className="btn" onClick={onClose}>{t('cancel')}</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={!form.name || !form.base_url}>
            {initial?.id ? t('saveChanges') : t('addProviderBtn')}
          </button>
        </div>
      </div>
    </div>
  )
}
