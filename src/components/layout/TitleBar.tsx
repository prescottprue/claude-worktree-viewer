import { Settings, RefreshCw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAppStore } from "@/store/appStore";
import { useRepoStore } from "@/store/repoStore";
import { useSettingsStore } from "@/store/settingsStore";
import { cn } from "@/lib/utils";

export default function TitleBar() {
  const navigate = useNavigate();
  const { activeRepoId, activeWorktreePath, setActiveRepo, setActiveWorktree } = useAppStore();
  const { repos, worktreesByRepo, loadWorktrees, loadRepos, isLoadingRepos } = useRepoStore();
  const { settings } = useSettingsStore();

  const activeRepo = repos.find((r) => r.id === activeRepoId) ?? null;
  const worktrees = activeRepo ? (worktreesByRepo[activeRepo.path] ?? []) : [];


  const handleRepoChange = async (repoId: string) => {
    const repo = repos.find((r) => r.id === repoId);
    if (!repo) return;
    setActiveRepo(repoId);
    await loadWorktrees(repo.path);
    // Auto-select first worktree
    const wts = useRepoStore.getState().worktreesByRepo[repo.path] ?? [];
    if (wts.length > 0) setActiveWorktree(wts[0].path);
  };

  const handleRefresh = async () => {
    await loadRepos(settings);
    if (activeRepo) await loadWorktrees(activeRepo.path);
  };

  return (
    <div
      className="flex items-center h-12 px-4 gap-3 shrink-0 select-none"
      style={{
        background: "var(--color-bg-secondary)",
        borderBottom: "1px solid var(--color-border-default)",
        // macOS traffic lights sit in ~75px
        paddingLeft: "80px",
        WebkitAppRegion: "drag",
      } as React.CSSProperties}
    >
      {/* Repo selector */}
      <div style={{ WebkitAppRegion: "no-drag" } as React.CSSProperties}>
        <Select
          value={activeRepoId ?? ""}
          onChange={handleRepoChange}
          placeholder="Select Repository"
          options={repos.map((r) => ({ value: r.id, label: r.name }))}
        />
      </div>

      <span style={{ color: "var(--color-border-default)" }}>/</span>

      {/* Worktree selector */}
      <div style={{ WebkitAppRegion: "no-drag" } as React.CSSProperties}>
        <Select
          value={activeWorktreePath ?? ""}
          onChange={setActiveWorktree}
          placeholder="Select Worktree"
          options={worktrees.map((w) => ({
            value: w.path,
            label: w.name,
            badge: w.isMain ? "main" : undefined,
          }))}
          disabled={!activeRepo}
        />
      </div>

      <div className="flex-1" />

      {/* Actions */}
      <div
        className="flex items-center gap-1"
        style={{ WebkitAppRegion: "no-drag" } as React.CSSProperties}
      >
        <IconButton onClick={handleRefresh} disabled={isLoadingRepos} title="Refresh">
          <RefreshCw size={14} className={cn(isLoadingRepos && "animate-spin")} />
        </IconButton>
        <IconButton onClick={() => navigate("/settings")} title="Settings">
          <Settings size={14} />
        </IconButton>
      </div>
    </div>
  );
}

function Select({
  value,
  onChange,
  placeholder,
  options,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  options: { value: string; label: string; badge?: string }[];
  disabled?: boolean;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      className="px-3 py-1 rounded-md text-sm border appearance-none cursor-pointer disabled:opacity-40"
      style={{
        background: "var(--color-bg-overlay)",
        borderColor: "var(--color-border-default)",
        color: "var(--color-text-primary)",
        minWidth: "160px",
      }}
    >
      {!value && <option value="">{placeholder}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
          {o.badge ? ` (${o.badge})` : ""}
        </option>
      ))}
    </select>
  );
}

function IconButton({
  children,
  onClick,
  disabled,
  title,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  title?: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className="p-1.5 rounded-md transition-colors disabled:opacity-40"
      style={{ color: "var(--color-text-secondary)" }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "var(--color-bg-overlay)")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
    >
      {children}
    </button>
  );
}
