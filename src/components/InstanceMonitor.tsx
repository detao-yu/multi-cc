import { Terminal, Play, Clock } from 'lucide-react'
import { confirm } from '@tauri-apps/plugin-dialog'
import type { LaunchRecord } from '../types'
import { useSettings } from '../settings'

interface Props {
  records: LaunchRecord[]
  onLaunchAll: () => void
  hasLaunchable: boolean
}

export function InstanceMonitor({ records, onLaunchAll, hasLaunchable }: Props) {
  const { t } = useSettings()

  return (
    <div className="panel" style={{ width: 220, minWidth: 220, borderRight: 'none' }}>
      <div className="panel-header">
        <span className="panel-title">{t('panelLaunched')}</span>
        {records.length > 0 && (
          <span className="badge badge-blue" style={{ fontSize: 10 }}>{records.length}</span>
        )}
      </div>

      <div className="panel-body">
        {records.length === 0 && (
          <div style={{
            color: 'var(--text-muted)', fontSize: 11,
            padding: '24px 8px', textAlign: 'center', lineHeight: 1.7,
          }}>
            <Terminal size={20} style={{ opacity: 0.25, marginBottom: 8, display: 'block', margin: '0 auto 8px' }} />
            {t('noInstances')}<br />
            <span style={{ fontSize: 10 }}>{t('noInstancesHint')}</span>
          </div>
        )}

        {[...records].reverse().map(r => (
          <div key={`${r.projectId}-${r.launchedAt}`} className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 5 }}>
              <span className="dot dot-green" />
              <span style={{
                fontWeight: 600, fontSize: 12,
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1,
              }}>
                {r.projectName}
              </span>
            </div>
            <div style={{ color: 'var(--text-secondary)', fontSize: 11, marginBottom: 4,
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {r.providerName}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--text-muted)', fontSize: 10 }}>
              <Clock size={9} />
              {new Date(r.launchedAt).toLocaleTimeString()}
            </div>
          </div>
        ))}
      </div>

      {hasLaunchable && (
        <div style={{ padding: '8px', borderTop: '1px solid var(--border)', flexShrink: 0 }}>
          <button
            className="btn btn-success"
            style={{ width: '100%', justifyContent: 'center', fontSize: 12, padding: '6px 10px' }}
            onClick={async () => {
              if (await confirm(t('launchAllConfirm'), { title: 'multi-cc', kind: 'info' })) onLaunchAll()
            }}
          >
            <Play size={12} /> {t('launchAll')}
          </button>
        </div>
      )}
    </div>
  )
}
