import { invoke } from "@tauri-apps/api/core";
import type { AppSettings } from "@/types/settings";
import type { Worktree, RepoSummary, DiffFile, DiffMode, FilePatch, BranchInfo } from "@/types/git";
import type { SessionSummary, PlanSummary } from "@/types/claude";

// Settings
export const loadSettings = () => invoke<AppSettings>("load_settings");
export const saveSettings = (settings: AppSettings) => invoke<void>("save_settings", { settings });

// Git
export const getWorktrees = (repoPath: string) =>
  invoke<Worktree[]>("get_worktrees", { repoPath });

export const getUncommittedDiff = (worktreePath: string) =>
  invoke<DiffFile[]>("get_uncommitted_diff", { worktreePath });

export const getBranchDiff = (worktreePath: string, baseBranch: string) =>
  invoke<DiffFile[]>("get_branch_diff", { worktreePath, baseBranch });

export const getFilePatch = (worktreePath: string, filePath: string, mode: DiffMode) =>
  invoke<FilePatch>("get_file_patch", { worktreePath, filePath, mode });

export const getBranches = (repoPath: string) =>
  invoke<BranchInfo[]>("get_branches", { repoPath });

// Repo discovery
export const discoverReposFromClaude = (claudeDataDirs: string[]) =>
  invoke<RepoSummary[]>("discover_repos_from_claude", { claudeDataDirs });

export const discoverReposFromRoot = (rootDirs: string[]) =>
  invoke<RepoSummary[]>("discover_repos_from_root", { rootDirs });

// Claude sessions + plans
export const scanClaudeSessions = (claudeDataDir: string) =>
  invoke<SessionSummary[]>("scan_claude_sessions", { claudeDataDir });

export const scanPlans = (claudeDataDir: string) =>
  invoke<PlanSummary[]>("scan_plans", { claudeDataDir });

export const getPlanContent = (filePath: string) =>
  invoke<string>("get_plan_content", { filePath });

// FS watching
export const watchWorktrees = (repoPath: string) =>
  invoke<void>("watch_worktrees", { repoPath });

export const watchClaudeDir = (claudeDataDir: string) =>
  invoke<void>("watch_claude_dir", { claudeDataDir });

export const unwatchAll = () => invoke<void>("unwatch_all");

// Path utilities
export const getHomeDir = () => invoke<string>("get_home_dir");
