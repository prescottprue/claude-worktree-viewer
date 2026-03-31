import { useEffect } from "react";
import { useAppStore } from "@/store/appStore";
import { useDiffStore } from "@/store/diffStore";
import FileList from "./FileList";
import DiffViewer from "./DiffViewer";

export default function ChangesTab() {
  const { activeWorktreePath, selectedFilePath, setSelectedFile } = useAppStore();
  const { uncommittedFiles, activeFilePatch, isLoadingDiff, isLoadingPatch, loadUncommittedDiff, loadFilePatch, clearPatch } = useDiffStore();

  const files = activeWorktreePath ? (uncommittedFiles[activeWorktreePath] ?? []) : [];

  useEffect(() => {
    if (!activeWorktreePath) return;
    loadUncommittedDiff(activeWorktreePath);
    clearPatch();
    setSelectedFile(null);
  }, [activeWorktreePath]);

  useEffect(() => {
    if (!selectedFilePath || !activeWorktreePath) return;
    loadFilePatch(activeWorktreePath, selectedFilePath, { type: "Uncommitted" });
  }, [selectedFilePath]);

  if (!activeWorktreePath) {
    return (
      <div
        className="flex items-center justify-center h-full text-sm"
        style={{ color: "var(--color-text-secondary)" }}
      >
        Select a worktree to view changes
      </div>
    );
  }

  return (
    <div className="flex h-full">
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
          {files.length} uncommitted change{files.length !== 1 ? "s" : ""}
        </div>
        <FileList
          files={files}
          selectedPath={selectedFilePath}
          onSelect={setSelectedFile}
          isLoading={isLoadingDiff}
        />
      </div>
      <div className="flex-1 overflow-hidden">
        <DiffViewer patch={activeFilePatch} isLoading={isLoadingPatch} />
      </div>
    </div>
  );
}
