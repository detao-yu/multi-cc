import { useState } from 'react'
import { X, FolderOpen } from 'lucide-react'
import type { Project, Provider } from '../types'
import { api } from '../api'
import { useSettings } from '../settings'

interface Props {
  initial?: Project | null
  providers: Provider[]
  onSave: (p: Project) => void
  onClose: () => void
}

export function ProjectModal({ initial, providers, onSave, onClose }: Props) {
  const { t } = useSettings()
  const [form, setForm] = useState<Project>(initial ?? {
    id: '', name: '', path: '', provider_id: undefined,
  })

  async function pickFolder() {
    const path = await api.pickFolder()
    if (path) {
      const name = path.split(/[\\/]/).filter(Boolean).at(-1) ?? path
      setForm(f => ({ ...f, path, name: f.name || name }))
    }
  }

  function handleSave() {
    if (!form.name.trim() || !form.path.trim()) return
    onSave({ ...form, id: form.id || crypto.randomUUID() })
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <div className="modal-title">
            {initial?.id ? t('editProjectTitle') : t('addProjectTitle')}
          </div>
          <button className="modal-close" onClick={onClose}><X size={13} /></button>
        </div>

        <div className="form-group">
          <label>{t('projectDir')}</label>
          <div style={{ display: 'flex', gap: 6 }}>
            <input
              value={form.path}
              onChange={e => setForm(f => ({ ...f, path: e.target.value }))}
              placeholder="D:\workspace\my-project"
              style={{ flex: 1, fontFamily: 'monospace', fontSize: 11 }}
            />
            <button className="btn" style={{ padding: '4px 8px', flexShrink: 0 }} onClick={pickFolder} title="Browse folder">
              <FolderOpen size={13} />
            </button>
          </div>
        </div>

        <div className="form-group">
          <label>{t('displayName')}</label>
          <input
            value={form.name}
            onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
            placeholder="my-project"
          />
        </div>

        <div className="form-group">
          <label>
            {t('providerLabel')}{' '}
            <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>{t('optional')}</span>
          </label>
          <select
            value={form.provider_id ?? ''}
            onChange={e => setForm(f => ({ ...f, provider_id: e.target.value || undefined }))}
          >
            <option value="">{t('notAssigned')}</option>
            {providers.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 20 }}>
          <button className="btn" onClick={onClose}>{t('cancel')}</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={!form.name || !form.path}>
            {initial?.id ? t('saveChanges') : t('addProjectBtn')}
          </button>
        </div>
      </div>
    </div>
  )
}
