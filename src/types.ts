export interface Provider {
  id: string
  name: string
  base_url: string
  api_key?: string
  auth_token?: string
  model: string
  is_preset?: boolean
}

export interface Project {
  id: string
  name: string
  path: string
  provider_id?: string
}

export interface HealthResult {
  reachable: boolean
  message: string
}

export interface LaunchRecord {
  projectId: string
  projectName: string
  providerName: string
  launchedAt: number
}
