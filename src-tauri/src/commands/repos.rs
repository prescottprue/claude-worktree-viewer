use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RepoSummary {
    pub id: String,
    pub name: String,
    pub path: String,
    pub worktree_count: usize,
}

/// Decode Claude's project directory encoding: slashes become hyphens.
/// e.g. "-Users-scott-Dev-Code-myapp" → "/Users/scott/Dev/Code/myapp"
fn decode_project_path(encoded: &str) -> String {
    if encoded.starts_with('-') {
        "/".to_string() + &encoded[1..].replace('-', "/")
    } else {
        encoded.replace('-', "/")
    }
}

/// Discover repos from Claude session data directories.
/// Reads the project directory names (encoded paths) and resolves them to real paths.
#[tauri::command]
pub fn discover_repos_from_claude(claude_data_dirs: Vec<String>) -> Result<Vec<RepoSummary>, String> {
    let mut seen = std::collections::HashSet::new();
    let mut results = Vec::new();

    for data_dir in &claude_data_dirs {
        let projects_dir = PathBuf::from(data_dir).join("projects");
        if !projects_dir.exists() {
            continue;
        }

        if let Ok(entries) = std::fs::read_dir(&projects_dir) {
            for entry in entries.flatten() {
                if !entry.path().is_dir() {
                    continue;
                }
                let encoded = entry
                    .file_name()
                    .to_string_lossy()
                    .to_string();
                let repo_path = decode_project_path(&encoded);
                let path = PathBuf::from(&repo_path);

                // Must exist and be a git repo
                if !path.exists() || !path.join(".git").exists() {
                    continue;
                }

                // Must have .claude/worktrees/ directory (Claude worktrees)
                let worktrees_dir = path.join(".claude").join("worktrees");

                if seen.contains(&repo_path) {
                    continue;
                }
                seen.insert(repo_path.clone());

                let worktree_count = if worktrees_dir.exists() {
                    std::fs::read_dir(&worktrees_dir)
                        .map(|entries| entries.filter(|e| e.as_ref().map(|e| e.path().is_dir()).unwrap_or(false)).count())
                        .unwrap_or(0)
                } else {
                    0
                };

                let name = path
                    .file_name()
                    .map(|n| n.to_string_lossy().to_string())
                    .unwrap_or_else(|| repo_path.clone());

                results.push(RepoSummary {
                    id: Uuid::new_v4().to_string(),
                    name,
                    path: repo_path,
                    worktree_count,
                });
            }
        }
    }

    results.sort_by(|a, b| a.name.cmp(&b.name));
    Ok(results)
}

/// Walk root directories looking for git repos that have .claude/worktrees/.
#[tauri::command]
pub fn discover_repos_from_root(root_dirs: Vec<String>) -> Result<Vec<RepoSummary>, String> {
    let mut seen = std::collections::HashSet::new();
    let mut results = Vec::new();

    for root in &root_dirs {
        walk_for_repos(PathBuf::from(root), &mut seen, &mut results, 0);
    }

    results.sort_by(|a, b| a.name.cmp(&b.name));
    Ok(results)
}

fn walk_for_repos(
    dir: PathBuf,
    seen: &mut std::collections::HashSet<String>,
    results: &mut Vec<RepoSummary>,
    depth: usize,
) {
    if depth > 4 {
        return;
    }

    let git_dir = dir.join(".git");
    if git_dir.exists() {
        // This is a git repo — check for Claude worktrees
        let worktrees_dir = dir.join(".claude").join("worktrees");
        let repo_path = dir.to_string_lossy().to_string();

        if !seen.contains(&repo_path) {
            seen.insert(repo_path.clone());
            let worktree_count = if worktrees_dir.exists() {
                std::fs::read_dir(&worktrees_dir)
                    .map(|e| e.filter(|e| e.as_ref().map(|e| e.path().is_dir()).unwrap_or(false)).count())
                    .unwrap_or(0)
            } else {
                0
            };

            // Only include repos with Claude worktrees
            if worktree_count > 0 {
                let name = dir
                    .file_name()
                    .map(|n| n.to_string_lossy().to_string())
                    .unwrap_or_else(|| repo_path.clone());

                results.push(RepoSummary {
                    id: Uuid::new_v4().to_string(),
                    name,
                    path: repo_path,
                    worktree_count,
                });
            }
        }
        // Don't recurse into git repos
        return;
    }

    // Not a git repo — recurse
    if let Ok(entries) = std::fs::read_dir(&dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.is_dir() {
                let name = path.file_name().and_then(|n| n.to_str()).unwrap_or("");
                // Skip hidden dirs (except .claude), node_modules, etc.
                if name.starts_with('.') || name == "node_modules" || name == "target" {
                    continue;
                }
                walk_for_repos(path, seen, results, depth + 1);
            }
        }
    }
}
