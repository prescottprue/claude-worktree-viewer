use notify::{RecommendedWatcher, RecursiveMode, Watcher};
use std::sync::Mutex;
use tauri::{AppHandle, Emitter};

pub struct WatcherState {
    pub watchers: Mutex<Vec<RecommendedWatcher>>,
}

impl WatcherState {
    pub fn new() -> Self {
        WatcherState {
            watchers: Mutex::new(Vec::new()),
        }
    }
}

#[tauri::command]
pub fn watch_worktrees(
    app: AppHandle,
    state: tauri::State<WatcherState>,
    repo_path: String,
) -> Result<(), String> {
    let watch_path = std::path::PathBuf::from(&repo_path)
        .join(".claude")
        .join("worktrees");

    if !watch_path.exists() {
        return Ok(());
    }

    let app_clone = app.clone();
    let repo_path_clone = repo_path.clone();

    let mut watcher = notify::recommended_watcher(move |res: notify::Result<notify::Event>| {
        if let Ok(event) = res {
            use notify::EventKind::*;
            match event.kind {
                Create(_) | Remove(_) | Modify(_) => {
                    let _ = app_clone.emit("worktrees-changed", &repo_path_clone);
                }
                _ => {}
            }
        }
    })
    .map_err(|e| e.to_string())?;

    watcher
        .watch(&watch_path, RecursiveMode::NonRecursive)
        .map_err(|e| e.to_string())?;

    let mut watchers = state.watchers.lock().map_err(|e| e.to_string())?;
    watchers.push(watcher);

    Ok(())
}

#[tauri::command]
pub fn watch_claude_dir(
    app: AppHandle,
    state: tauri::State<WatcherState>,
    claude_data_dir: String,
) -> Result<(), String> {
    let sessions_path = std::path::PathBuf::from(&claude_data_dir).join("sessions");
    if !sessions_path.exists() {
        return Ok(());
    }

    let app_clone = app.clone();
    let dir_clone = claude_data_dir.clone();

    let mut watcher = notify::recommended_watcher(move |res: notify::Result<notify::Event>| {
        if let Ok(event) = res {
            use notify::EventKind::*;
            match event.kind {
                Create(_) | Remove(_) => {
                    let _ = app_clone.emit("sessions-changed", &dir_clone);
                }
                _ => {}
            }
        }
    })
    .map_err(|e| e.to_string())?;

    watcher
        .watch(&sessions_path, RecursiveMode::NonRecursive)
        .map_err(|e| e.to_string())?;

    let mut watchers = state.watchers.lock().map_err(|e| e.to_string())?;
    watchers.push(watcher);

    Ok(())
}

#[tauri::command]
pub fn unwatch_all(state: tauri::State<WatcherState>) -> Result<(), String> {
    let mut watchers = state.watchers.lock().map_err(|e| e.to_string())?;
    watchers.clear();
    Ok(())
}
