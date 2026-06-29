import { invoke } from '@tauri-apps/api/core'
import { open } from '@tauri-apps/plugin-dialog'
import type { Provider, Project, HealthResult } from './types'

export const api = {
  getProviders: () => invoke<Provider[]>('get_providers'),
  getBuiltinPresets: () => invoke<Provider[]>('get_builtin_presets'),
  saveProvider: (provider: Provider) => invoke<void>('save_provider', { provider }),
  deleteProvider: (id: string) => invoke<void>('delete_provider', { id }),
  checkProviderHealth: (providerId: string) => invoke<HealthResult>('check_provider_health', { providerId }),

  getProjects: () => invoke<Project[]>('get_projects'),
  saveProject: (project: Project) => invoke<void>('save_project', { project }),
  deleteProject: (id: string) => invoke<void>('delete_project', { id }),

  applyProviderToProject: (projectId: string) => invoke<void>('apply_provider_to_project', { projectId }),
  clearProjectConfig: (projectId: string) => invoke<void>('clear_project_config', { projectId }),
  getProjectConfigStatus: (projectId: string) => invoke<boolean>('get_project_config_status', { projectId }),

  launchClaude: (projectId: string) => invoke<void>('launch_claude', { projectId }),
  openInExplorer: (path: string) => invoke<void>('open_in_explorer', { path }),

  pickFolder: async () => {
    const result = await open({ directory: true, multiple: false })
    return result as string | null
  },
}
