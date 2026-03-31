import { create } from "zustand";
import { discoverReposFromClaude, discoverReposFromRoot, getWorktrees } from "@/lib/tauri";
import type { RepoSummary, Worktree } from "@/types/git";
import type { AppSettings } from "@/types/settings";

interface RepoState {
  repos: RepoSummary[];
  worktreesByRepo: Record<string, Worktree[]>;
  isLoadingRepos: boolean;
  isLoadingWorktrees: boolean;
  error: string | null;

  loadRepos: (settings: AppSettings) => Promise<void>;
  loadWorktrees: (repoPath: string) => Promise<void>;
}

export const useRepoStore = create<RepoState>((set) => ({
  repos: [],
  worktreesByRepo: {},
  isLoadingRepos: false,
  isLoadingWorktrees: false,
  error: null,

  loadRepos: async (settings) => {
    set({ isLoadingRepos: true, error: null });
    try {
      let repos: RepoSummary[] = [];
      const dirs = settings.claudeDataDirs.map((a) => a.dataDir);

      if (settings.discoveryMode === "claude-sessions" && dirs.length > 0) {
        repos = await discoverReposFromClaude(dirs);
      } else if (settings.discoveryMode === "root-dir" && settings.rootScanDirs.length > 0) {
        repos = await discoverReposFromRoot(settings.rootScanDirs);
      }

      // Also try Claude discovery as fallback for linking even in root-dir mode
      if (settings.discoveryMode === "root-dir" && dirs.length > 0) {
        const claudeRepos = await discoverReposFromClaude(dirs);
        const existing = new Set(repos.map((r) => r.path));
        for (const r of claudeRepos) {
          if (!existing.has(r.path)) repos.push(r);
        }
      }

      set({ repos });
    } catch (e) {
      set({ error: String(e) });
    } finally {
      set({ isLoadingRepos: false });
    }
  },

  loadWorktrees: async (repoPath) => {
    set({ isLoadingWorktrees: true });
    try {
      const worktrees = await getWorktrees(repoPath);
      set((state) => ({
        worktreesByRepo: { ...state.worktreesByRepo, [repoPath]: worktrees },
      }));
    } catch (e) {
      console.error("loadWorktrees failed:", e);
    } finally {
      set({ isLoadingWorktrees: false });
    }
  },

  // Convenience: get worktrees for a repo, refreshing if needed
}));

// Selectors
export const selectWorktreesForRepo = (repoPath: string) => (state: RepoState) =>
  state.worktreesByRepo[repoPath] ?? [];

export const selectActiveRepo = (repoId: string | null) => (state: RepoState) =>
  state.repos.find((r) => r.id === repoId) ?? null;
