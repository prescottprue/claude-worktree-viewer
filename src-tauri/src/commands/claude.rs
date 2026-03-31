use serde::{Deserialize, Serialize};
use std::path::PathBuf;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SessionSummary {
    pub session_id: String,
    pub slug: Option<String>,
    pub cwd: String,
    pub git_branch: Option<String>,
    pub started_at: i64,
    pub project_path: Option<String>,
    pub claude_data_dir: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlanSummary {
    pub slug: String,
    pub file_path: String,
    pub title: String,
    pub modified_at: i64,
    pub claude_data_dir: String,
}

/// Scan a Claude data directory for sessions.
/// Sessions are stored in two places:
/// 1. sessions/<pid>.json — contains sessionId, cwd, startedAt
/// 2. projects/<encoded>/<sessionId>.jsonl — first entry contains slug, gitBranch
#[tauri::command]
pub fn scan_claude_sessions(claude_data_dir: String) -> Result<Vec<SessionSummary>, String> {
    let base = PathBuf::from(&claude_data_dir);
    let sessions_dir = base.join("sessions");
    let projects_dir = base.join("projects");

    if !sessions_dir.exists() && !projects_dir.exists() {
        return Ok(vec![]);
    }

    let mut results = Vec::new();

    // Build a map of sessionId -> (slug, gitBranch) from project JSONL files
    let mut session_meta: std::collections::HashMap<String, (Option<String>, Option<String>)> =
        std::collections::HashMap::new();

    if projects_dir.exists() {
        if let Ok(project_entries) = std::fs::read_dir(&projects_dir) {
            for project_entry in project_entries.flatten() {
                if !project_entry.path().is_dir() {
                    continue;
                }
                // Look for *.jsonl files (session logs)
                if let Ok(session_entries) = std::fs::read_dir(project_entry.path()) {
                    for session_entry in session_entries.flatten() {
                        let path = session_entry.path();
                        if path.extension().and_then(|e| e.to_str()) == Some("jsonl") {
                            let session_id = path
                                .file_stem()
                                .and_then(|s| s.to_str())
                                .unwrap_or("")
                                .to_string();
                            if session_id.is_empty() || !looks_like_uuid(&session_id) {
                                continue;
                            }
                            let (slug, git_branch) = read_session_meta(&path);
                            session_meta.insert(session_id, (slug, git_branch));
                        }
                    }
                }
            }
        }
    }

    // Read session files
    if sessions_dir.exists() {
        if let Ok(entries) = std::fs::read_dir(&sessions_dir) {
            for entry in entries.flatten() {
                let path = entry.path();
                if path.extension().and_then(|e| e.to_str()) != Some("json") {
                    continue;
                }
                if let Ok(content) = std::fs::read_to_string(&path) {
                    if let Ok(val) = serde_json::from_str::<serde_json::Value>(&content) {
                        let session_id = val["sessionId"]
                            .as_str()
                            .unwrap_or("")
                            .to_string();
                        let cwd = val["cwd"].as_str().unwrap_or("").to_string();
                        let started_at = val["startedAt"].as_i64().unwrap_or(0);

                        if session_id.is_empty() || cwd.is_empty() {
                            continue;
                        }

                        let (slug, git_branch) = session_meta
                            .get(&session_id)
                            .cloned()
                            .unwrap_or((None, None));

                        results.push(SessionSummary {
                            session_id,
                            slug,
                            cwd,
                            git_branch,
                            started_at,
                            project_path: None,
                            claude_data_dir: claude_data_dir.clone(),
                        });
                    }
                }
            }
        }
    }

    // Sort by most recent first
    results.sort_by(|a, b| b.started_at.cmp(&a.started_at));
    Ok(results)
}

/// Read the first assistant message from a JSONL session file to extract slug and gitBranch.
fn read_session_meta(path: &PathBuf) -> (Option<String>, Option<String>) {
    let content = match std::fs::read_to_string(path) {
        Ok(c) => c,
        Err(_) => return (None, None),
    };

    for line in content.lines().take(20) {
        if let Ok(val) = serde_json::from_str::<serde_json::Value>(line) {
            let slug = val["slug"].as_str().map(|s| s.to_string());
            let git_branch = val["gitBranch"].as_str().map(|s| s.to_string());
            if slug.is_some() || git_branch.is_some() {
                return (slug, git_branch);
            }
        }
    }
    (None, None)
}

fn looks_like_uuid(s: &str) -> bool {
    s.len() == 36 && s.chars().filter(|&c| c == '-').count() == 4
}

/// Scan plans directory for .md files.
/// Plans are named by their session slug: plans/<slug>.md
#[tauri::command]
pub fn scan_plans(claude_data_dir: String) -> Result<Vec<PlanSummary>, String> {
    let plans_dir = PathBuf::from(&claude_data_dir).join("plans");

    if !plans_dir.exists() {
        return Ok(vec![]);
    }

    let mut results = Vec::new();

    if let Ok(entries) = std::fs::read_dir(&plans_dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.extension().and_then(|e| e.to_str()) != Some("md") {
                continue;
            }

            let slug = path
                .file_stem()
                .and_then(|s| s.to_str())
                .unwrap_or("")
                .to_string();

            if slug.is_empty() {
                continue;
            }

            let modified_at = entry
                .metadata()
                .ok()
                .and_then(|m| m.modified().ok())
                .and_then(|t| {
                    t.duration_since(std::time::UNIX_EPOCH).ok()
                })
                .map(|d| d.as_millis() as i64)
                .unwrap_or(0);

            let title = read_plan_title(&path);

            results.push(PlanSummary {
                slug,
                file_path: path.to_string_lossy().to_string(),
                title,
                modified_at,
                claude_data_dir: claude_data_dir.clone(),
            });
        }
    }

    results.sort_by(|a, b| b.modified_at.cmp(&a.modified_at));
    Ok(results)
}

fn read_plan_title(path: &PathBuf) -> String {
    if let Ok(content) = std::fs::read_to_string(path) {
        for line in content.lines().take(10) {
            let trimmed = line.trim_start_matches('#').trim();
            if !trimmed.is_empty() && !trimmed.starts_with("---") {
                return trimmed.to_string();
            }
        }
    }
    String::new()
}

#[tauri::command]
pub fn get_plan_content(file_path: String) -> Result<String, String> {
    std::fs::read_to_string(&file_path).map_err(|e| e.to_string())
}
