import { useState, useEffect } from 'react'
import { Plus, Pencil, Trash2, Play, RefreshCw, X, ChevronDown, ChevronRight, FolderOpen } from 'lucide-react'
import { confirm } from '@tauri-apps/plugin-dialog'
import type { Project, Provider } from '../types'
import { api } from '../api'
import { useSettings } from '../settings'
import { ProjectModal } from './ProjectModal'

interface Props {
  projects: Project[]
  providers: Provider[]
  onRefresh: () => void
  onLaunched: (projectId: string, providerName: string) => void
}

export function ProjectPanel({ projects, providers, onRefresh, onLaunched }: Props) {
  const { t } = useSettings()
  const [modal, setModal] = useState<{ open: boolean; editing: Project | null }>({ open: false, editing: null })
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState<Record<string, string>>({})
  const [configStatus, setConfigStatus] = useState<Record<string, boolean>>({})

  // Sync config status from disk whenever project list changes
  useEffect(() => {
    if (projects.length === 0) return
    Promise.all(
      projects.map(p => api.getProjectConfigStatus(p.id).then(exists => [p.id, exists] as const))
    ).then(entries => {
      setConfigStatus(Object.fromEntries(entries))
    }).catch(() => {})
  }, [projects])

  function toggleExpand(id: string) {
    setExpanded(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n })
  }

  async function saveProject(p: Project) {
    await api.saveProject(p)
    setModal({ open: false, editing: null })
    onRefresh()
  }

  async function deleteProject(id: string) {
    if (!await confirm(t('deleteProjectConfirm'), { title: 'multi-cc', kind: 'warning' })) return
    await api.deleteProject(id)
    onRefresh()
  }

  async function applyConfig(projectId: string) {
    setBusy(b => ({ ...b, [projectId]: 'apply' }))
    try {
      await api.applyProviderToProject(projectId)
      setConfigStatus(s => ({ ...s, [projectId]: true }))
    } catch (e: unknown) { alert(String(e)) }
    finally { setBusy(b => { const n = { ...b }; delete n[projectId]; return n }) }
  }

  async function clearConfig(projectId: string) {
    if (configStatus[projectId] && !await confirm(t('clearConfigConfirm'), { title: 'multi-cc', kind: 'warning' })) return
    setBusy(b => ({ ...b, [projectId]: 'clear' }))
    try {
      await api.clearProjectConfig(projectId)
      setConfigStatus(s => ({ ...s, [projectId]: false }))
    } catch (e: unknown) { alert(String(e)) }
    finally { setBusy(b => { const n = { ...b }; delete n[projectId]; return n }) }
  }

  async function launch(project: Project) {
    setBusy(b => ({ ...b, [project.id]: 'launch' }))
    try {
      if (project.provider_id) {
        await api.applyProviderToProject(project.id)
        setConfigStatus(s => ({ ...s, [project.id]: true }))
      }
      await api.launchClaude(project.id)
      const provider = providers.find(p => p.id === project.provider_id)
      onLaunched(project.id, provider?.name ?? 'unknown')
    } catch (e: unknown) { alert(String(e)) }
    finally { setBusy(b => { const n = { ...b }; delete n[project.id]; return n }) }
  }

  async function changeProvider(project: Project, providerId: string) {
    const updated = { ...project, provider_id: providerId || undefined }
    await api.saveProject(updated)
    if (providerId) {
      try {
        await api.applyProviderToProject(project.id)
        setConfigStatus(s => ({ ...s, [project.id]: true }))
      } catch {}
    } else {
      try {
        await api.clearProjectConfig(project.id)
        setConfigStatus(s => ({ ...s, [project.id]: false }))
      } catch {}
    }
    onRefresh()
  }

  return (
    <div className="panel" style={{ flex: 1 }}>
      <div className="panel-header">
        <span className="panel-title">{t('panelProjects')}</span>
        <button className="btn btn-primary" style={{ padding: '3px 8px', fontSize: 11 }}
          onClick={() => setModal({ open: true, editing: null })}>
          <Plus size={11} /> {t('add')}
        </button>
      </div>

      <div className="panel-body">
        {projects.length === 0 && (
          <div style={{ color: 'var(--text-muted)', fontSize: 12, padding: '24px 8px', textAlign: 'center', lineHeight: 1.6 }}>
            {t('noProjects')}<br />
            <span style={{ fontSize: 11 }}>{t('noProjectsHint')}</span>
          </div>
        )}

        {projects.map(proj => {
          const provider = providers.find(p => p.id === proj.provider_id)
          const isExpanded = expanded.has(proj.id)
          const isBusy = !!busy[proj.id]
          const hasConfig = configStatus[proj.id]

          return (
            <div key={proj.id} className={`card${isExpanded ? ' card-selected' : ''}`}>
              <div
                style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}
                onClick={() => toggleExpand(proj.id)}
              >
                <span style={{ color: 'var(--text-muted)', flexShrink: 0 }}>
                  {isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {proj.name}
                  </div>
                  <div style={{
                    color: 'var(--text-muted)', fontSize: 10, marginTop: 1,
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    fontFamily: 'monospace',
                  }}>
                    {proj.path}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                  {hasConfig && <span className="tag tag-green">config ✓</span>}
                  {provider
                    ? <span className="badge badge-blue">{provider.name}</span>
                    : <span className="badge badge-gray">{t('noProvider')}</span>
                  }
                </div>
              </div>

              {isExpanded && (
                <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                  <div className="form-group" style={{ marginBottom: 10 }}>
                    <label>{t('providerLabel')}</label>
                    <select
                      value={proj.provider_id ?? ''}
                      onChange={e => changeProvider(proj, e.target.value)}
                    >
                      <option value="">{t('notAssigned')}</option>
                      {providers.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>

                  <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', alignItems: 'center' }}>
                    <button
                      className="btn btn-primary"
                      style={{ fontSize: 11, padding: '4px 10px' }}
                      disabled={!proj.provider_id || isBusy}
                      onClick={() => launch(proj)}
                    >
                      <Play size={11} />
                      {busy[proj.id] === 'launch' ? t('launching') : t('launch')}
                    </button>
                    <button
                      className="btn"
                      style={{ fontSize: 11, padding: '4px 8px' }}
                      disabled={!proj.provider_id || isBusy}
                      onClick={() => applyConfig(proj.id)}
                      title="Write .claude/settings.local.json"
                    >
                      <RefreshCw size={11} />
                      {busy[proj.id] === 'apply' ? t('applying') : t('applyConfig')}
                    </button>
                    <button
                      className="btn"
                      style={{ fontSize: 11, padding: '4px 8px' }}
                      disabled={isBusy}
                      onClick={() => clearConfig(proj.id)}
                      title="Remove .claude/settings.local.json"
                    >
                      <X size={11} />
                      {busy[proj.id] === 'clear' ? t('clearing') : t('clear')}
                    </button>
                    <div style={{ flex: 1 }} />
                    <button className="icon-btn" onClick={() => api.openInExplorer(proj.path)} title={t('openFolder')}>
                      <FolderOpen size={11} />
                    </button>
                    <button className="icon-btn" onClick={() => setModal({ open: true, editing: proj })}>
                      <Pencil size={11} />
                    </button>
                    <button className="icon-btn icon-btn-danger" onClick={() => deleteProject(proj.id)}>
                      <Trash2 size={11} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {modal.open && (
        <ProjectModal
          initial={modal.editing}
          providers={providers}
          onSave={saveProject}
          onClose={() => setModal({ open: false, editing: null })}
        />
      )}
    </div>
  )
}
