import { useState } from 'react'
import { Plus, Pencil, Trash2, Activity } from 'lucide-react'
import { confirm } from '@tauri-apps/plugin-dialog'
import type { Provider, HealthResult } from '../types'
import { api } from '../api'
import { useSettings } from '../settings'
import { ProviderModal } from './ProviderModal'

interface Props {
  providers: Provider[]
  onRefresh: () => void
}

export function ProviderPanel({ providers, onRefresh }: Props) {
  const { t } = useSettings()
  const [modal, setModal] = useState<{ open: boolean; editing: Provider | null }>({ open: false, editing: null })
  const [health, setHealth] = useState<Record<string, HealthResult>>({})
  const [checking, setChecking] = useState<string | null>(null)

  async function saveProvider(p: Provider) {
    await api.saveProvider(p)
    setModal({ open: false, editing: null })
    onRefresh()
  }

  async function deleteProvider(id: string) {
    if (!await confirm(t('deleteProviderConfirm'), { title: 'multi-cc', kind: 'warning' })) return
    await api.deleteProvider(id)
    onRefresh()
  }

  async function checkHealth(p: Provider) {
    setChecking(p.id)
    try {
      const result = await api.checkProviderHealth(p.id)
      setHealth(h => ({ ...h, [p.id]: result }))
    } catch {
      setHealth(h => ({ ...h, [p.id]: { reachable: false, message: 'Error' } }))
    } finally {
      setChecking(null)
    }
  }

  return (
    <div className="panel" style={{ width: 240, minWidth: 240 }}>
      <div className="panel-header">
        <span className="panel-title">{t('panelProviders')}</span>
        <button className="btn btn-primary" style={{ padding: '3px 8px', fontSize: 11 }}
          onClick={() => setModal({ open: true, editing: null })}>
          <Plus size={11} /> {t('add')}
        </button>
      </div>

      <div className="panel-body">
        {providers.length === 0 && (
          <div style={{ color: 'var(--text-muted)', fontSize: 12, padding: '24px 8px', textAlign: 'center', lineHeight: 1.6 }}>
            {t('noProviders')}<br />
            <span style={{ fontSize: 11 }}>{t('noProvidersHint')}</span>
          </div>
        )}

        {providers.map(p => {
          const h = health[p.id]
          const isChecking = checking === p.id
          const hasToken = !!(p.auth_token && p.auth_token.length > 0)
          const dotClass = h ? (h.reachable ? 'dot-green' : 'dot-red') : 'dot-gray'

          return (
            <div key={p.id} className="card">
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 7, marginBottom: 5 }}>
                <span className={`dot ${dotClass}`} style={{ marginTop: 3, flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontWeight: 600, fontSize: 12,
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginBottom: 1,
                  }}>
                    {p.name}
                  </div>
                  <div style={{
                    color: 'var(--text-muted)', fontSize: 10,
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  }}>
                    {p.base_url.replace(/^https?:\/\//, '')}
                  </div>
                </div>
                <span className={`tag ${hasToken ? 'tag-purple' : 'tag-blue'}`} style={{ flexShrink: 0, marginTop: 1 }}>
                  {hasToken ? t('authToken') : t('apiKey')}
                </span>
              </div>

              <div style={{
                color: 'var(--text-secondary)', fontSize: 11,
                paddingLeft: 13, marginBottom: 6,
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}>
                {p.model || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>{t('noModelSet')}</span>}
              </div>

              {h && (
                <div style={{ paddingLeft: 13, marginBottom: 7 }}>
                  <span className={`badge ${h.reachable ? 'badge-green' : 'badge-red'}`}>
                    <span className={`dot ${h.reachable ? 'dot-green' : 'dot-red'}`} />
                    {h.message}
                  </span>
                </div>
              )}

              <div style={{ display: 'flex', gap: 4, paddingLeft: 13 }}>
                <button
                  className="btn"
                  style={{ flex: 1, justifyContent: 'center', fontSize: 11, padding: '3px 6px' }}
                  onClick={() => checkHealth(p)}
                  disabled={isChecking}
                >
                  <Activity size={11} />
                  {isChecking ? t('checking') : t('ping')}
                </button>
                <button className="icon-btn" onClick={() => setModal({ open: true, editing: p })} title={t('saveChanges')}>
                  <Pencil size={11} />
                </button>
                <button className="icon-btn icon-btn-danger" onClick={() => deleteProvider(p.id)}>
                  <Trash2 size={11} />
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {modal.open && (
        <ProviderModal
          initial={modal.editing}
          onSave={saveProvider}
          onClose={() => setModal({ open: false, editing: null })}
        />
      )}
    </div>
  )
}
