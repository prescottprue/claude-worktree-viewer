use git2::{Repository, StatusOptions, DiffOptions};
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StatusSummary {
    pub staged: u32,
    pub unstaged: u32,
    pub untracked: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Worktree {
    pub path: String,
    pub name: String,
    pub branch: String,
    pub head_sha: String,
    pub head_message: String,
    pub status_summary: StatusSummary,
    pub is_main: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DiffFile {
    pub path: String,
    pub old_path: Option<String>,
    pub status: String,
    pub additions: u32,
    pub deletions: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FilePatch {
    pub path: String,
    pub old_content: Option<String>,
    pub new_content: Option<String>,
    pub unified_diff: String,
    pub language: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type")]
pub enum DiffMode {
    Uncommitted,
    BranchDiff { base: String },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BranchInfo {
    pub name: String,
    pub is_remote: bool,
    pub last_commit_sha: String,
    pub last_commit_message: String,
}

/// Scan <repo>/.claude/worktrees/ for Claude-created worktrees.
/// Each subdirectory is a git worktree checked out at branch worktree-<name>.
#[tauri::command]
pub fn get_worktrees(repo_path: String) -> Result<Vec<Worktree>, String> {
    let repo_path = PathBuf::from(&repo_path);
    let worktrees_dir = repo_path.join(".claude").join("worktrees");

    let mut result = Vec::new();

    // Add the main worktree (the repo root itself)
    if let Ok(repo) = Repository::open(&repo_path) {
        let wt = worktree_from_repo(&repo, &repo_path, "main", true)
            .map_err(|e| e.to_string())?;
        result.push(wt);
    }

    // Scan .claude/worktrees/
    if worktrees_dir.exists() {
        let entries = std::fs::read_dir(&worktrees_dir).map_err(|e| e.to_string())?;
        let mut dirs: Vec<PathBuf> = entries
            .filter_map(|e| e.ok())
            .filter(|e| e.path().is_dir())
            .map(|e| e.path())
            .collect();
        dirs.sort();

        for dir in dirs {
            let name = dir.file_name().unwrap_or_default().to_string_lossy().to_string();
            if let Ok(repo) = Repository::open(&dir) {
                match worktree_from_repo(&repo, &dir, &name, false) {
                    Ok(wt) => result.push(wt),
                    Err(e) => eprintln!("Failed to read worktree {}: {}", name, e),
                }
            }
        }
    }

    Ok(result)
}

fn worktree_from_repo(
    repo: &Repository,
    path: &Path,
    name: &str,
    is_main: bool,
) -> Result<Worktree, git2::Error> {
    let head = repo.head()?;
    let branch = head
        .shorthand()
        .unwrap_or("HEAD")
        .to_string();

    let (head_sha, head_message) = if let Ok(commit) = head.peel_to_commit() {
        let sha = commit.id().to_string()[..7].to_string();
        let msg = commit
            .message()
            .unwrap_or("")
            .lines()
            .next()
            .unwrap_or("")
            .to_string();
        (sha, msg)
    } else {
        ("unknown".to_string(), "".to_string())
    };

    let status_summary = get_status_summary(repo);

    Ok(Worktree {
        path: path.to_string_lossy().to_string(),
        name: name.to_string(),
        branch,
        head_sha,
        head_message,
        status_summary,
        is_main,
    })
}

fn get_status_summary(repo: &Repository) -> StatusSummary {
    let mut opts = StatusOptions::new();
    opts.include_untracked(true);

    let statuses = match repo.statuses(Some(&mut opts)) {
        Ok(s) => s,
        Err(_) => return StatusSummary { staged: 0, unstaged: 0, untracked: 0 },
    };

    let mut staged = 0u32;
    let mut unstaged = 0u32;
    let mut untracked = 0u32;

    for entry in statuses.iter() {
        let s = entry.status();
        if s.contains(git2::Status::INDEX_NEW)
            || s.contains(git2::Status::INDEX_MODIFIED)
            || s.contains(git2::Status::INDEX_DELETED)
        {
            staged += 1;
        }
        if s.contains(git2::Status::WT_MODIFIED) || s.contains(git2::Status::WT_DELETED) {
            unstaged += 1;
        }
        if s.contains(git2::Status::WT_NEW) {
            untracked += 1;
        }
    }

    StatusSummary { staged, unstaged, untracked }
}

#[tauri::command]
pub fn get_uncommitted_diff(worktree_path: String) -> Result<Vec<DiffFile>, String> {
    let repo = Repository::open(&worktree_path).map_err(|e| e.to_string())?;

    let mut opts = StatusOptions::new();
    opts.include_untracked(true).include_ignored(false);
    let statuses = repo.statuses(Some(&mut opts)).map_err(|e| e.to_string())?;

    let mut files = Vec::new();
    for entry in statuses.iter() {
        let path = entry.path().unwrap_or("").to_string();
        if path.is_empty() {
            continue;
        }
        let s = entry.status();

        let status = if s.contains(git2::Status::WT_NEW) || s.contains(git2::Status::INDEX_NEW) {
            "Added"
        } else if s.contains(git2::Status::WT_DELETED) || s.contains(git2::Status::INDEX_DELETED) {
            "Deleted"
        } else {
            "Modified"
        };

        // Count lines diff using git diff
        let (additions, deletions) = count_diff_lines(&repo, &path, &DiffMode::Uncommitted);

        files.push(DiffFile {
            path,
            old_path: None,
            status: status.to_string(),
            additions,
            deletions,
        });
    }

    Ok(files)
}

#[tauri::command]
pub fn get_branch_diff(worktree_path: String, base_branch: String) -> Result<Vec<DiffFile>, String> {
    let repo = Repository::open(&worktree_path).map_err(|e| e.to_string())?;

    let base_ref = format!("refs/remotes/origin/{}", base_branch);
    let base_obj = repo
        .revparse_single(&base_ref)
        .or_else(|_| repo.revparse_single(&base_branch))
        .map_err(|e| format!("Base branch '{}' not found: {}", base_branch, e))?;

    let head_commit = repo
        .head()
        .and_then(|h| h.peel_to_commit())
        .map_err(|e| e.to_string())?;

    let base_commit = base_obj.peel_to_commit().map_err(|e| e.to_string())?;

    let head_tree = head_commit.tree().map_err(|e| e.to_string())?;
    let base_tree = base_commit.tree().map_err(|e| e.to_string())?;

    let mut diff_opts = DiffOptions::new();
    let diff = repo
        .diff_tree_to_tree(Some(&base_tree), Some(&head_tree), Some(&mut diff_opts))
        .map_err(|e| e.to_string())?;

    let mut files = Vec::new();

    diff.foreach(
        &mut |delta, _| {
            let path = delta
                .new_file()
                .path()
                .map(|p| p.to_string_lossy().to_string())
                .unwrap_or_default();
            let old_path = if delta.old_file().path() != delta.new_file().path() {
                delta.old_file().path().map(|p| p.to_string_lossy().to_string())
            } else {
                None
            };
            let status = match delta.status() {
                git2::Delta::Added => "Added",
                git2::Delta::Deleted => "Deleted",
                git2::Delta::Renamed => "Renamed",
                git2::Delta::Copied => "Copied",
                _ => "Modified",
            };
            files.push(DiffFile {
                path,
                old_path,
                status: status.to_string(),
                additions: 0,
                deletions: 0,
            });
            true
        },
        None,
        None,
        None,
    )
    .map_err(|e| e.to_string())?;

    // Re-compute additions/deletions per file
    files = files
        .into_iter()
        .map(|mut f| {
            let (add, del) = count_branch_diff_lines(&repo, &f.path, &base_branch);
            f.additions = add;
            f.deletions = del;
            f
        })
        .collect();

    Ok(files)
}

#[tauri::command]
pub fn get_file_patch(
    worktree_path: String,
    file_path: String,
    mode: DiffMode,
) -> Result<FilePatch, String> {
    let repo = Repository::open(&worktree_path).map_err(|e| e.to_string())?;
    let unified_diff = generate_unified_diff(&repo, &file_path, &mode, &worktree_path)?;
    let language = language_from_path(&file_path);

    Ok(FilePatch {
        path: file_path,
        old_content: None,
        new_content: None,
        unified_diff,
        language,
    })
}

fn generate_unified_diff(
    _repo: &Repository,
    file_path: &str,
    mode: &DiffMode,
    worktree_path: &str,
) -> Result<String, String> {
    match mode {
        DiffMode::Uncommitted => {
            // Use git command for clean unified diff output
            let output = std::process::Command::new("git")
                .args(["diff", "HEAD", "--", file_path])
                .current_dir(worktree_path)
                .output()
                .map_err(|e| e.to_string())?;

            let mut result = String::from_utf8_lossy(&output.stdout).to_string();

            // If no HEAD diff, try staged vs working tree
            if result.is_empty() {
                let output2 = std::process::Command::new("git")
                    .args(["diff", "--cached", "--", file_path])
                    .current_dir(worktree_path)
                    .output()
                    .map_err(|e| e.to_string())?;
                result = String::from_utf8_lossy(&output2.stdout).to_string();
            }

            // For untracked files, show full file as added
            if result.is_empty() {
                let full_path = PathBuf::from(worktree_path).join(file_path);
                if let Ok(content) = std::fs::read_to_string(&full_path) {
                    result = format!("--- /dev/null\n+++ b/{}\n@@ -0,0 +1,{} @@\n", file_path, content.lines().count());
                    for line in content.lines() {
                        result.push('+');
                        result.push_str(line);
                        result.push('\n');
                    }
                }
            }

            Ok(result)
        }
        DiffMode::BranchDiff { base } => {
            let base_ref = format!("origin/{}", base);
            let output = std::process::Command::new("git")
                .args(["diff", &base_ref, "HEAD", "--", file_path])
                .current_dir(worktree_path)
                .output()
                .map_err(|e| e.to_string())?;

            let result = String::from_utf8_lossy(&output.stdout).to_string();

            if result.is_empty() {
                // Try without origin/
                let output2 = std::process::Command::new("git")
                    .args(["diff", base, "HEAD", "--", file_path])
                    .current_dir(worktree_path)
                    .output()
                    .map_err(|e| e.to_string())?;
                return Ok(String::from_utf8_lossy(&output2.stdout).to_string());
            }

            Ok(result)
        }
    }
}

fn count_diff_lines(repo: &Repository, file_path: &str, _mode: &DiffMode) -> (u32, u32) {
    let worktree_path = repo.workdir().map(|p| p.to_string_lossy().to_string()).unwrap_or_default();
    let output = std::process::Command::new("git")
        .args(["diff", "HEAD", "--numstat", "--", file_path])
        .current_dir(&worktree_path)
        .output()
        .ok();

    if let Some(out) = output {
        let s = String::from_utf8_lossy(&out.stdout);
        let parts: Vec<&str> = s.split_whitespace().collect();
        if parts.len() >= 2 {
            let add = parts[0].parse().unwrap_or(0);
            let del = parts[1].parse().unwrap_or(0);
            return (add, del);
        }
    }
    (0, 0)
}

fn count_branch_diff_lines(repo: &Repository, file_path: &str, base: &str) -> (u32, u32) {
    let worktree_path = repo.workdir().map(|p| p.to_string_lossy().to_string()).unwrap_or_default();
    let base_ref = format!("origin/{}", base);
    let output = std::process::Command::new("git")
        .args(["diff", &base_ref, "HEAD", "--numstat", "--", file_path])
        .current_dir(&worktree_path)
        .output()
        .ok();

    if let Some(out) = output {
        let s = String::from_utf8_lossy(&out.stdout);
        let parts: Vec<&str> = s.split_whitespace().collect();
        if parts.len() >= 2 {
            let add = parts[0].parse().unwrap_or(0);
            let del = parts[1].parse().unwrap_or(0);
            return (add, del);
        }
    }
    (0, 0)
}

#[tauri::command]
pub fn get_branches(repo_path: String) -> Result<Vec<BranchInfo>, String> {
    let repo = Repository::open(&repo_path).map_err(|e| e.to_string())?;
    let branches = repo
        .branches(Some(git2::BranchType::Local))
        .map_err(|e| e.to_string())?;

    let mut result = Vec::new();
    for branch in branches.flatten() {
        let (branch, branch_type) = branch;
        let name = branch.name().ok().flatten().unwrap_or("").to_string();
        if name.is_empty() {
            continue;
        }
        let (sha, msg) = if let Ok(commit) = branch.get().peel_to_commit() {
            (
                commit.id().to_string()[..7].to_string(),
                commit.message().unwrap_or("").lines().next().unwrap_or("").to_string(),
            )
        } else {
            ("".to_string(), "".to_string())
        };

        result.push(BranchInfo {
            name,
            is_remote: branch_type == git2::BranchType::Remote,
            last_commit_sha: sha,
            last_commit_message: msg,
        });
    }
    Ok(result)
}

fn language_from_path(path: &str) -> String {
    let ext = path.rsplit('.').next().unwrap_or("");
    match ext {
        "ts" | "tsx" => "typescript",
        "js" | "jsx" => "javascript",
        "rs" => "rust",
        "py" => "python",
        "go" => "go",
        "json" => "json",
        "md" => "markdown",
        "css" => "css",
        "html" => "html",
        "toml" => "toml",
        "yaml" | "yml" => "yaml",
        "sh" => "shell",
        _ => "text",
    }
    .to_string()
}
