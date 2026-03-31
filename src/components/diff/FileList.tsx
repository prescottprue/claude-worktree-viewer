import { cn } from "@/lib/utils";
import type { DiffFile } from "@/types/git";

const STATUS_COLORS: Record<string, string> = {
  Added: "var(--color-diff-add-text)",
  Modified: "var(--color-text-warning)",
  Deleted: "var(--color-diff-del-text)",
  Renamed: "var(--color-text-link)",
  Copied: "var(--color-text-link)",
  Untracked: "var(--color-text-secondary)",
};

const STATUS_LETTER: Record<string, string> = {
  Added: "A",
  Modified: "M",
  Deleted: "D",
  Renamed: "R",
  Copied: "C",
  Untracked: "U",
};

export default function FileList({
  files,
  selectedPath,
  onSelect,
  isLoading,
}: {
  files: DiffFile[];
  selectedPath: string | null;
  onSelect: (path: string) => void;
  isLoading?: boolean;
}) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full text-xs" style={{ color: "var(--color-text-secondary)" }}>
        Loading...
      </div>
    );
  }

  if (files.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-xs" style={{ color: "var(--color-text-secondary)" }}>
        No changes
      </div>
    );
  }

  return (
    <div className="flex flex-col overflow-y-auto h-full">
      {files.map((file) => (
        <FileRow
          key={file.path}
          file={file}
          isSelected={file.path === selectedPath}
          onClick={() => onSelect(file.path)}
        />
      ))}
    </div>
  );
}

function FileRow({
  file,
  isSelected,
  onClick,
}: {
  file: DiffFile;
  isSelected: boolean;
  onClick: () => void;
}) {
  const color = STATUS_COLORS[file.status] ?? "var(--color-text-secondary)";
  const letter = STATUS_LETTER[file.status] ?? "?";
  const filename = file.path.split("/").pop() ?? file.path;
  const dir = file.path.includes("/") ? file.path.slice(0, file.path.lastIndexOf("/")) : "";

  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 px-3 py-1.5 text-left w-full transition-colors hover:opacity-90",
        isSelected && "opacity-100"
      )}
      style={{
        background: isSelected ? "var(--color-accent-blue-subtle)" : "transparent",
        borderLeft: isSelected ? "2px solid var(--color-accent-blue)" : "2px solid transparent",
      }}
    >
      {/* Status indicator */}
      <span className="shrink-0 text-xs font-bold w-3 text-center" style={{ color }}>
        {letter}
      </span>

      {/* Filename */}
      <div className="flex-1 min-w-0">
        <span className="text-xs" style={{ color: "var(--color-text-primary)" }}>
          {filename}
        </span>
        {dir && (
          <span className="ml-1 text-xs" style={{ color: "var(--color-text-secondary)" }}>
            {dir}
          </span>
        )}
      </div>

      {/* +/- counts */}
      <div className="flex items-center gap-1 shrink-0">
        {file.additions > 0 && (
          <span className="text-xs" style={{ color: "var(--color-diff-add-text)" }}>
            +{file.additions}
          </span>
        )}
        {file.deletions > 0 && (
          <span className="text-xs" style={{ color: "var(--color-diff-del-text)" }}>
            -{file.deletions}
          </span>
        )}
      </div>
    </button>
  );
}
