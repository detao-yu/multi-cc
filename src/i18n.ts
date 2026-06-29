export type Lang = 'en' | 'zh'

const en = {
  // Header
  headerProviders: 'providers',
  headerProjects: 'projects',
  headerLaunched: 'launched',

  // Panel titles
  panelProviders: 'Providers',
  panelProjects: 'Projects',
  panelLaunched: 'Launched',

  // Common
  add: 'Add',
  cancel: 'Cancel',
  saveChanges: 'Save Changes',
  done: 'Done',

  // Provider panel
  noProviders: 'No providers yet.',
  noProvidersHint: 'Click Add to get started.',
  deleteProviderConfirm: 'Remove this provider?',
  ping: 'Ping',
  checking: 'Checking…',
  noModelSet: 'no model set',

  // Provider modal
  addProviderTitle: 'Add Provider',
  editProviderTitle: 'Edit Provider',
  quickPreset: 'Quick Preset',
  providerName: 'Name *',
  baseUrl: 'Base URL *',
  model: 'Model',
  credentialType: 'Credential Type',
  apiKey: 'API Key',
  authToken: 'Auth Token',
  addProviderBtn: 'Add Provider',

  // Project panel
  noProjects: 'No projects yet.',
  noProjectsHint: 'Click Add to add a project directory.',
  noProvider: 'no provider',
  launch: 'Launch',
  launching: 'Launching…',
  applyConfig: 'Apply Config',
  applying: 'Applying…',
  clear: 'Clear',
  clearing: 'Clearing…',
  providerLabel: 'Provider',
  notAssigned: '— not assigned —',
  deleteProjectConfirm: 'Remove this project?',
  clearConfigConfirm: 'Remove settings.local.json from this project?',
  openFolder: 'Open in Explorer',

  // Project modal
  addProjectTitle: 'Add Project',
  editProjectTitle: 'Edit Project',
  projectDir: 'Project Directory *',
  displayName: 'Display Name *',
  addProjectBtn: 'Add Project',
  optional: '(optional)',

  // Instance monitor
  noInstances: 'No instances yet.',
  noInstancesHint: 'Launch a project to begin.',
  launchAll: 'Launch All',
  launchAllConfirm: 'Launch all projects with assigned providers?',

  // Settings
  settingsTitle: 'Settings',
  language: 'Language',
  theme: 'Theme',
  themeDark: 'Dark',
  themeLight: 'Light',
  themeSystem: 'System',
}

const zh: typeof en = {
  headerProviders: '个 Provider',
  headerProjects: '个项目',
  headerLaunched: '个已启动',

  panelProviders: 'Providers',
  panelProjects: '项目',
  panelLaunched: '已启动',

  add: '添加',
  cancel: '取消',
  saveChanges: '保存更改',
  done: '完成',

  noProviders: '暂无 Provider。',
  noProvidersHint: '点击添加开始使用。',
  deleteProviderConfirm: '确认删除此 Provider？',
  ping: '检测',
  checking: '检测中…',
  noModelSet: '未设置模型',

  addProviderTitle: '添加 Provider',
  editProviderTitle: '编辑 Provider',
  quickPreset: '快捷预设',
  providerName: '名称 *',
  baseUrl: 'Base URL *',
  model: '模型',
  credentialType: '凭证类型',
  apiKey: 'API Key',
  authToken: 'Auth Token',
  addProviderBtn: '添加 Provider',

  noProjects: '暂无项目。',
  noProjectsHint: '点击添加来添加项目目录。',
  noProvider: '未指定 Provider',
  launch: '启动',
  launching: '启动中…',
  applyConfig: '写入配置',
  applying: '写入中…',
  clear: '清除',
  clearing: '清除中…',
  providerLabel: 'Provider',
  notAssigned: '— 未指定 —',
  deleteProjectConfirm: '确认删除此项目？',
  clearConfigConfirm: '确认删除该项目的 settings.local.json？',
  openFolder: '在资源管理器中打开',

  addProjectTitle: '添加项目',
  editProjectTitle: '编辑项目',
  projectDir: '项目目录 *',
  displayName: '显示名称 *',
  addProjectBtn: '添加项目',
  optional: '（可选）',

  noInstances: '尚未启动任何实例。',
  noInstancesHint: '启动项目后在此查看记录。',
  launchAll: '全部启动',
  launchAllConfirm: '确认启动所有已绑定 Provider 的项目？',

  settingsTitle: '设置',
  language: '语言',
  theme: '主题',
  themeDark: '深色',
  themeLight: '浅色',
  themeSystem: '跟随系统',
}

export const translations = { en, zh }
export type TranslationKey = keyof typeof en
