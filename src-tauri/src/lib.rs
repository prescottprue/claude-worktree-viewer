mod commands;

use commands::{
    claude::{get_plan_content, scan_claude_sessions, scan_plans},
    fs_watch::{unwatch_all, watch_claude_dir, watch_worktrees, WatcherState},
    git::{get_branch_diff, get_branches, get_file_patch, get_uncommitted_diff, get_worktrees},
    repos::{discover_repos_from_claude, discover_repos_from_root},
    settings::{get_home_dir, load_settings, save_settings},
};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .manage(WatcherState::new())
        .invoke_handler(tauri::generate_handler![
            // Settings
            load_settings,
            save_settings,
            get_home_dir,
            // Git
            get_worktrees,
            get_uncommitted_diff,
            get_branch_diff,
            get_file_patch,
            get_branches,
            // Repos
            discover_repos_from_claude,
            discover_repos_from_root,
            // Claude
            scan_claude_sessions,
            scan_plans,
            get_plan_content,
            // FS Watch
            watch_worktrees,
            watch_claude_dir,
            unwatch_all,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
