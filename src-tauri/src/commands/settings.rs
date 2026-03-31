use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use tauri::Manager;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ClaudeAccount {
    pub id: String,
    pub label: String,
    #[serde(rename = "dataDir")]
    pub data_dir: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppSettings {
    pub version: u32,
    pub discovery_mode: String,
    pub claude_data_dirs: Vec<ClaudeAccount>,
    pub root_scan_dirs: Vec<String>,
    pub default_base_branch: String,
    pub theme: String,
    pub onboarding_complete: bool,
    pub manual_session_links: std::collections::HashMap<String, Vec<String>>,
    pub manual_plan_links: std::collections::HashMap<String, Vec<String>>,
}

impl Default for AppSettings {
    fn default() -> Self {
        AppSettings {
            version: 1,
            discovery_mode: "claude-sessions".to_string(),
            claude_data_dirs: vec![],
            root_scan_dirs: vec![],
            default_base_branch: "main".to_string(),
            theme: "dark".to_string(),
            onboarding_complete: false,
            manual_session_links: std::collections::HashMap::new(),
            manual_plan_links: std::collections::HashMap::new(),
        }
    }
}

fn settings_path(app: &tauri::AppHandle) -> PathBuf {
    let data_dir = app.path().app_data_dir().expect("no app data dir");
    std::fs::create_dir_all(&data_dir).ok();
    data_dir.join("settings.json")
}

#[tauri::command]
pub fn load_settings(app: tauri::AppHandle) -> AppSettings {
    let path = settings_path(&app);
    if path.exists() {
        if let Ok(content) = std::fs::read_to_string(&path) {
            if let Ok(settings) = serde_json::from_str(&content) {
                return settings;
            }
        }
    }
    AppSettings::default()
}

#[tauri::command]
pub fn save_settings(app: tauri::AppHandle, settings: AppSettings) -> Result<(), String> {
    let path = settings_path(&app);
    let tmp = path.with_extension("json.tmp");
    let content = serde_json::to_string_pretty(&settings).map_err(|e| e.to_string())?;
    std::fs::write(&tmp, content).map_err(|e| e.to_string())?;
    std::fs::rename(&tmp, &path).map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn get_home_dir() -> String {
    dirs::home_dir()
        .map(|p| p.to_string_lossy().to_string())
        .unwrap_or_else(|| "~".to_string())
}
