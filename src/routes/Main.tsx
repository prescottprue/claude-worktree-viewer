import { useEffect } from "react";
import { listen } from "@tauri-apps/api/event";
import { useAppStore } from "@/store/appStore";
import { useRepoStore } from "@/store/repoStore";
import { useClaudeStore } from "@/store/claudeStore";
import { useSettingsStore } from "@/store/settingsStore";
import { watchWorktrees, watchClaudeDir } from "@/lib/tauri";
import TitleBar from "@/components/layout/TitleBar";
import Sidebar from "@/components/layout/Sidebar";
import BranchDiffTab from "@/components/diff/BranchDiffTab";
import ChangesTab from "@/components/diff/ChangesTab";
import SessionsTab from "@/components/sessions/SessionsTab";

export default function Main() {
  const { activeTab, setActiveTab, activeRepoId, activeWorktreePath } = useAppStore();
  const { repos, loadRepos, loadWorktrees, worktreesByRepo } = useRepoStore();
  const { loadSessions, loadPlans, computeLinks } = useClaudeStore();
  const { settings } = useSettingsStore();

  // Initial data load
  useEffect(() => {
    loadRepos(settings).then(async () => {
      const { repos } = useRepoStore.getState();
      if (repos.length > 0) {
        const firstRepo = repos[0];
        useAppStore.getState().setActiveRepo(firstRepo.id);
        await loadWorktrees(firstRepo.path);
        const worktrees = useRepoStore.getState().worktreesByRepo[firstRepo.path] ?? [];
        if (worktrees.length > 0) {
          useAppStore.getState().setActiveWorktree(worktrees[0].path);
        }
      }
    });

    // Load Claude sessions + plans for all configured dirs
    for (const account of settings.claudeDataDirs) {
      loadSessions(account.dataDir);
      loadPlans(account.dataDir);
    }
  }, []);

  // Recompute links when worktrees or sessions change
  useEffect(() => {
    if (!activeRepoId) return;
    const repo = repos.find((r) => r.id === activeRepoId);
    if (!repo) return;
    const worktrees = worktreesByRepo[repo.path] ?? [];
    computeLinks(worktrees, settings.manualSessionLinks, settings.manualPlanLinks);
  }, [activeRepoId, worktreesByRepo, activeWorktreePath]);

  // FS watch setup
  useEffect(() => {
    if (!activeRepoId) return;
    const repo = repos.find((r) => r.id === activeRepoId);
    if (!repo) return;
    watchWorktrees(repo.path).catch(console.error);
  }, [activeRepoId]);

  useEffect(() => {
    for (const account of settings.claudeDataDirs) {
      watchClaudeDir(account.dataDir).catch(console.error);
    }
  }, [settings.claudeDataDirs]);

  // Listen for FS events
  useEffect(() => {
    const unlistenWorktrees = listen<string>("worktrees-changed", async (event) => {
      await loadWorktrees(event.payload);
    });
    const unlistenSessions = listen<string>("sessions-changed", async (event) => {
      await loadSessions(event.payload);
    });
    return () => {
      unlistenWorktrees.then((u) => u());
      unlistenSessions.then((u) => u());
    };
  }, []);

  const tabs: { id: typeof activeTab; label: string }[] = [
    { id: "branch-diff", label: "Branch Diff" },
    { id: "changes", label: "Changes" },
    { id: "sessions", label: "Sessions" },
  ];

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <TitleBar />

      <div className="flex flex-1 overflow-hidden">
        <Sidebar />

        <div className="flex flex-col flex-1 overflow-hidden">
          {/* Tab bar */}
          <div
            className="flex items-center gap-0 px-4 shrink-0"
            style={{
              background: "var(--color-bg-secondary)",
              borderBottom: "1px solid var(--color-border-default)",
              height: "36px",
            }}
          >
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className="px-4 h-full text-sm relative transition-colors"
                style={{
                  color: activeTab === tab.id ? "var(--color-text-primary)" : "var(--color-text-secondary)",
                  borderBottom: activeTab === tab.id ? "2px solid var(--color-accent-blue)" : "2px solid transparent",
                  marginBottom: "-1px",
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="flex-1 overflow-hidden" style={{ background: "var(--color-bg-primary)" }}>
            {activeTab === "branch-diff" && <BranchDiffTab />}
            {activeTab === "changes" && <ChangesTab />}
            {activeTab === "sessions" && <SessionsTab />}
          </div>
        </div>
      </div>
    </div>
  );
}
