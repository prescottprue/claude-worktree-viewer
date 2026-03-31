import { useEffect } from "react";
import { useAppStore } from "@/store/appStore";
import { useRepoStore } from "@/store/repoStore";
import { useDiffStore } from "@/store/diffStore";
import { useSettingsStore } from "@/store/settingsStore";
import FileList from "./FileList";
import DiffViewer from "./DiffViewer";

export default function BranchDiffTab() {
  const { activeWorktreePath, activeRepoId, selectedFilePath, setSelectedFile } = useAppStore();
  const { repos, worktreesByRepo } = useRepoStore();
  const { branchDiffFiles, activeFilePatch, isLoadingDiff, isLoadingPatch, loadBranchDiff, loadFilePatch, clearPatch } = useDiffStore();
  const { settings } = useSettingsStore();

  const activeRepo = repos.find((r) => r.id === activeRepoId) ?? null;
  const worktrees = activeRepo ? (worktreesByRepo[activeRepo.path] ?? []) : [];
  const activeWorktree = worktrees.find((w) => w.path === activeWorktreePath) ?? null;
  const baseBranch = settings.defaultBaseBranch;
  const diffKey = activeWorktreePath ? `${activeWorktreePath}::${baseBranch}` : null;
  const files = diffKey ? (branchDiffFiles[diffKey] ?? []) : [];

  useEffect(() => {
    if (!activeWorktreePath) return;
    loadBranchDiff(activeWorktreePath, baseBranch);
    clearPatch();
    setSelectedFile(null);
  }, [activeWorktreePath, baseBranch]);

  useEffect(() => {
    if (!selectedFilePath || !activeWorktreePath) return;
    loadFilePatch(activeWorktreePath, selectedFilePath, {
      type: "BranchDiff",
      base: baseBranch,
    });
  }, [selectedFilePath]);

  if (!activeWorktree) {
    return (
      <div
        className="flex items-center justify-center h-full text-sm"
        style={{ color: "var(--color-text-secondary)" }}
      >
        Select a worktree to view its diff
      </div>
    );
  }

  return (
    <div className="flex h-full">
      {/* File list */}
      <div
        className="flex flex-col shrink-0 overflow-hidden"
        style={{
          width: "280px",
          borderRight: "1px solid var(--color-border-default)",
        }}
      >
        <div
          className="px-3 py-2 text-xs border-b"
          style={{
            borderColor: "var(--color-border-default)",
            color: "var(--color-text-secondary)",
            background: "var(--color-bg-secondary)",
          }}
        >
          {files.length} changed file{files.length !== 1 ? "s" : ""} vs{" "}
          <span style={{ color: "var(--color-text-primary)" }}>{baseBranch}</span>
        </div>
        <FileList
          files={files}
          selectedPath={selectedFilePath}
          onSelect={setSelectedFile}
          isLoading={isLoadingDiff}
        />
      </div>

      {/* Diff viewer */}
      <div className="flex-1 overflow-hidden">
        <DiffViewer patch={activeFilePatch} isLoading={isLoadingPatch} />
      </div>
    </div>
  );
}
