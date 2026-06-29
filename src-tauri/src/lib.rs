use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use tauri::{
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    Manager,
};

// ─── Models ──────────────────────────────────────────────────────────────────

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Provider {
    pub id: String,
    pub name: String,
    pub base_url: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub api_key: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub auth_token: Option<String>,
    pub model: String,
    #[serde(default)]
    pub is_preset: bool,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Project {
    pub id: String,
    pub name: String,
    pub path: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub provider_id: Option<String>,
}

#[derive(Serialize, Deserialize, Default)]
pub struct AppConfig {
    #[serde(default)]
    pub providers: Vec<Provider>,
    #[serde(default)]
    pub projects: Vec<Project>,
}

#[derive(Serialize, Deserialize)]
pub struct HealthResult {
    pub reachable: bool,
    pub message: String,
}

// ─── Built-in Presets ────────────────────────────────────────────────────────

fn builtin_presets() -> Vec<Provider> {
    vec![
        Provider {
            id: "preset-anthropic".into(),
            name: "Anthropic Official".into(),
            base_url: "https://api.anthropic.com".into(),
            api_key: None, auth_token: None,
            model: "claude-opus-4-8".into(), is_preset: true,
        },
        Provider {
            id: "preset-openrouter".into(),
            name: "OpenRouter".into(),
            base_url: "https://openrouter.ai/api/v1".into(),
            api_key: None, auth_token: None,
            model: "anthropic/claude-opus-4-8".into(), is_preset: true,
        },
        Provider {
            id: "preset-dashscope".into(),
            name: "阿里云百炼 DashScope".into(),
            base_url: "https://dashscope.aliyuncs.com/compatible-mode/v1".into(),
            api_key: None, auth_token: None,
            model: "qwen-coder-plus".into(), is_preset: true,
        },
        Provider {
            id: "preset-siliconflow".into(),
            name: "硅基流动 SiliconFlow".into(),
            base_url: "https://api.siliconflow.cn/v1".into(),
            api_key: None, auth_token: None,
            model: "Qwen/Qwen2.5-Coder-32B-Instruct".into(), is_preset: true,
        },
        Provider {
            id: "preset-volcengine".into(),
            name: "字节火山引擎 Ark".into(),
            base_url: "https://ark.cn-beijing.volces.com/api/v3".into(),
            api_key: None, auth_token: None,
            model: "doubao-1-5-pro-32k-250115".into(), is_preset: true,
        },
        Provider {
            id: "preset-ollama".into(),
            name: "Ollama (本地)".into(),
            base_url: "http://localhost:11434/v1".into(),
            api_key: None, auth_token: None,
            model: "llama3".into(), is_preset: true,
        },
        Provider {
            id: "preset-lmstudio".into(),
            name: "LM Studio (本地)".into(),
            base_url: "http://localhost:1234/v1".into(),
            api_key: None, auth_token: None,
            model: "local-model".into(), is_preset: true,
        },
    ]
}

// ─── Config File I/O ──────────────────────────────────────────────────────────

fn config_path(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join("config.json"))
}

fn load_config(app: &tauri::AppHandle) -> Result<AppConfig, String> {
    let path = config_path(app)?;
    if !path.exists() { return Ok(AppConfig::default()); }
    let raw = std::fs::read_to_string(&path).map_err(|e| e.to_string())?;
    serde_json::from_str(&raw).map_err(|e| e.to_string())
}

fn save_config(app: &tauri::AppHandle, cfg: &AppConfig) -> Result<(), String> {
    let path = config_path(app)?;
    let tmp = path.with_extension("json.tmp");
    let content = serde_json::to_string_pretty(cfg).map_err(|e| e.to_string())?;
    std::fs::write(&tmp, content).map_err(|e| e.to_string())?;
    std::fs::rename(&tmp, &path).map_err(|e| e.to_string())
}

// ─── Tray ─────────────────────────────────────────────────────────────────────

fn build_tray_menu(app: &tauri::AppHandle) -> Result<Menu<tauri::Wry>, String> {
    let cfg = load_config(app)?;
    let menu = Menu::new(app).map_err(|e| e.to_string())?;

    let show = MenuItem::with_id(app, "show", "显示窗口", true, None::<&str>)
        .map_err(|e| e.to_string())?;
    menu.append(&show).map_err(|e| e.to_string())?;

    let launchable: Vec<_> = cfg.projects.iter()
        .filter(|p| p.provider_id.is_some())
        .collect();

    if !launchable.is_empty() {
        menu.append(&PredefinedMenuItem::separator(app).map_err(|e| e.to_string())?)
            .map_err(|e| e.to_string())?;
        for proj in &launchable {
            let pname = proj.provider_id.as_ref()
                .and_then(|pid| cfg.providers.iter().find(|p| &p.id == pid))
                .map(|p| p.name.as_str())
                .unwrap_or("unknown");
            let label = format!("▶ {}  ({})", proj.name, pname);
            let item = MenuItem::with_id(app, format!("launch:{}", proj.id), &label, true, None::<&str>)
                .map_err(|e| e.to_string())?;
            menu.append(&item).map_err(|e| e.to_string())?;
        }
    }

    menu.append(&PredefinedMenuItem::separator(app).map_err(|e| e.to_string())?)
        .map_err(|e| e.to_string())?;
    let quit = MenuItem::with_id(app, "quit", "退出", true, None::<&str>)
        .map_err(|e| e.to_string())?;
    menu.append(&quit).map_err(|e| e.to_string())?;

    Ok(menu)
}

fn rebuild_tray(app: &tauri::AppHandle) {
    if let Ok(menu) = build_tray_menu(app) {
        if let Some(tray) = app.tray_by_id("main") {
            let _ = tray.set_menu(Some(menu));
        }
    }
}

// ─── Internal helpers (shared between commands and tray) ──────────────────────

fn apply_config_internal(app: &tauri::AppHandle, project_id: &str) -> Result<(), String> {
    let cfg = load_config(app)?;
    let project = cfg.projects.iter()
        .find(|p| p.id == project_id)
        .ok_or("Project not found")?;
    let provider_id = project.provider_id.as_ref().ok_or("No provider assigned")?;
    let provider = cfg.providers.iter()
        .find(|p| p.id == *provider_id)
        .ok_or("Provider not found")?;

    let claude_dir = std::path::Path::new(&project.path).join(".claude");
    std::fs::create_dir_all(&claude_dir).map_err(|e| e.to_string())?;

    let mut env = serde_json::Map::new();
    env.insert("ANTHROPIC_BASE_URL".into(), serde_json::Value::String(provider.base_url.clone()));

    let has_key = provider.api_key.as_deref().map(|s| !s.is_empty()).unwrap_or(false);
    let has_token = provider.auth_token.as_deref().map(|s| !s.is_empty()).unwrap_or(false);

    if has_key {
        env.insert("ANTHROPIC_API_KEY".into(), serde_json::Value::String(
            provider.api_key.as_deref().unwrap_or("").to_string()
        ));
        env.insert("ANTHROPIC_AUTH_TOKEN".into(), serde_json::Value::String("".into()));
    } else if has_token {
        env.insert("ANTHROPIC_AUTH_TOKEN".into(), serde_json::Value::String(
            provider.auth_token.as_deref().unwrap_or("").to_string()
        ));
        env.insert("ANTHROPIC_API_KEY".into(), serde_json::Value::String("".into()));
    }

    #[derive(Serialize, Deserialize, Default)]
    struct ClaudeSettings {
        #[serde(default, skip_serializing_if = "serde_json::Map::is_empty")]
        env: serde_json::Map<String, serde_json::Value>,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        model: Option<String>,
    }

    let settings = ClaudeSettings { env, model: Some(provider.model.clone()) };
    let content = serde_json::to_string_pretty(&settings).map_err(|e| e.to_string())?;
    std::fs::write(claude_dir.join("settings.local.json"), content).map_err(|e| e.to_string())
}

fn launch_claude_internal(app: &tauri::AppHandle, project_id: &str) -> Result<(), String> {
    let cfg = load_config(app)?;
    let project = cfg.projects.iter()
        .find(|p| p.id == project_id)
        .ok_or("Project not found")?;
    let provider_id = project.provider_id.as_ref().ok_or("No provider assigned to project")?;
    let provider = cfg.providers.iter()
        .find(|p| p.id == *provider_id)
        .ok_or("Provider not found")?;

    let raw = project.path.replace('/', "\\");
    let path = raw.trim_end_matches('\\').to_string();

    let mut parts: Vec<String> = Vec::new();
    parts.push(format!("set ANTHROPIC_BASE_URL={}", provider.base_url));
    let has_key = provider.api_key.as_deref().map(|s| !s.is_empty()).unwrap_or(false);
    let has_token = provider.auth_token.as_deref().map(|s| !s.is_empty()).unwrap_or(false);
    if has_key {
        parts.push(format!("set ANTHROPIC_API_KEY={}", provider.api_key.as_deref().unwrap()));
        parts.push("set ANTHROPIC_AUTH_TOKEN=".to_string());
    } else if has_token {
        parts.push(format!("set ANTHROPIC_AUTH_TOKEN={}", provider.auth_token.as_deref().unwrap()));
        parts.push("set ANTHROPIC_API_KEY=".to_string());
    }
    parts.push("claude".to_string());
    let inner_cmd = parts.join(" && ");

    let mut cmd = std::process::Command::new("cmd");
    cmd.args(["/c", "start", "", "/D", &path, "cmd", "/k", &inner_cmd]);
    cmd.spawn().map_err(|e| format!("Failed to launch terminal: {}", e))?;
    Ok(())
}

// ─── Commands: Providers ──────────────────────────────────────────────────────

#[tauri::command]
fn get_providers(app: tauri::AppHandle) -> Result<Vec<Provider>, String> {
    Ok(load_config(&app)?.providers)
}

#[tauri::command]
fn get_builtin_presets() -> Vec<Provider> {
    builtin_presets()
}

#[tauri::command]
fn save_provider(app: tauri::AppHandle, provider: Provider) -> Result<(), String> {
    let mut cfg = load_config(&app)?;
    if let Some(pos) = cfg.providers.iter().position(|p| p.id == provider.id) {
        cfg.providers[pos] = provider;
    } else {
        cfg.providers.push(provider);
    }
    save_config(&app, &cfg)?;
    rebuild_tray(&app);
    Ok(())
}

#[tauri::command]
fn delete_provider(app: tauri::AppHandle, id: String) -> Result<(), String> {
    let mut cfg = load_config(&app)?;
    cfg.providers.retain(|p| p.id != id);
    for proj in &mut cfg.projects {
        if proj.provider_id.as_deref() == Some(&id) {
            proj.provider_id = None;
        }
    }
    save_config(&app, &cfg)?;
    rebuild_tray(&app);
    Ok(())
}

#[tauri::command]
async fn check_provider_health(app: tauri::AppHandle, provider_id: String) -> Result<HealthResult, String> {
    let cfg = load_config(&app)?;
    let provider = cfg.providers.iter()
        .find(|p| p.id == provider_id)
        .ok_or("Provider not found")?;

    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(5))
        .build().map_err(|e| e.to_string())?;

    match client.get(&provider.base_url).send().await {
        Ok(resp) => {
            let status = resp.status();
            if status == reqwest::StatusCode::TOO_MANY_REQUESTS {
                Ok(HealthResult { reachable: false, message: "Rate limited (429)".into() })
            } else {
                Ok(HealthResult { reachable: true, message: format!("OK ({})", status.as_u16()) })
            }
        }
        Err(e) if e.is_timeout() => Ok(HealthResult { reachable: false, message: "Timeout".into() }),
        Err(e) => Ok(HealthResult { reachable: false, message: e.to_string() }),
    }
}

// ─── Commands: Projects ───────────────────────────────────────────────────────

#[tauri::command]
fn get_projects(app: tauri::AppHandle) -> Result<Vec<Project>, String> {
    Ok(load_config(&app)?.projects)
}

#[tauri::command]
fn save_project(app: tauri::AppHandle, project: Project) -> Result<(), String> {
    let mut cfg = load_config(&app)?;
    if let Some(pos) = cfg.projects.iter().position(|p| p.id == project.id) {
        cfg.projects[pos] = project;
    } else {
        cfg.projects.push(project);
    }
    save_config(&app, &cfg)?;
    rebuild_tray(&app);
    Ok(())
}

#[tauri::command]
fn delete_project(app: tauri::AppHandle, id: String) -> Result<(), String> {
    let mut cfg = load_config(&app)?;
    cfg.projects.retain(|p| p.id != id);
    save_config(&app, &cfg)?;
    rebuild_tray(&app);
    Ok(())
}

// ─── Commands: Project Config ─────────────────────────────────────────────────

#[tauri::command]
fn apply_provider_to_project(app: tauri::AppHandle, project_id: String) -> Result<(), String> {
    apply_config_internal(&app, &project_id)
}

#[tauri::command]
fn clear_project_config(app: tauri::AppHandle, project_id: String) -> Result<(), String> {
    let cfg = load_config(&app)?;
    let project = cfg.projects.iter()
        .find(|p| p.id == project_id)
        .ok_or("Project not found")?;
    let settings_path = std::path::Path::new(&project.path)
        .join(".claude").join("settings.local.json");
    if settings_path.exists() {
        std::fs::remove_file(&settings_path).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn get_project_config_status(app: tauri::AppHandle, project_id: String) -> Result<bool, String> {
    let cfg = load_config(&app)?;
    let project = cfg.projects.iter()
        .find(|p| p.id == project_id)
        .ok_or("Project not found")?;
    let settings_path = std::path::Path::new(&project.path)
        .join(".claude").join("settings.local.json");
    Ok(settings_path.exists())
}

// ─── Commands: Launch & Explorer ─────────────────────────────────────────────

#[tauri::command]
fn launch_claude(app: tauri::AppHandle, project_id: String) -> Result<(), String> {
    launch_claude_internal(&app, &project_id)
}

#[tauri::command]
fn open_in_explorer(path: String) -> Result<(), String> {
    std::process::Command::new("explorer")
        .arg(&path)
        .spawn()
        .map_err(|e| e.to_string())?;
    Ok(())
}

// ─── App Entry ────────────────────────────────────────────────────────────────

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let menu = build_tray_menu(&app.handle())
                .unwrap_or_else(|_| Menu::new(app.handle()).unwrap());

            TrayIconBuilder::with_id("main")
                .icon(app.default_window_icon().cloned().unwrap())
                .menu(&menu)
                .tooltip("multi-cc")
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| {
                    match event.id.as_ref() {
                        "show" => {
                            if let Some(w) = app.get_webview_window("main") {
                                let _ = w.show();
                                let _ = w.set_focus();
                            }
                        }
                        "quit" => app.exit(0),
                        id if id.starts_with("launch:") => {
                            let proj_id = id.strip_prefix("launch:").unwrap().to_string();
                            let handle = app.clone();
                            std::thread::spawn(move || {
                                let _ = apply_config_internal(&handle, &proj_id);
                                let _ = launch_claude_internal(&handle, &proj_id);
                            });
                        }
                        _ => {}
                    }
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event {
                        let app = tray.app_handle();
                        if let Some(w) = app.get_webview_window("main") {
                            if w.is_visible().unwrap_or(false) {
                                let _ = w.hide();
                            } else {
                                let _ = w.show();
                                let _ = w.set_focus();
                            }
                        }
                    }
                })
                .build(app)?;

            Ok(())
        })
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                if window.label() == "main" {
                    let _ = window.hide();
                    api.prevent_close();
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            get_providers,
            get_builtin_presets,
            save_provider,
            delete_provider,
            check_provider_health,
            get_projects,
            save_project,
            delete_project,
            apply_provider_to_project,
            clear_project_config,
            get_project_config_status,
            launch_claude,
            open_in_explorer,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
