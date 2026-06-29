import { useState, useEffect, useCallback } from 'react'
import { Layers, Settings } from 'lucide-react'
import type { Provider, Project, LaunchRecord } from './types'
import { api } from './api'
import { useSettings } from './settings'
import { ProviderPanel } from './components/ProviderPanel'
import { ProjectPanel } from './components/ProjectPanel'
import { InstanceMonitor } from './components/InstanceMonitor'
import { SettingsModal } from './components/SettingsModal'

export default function App() {
  const { t } = useSettings()
  const [providers, setProviders] = useState<Provider[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [launches, setLaunches] = useState<LaunchRecord[]>([])
  const [showSettings, setShowSettings] = useState(false)

  const loadProviders = useCallback(async () => {
    try { setProviders(await api.getProviders()) } catch {}
  }, [])

  const loadProjects = useCallback(async () => {
    try { setProjects(await api.getProjects()) } catch {}
  }, [])

  useEffect(() => {
    loadProviders()
    loadProjects()
  }, [loadProviders, loadProjects])

  function handleLaunched(projectId: string, providerName: string) {
    const proj = projects.find(p => p.id === projectId)
    if (!proj) return
    setLaunches(prev => [...prev, {
      projectId,
      projectName: proj.name,
      providerName,
      launchedAt: Date.now(),
    }])
  }

  async function launchAll() {
    const launchable = projects.filter(p => p.provider_id)
    for (const proj of launchable) {
      try {
        const provider = providers.find(p => p.id === proj.provider_id)
        await api.applyProviderToProject(proj.id)
        await api.launchClaude(proj.id)
        handleLaunched(proj.id, provider?.name ?? 'unknown')
        await new Promise(r => setTimeout(r, 400))
      } catch {}
    }
  }

  const hasLaunchable = projects.some(p => p.provider_id)

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      {/* Header */}
      <div style={{
        position: 'fixed', top: 0, left: 0, right: 0, height: 38,
        background: 'var(--header-bg)',
        borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'center',
        padding: '0 14px', gap: 10, zIndex: 100,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Layers size={14} color="var(--accent)" />
          <span style={{ fontWeight: 700, fontSize: 13, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
            multi-cc
          </span>
        </div>

        <span style={{ color: 'var(--border)', fontSize: 16, lineHeight: 1 }}>|</span>

        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flex: 1 }}>
          <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>
            <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>{providers.length}</span>
            {' '}{t('headerProviders')}
          </span>
          <span style={{ color: 'var(--border)', fontSize: 10 }}>·</span>
          <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>
            <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>{projects.length}</span>
            {' '}{t('headerProjects')}
          </span>
          {launches.length > 0 && (
            <>
              <span style={{ color: 'var(--border)', fontSize: 10 }}>·</span>
              <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>
                <span style={{ color: 'var(--success)', fontWeight: 500 }}>{launches.length}</span>
                {' '}{t('headerLaunched')}
              </span>
            </>
          )}
        </div>

        {/* Settings button */}
        <button
          className="icon-btn"
          style={{ width: 28, height: 28 }}
          onClick={() => setShowSettings(true)}
          title={t('settingsTitle')}
        >
          <Settings size={13} />
        </button>
      </div>

      {/* Body */}
      <div style={{ display: 'flex', flex: 1, marginTop: 38 }}>
        <ProviderPanel providers={providers} onRefresh={loadProviders} />
        <ProjectPanel
          projects={projects}
          providers={providers}
          onRefresh={loadProjects}
          onLaunched={handleLaunched}
        />
        <InstanceMonitor
          records={launches}
          onLaunchAll={launchAll}
          hasLaunchable={hasLaunchable}
        />
      </div>

      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
    </div>
  )
}
