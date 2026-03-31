import { useEffect, useRef } from "react";
import type { FilePatch } from "@/types/git";

// Lightweight unified diff renderer — avoids heavy Monaco for initial load
// Renders colored +/- lines with hunk headers
export default function DiffViewer({
  patch,
  isLoading,
}: {
  patch: FilePatch | null;
  isLoading: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = 0;
    }
  }, [patch]);

  if (isLoading) {
    return (
      <div
        className="flex items-center justify-center h-full text-xs"
        style={{ color: "var(--color-text-secondary)" }}
      >
        Loading diff...
      </div>
    );
  }

  if (!patch) {
    return (
      <div
        className="flex items-center justify-center h-full text-xs"
        style={{ color: "var(--color-text-secondary)" }}
      >
        Select a file to view its diff
      </div>
    );
  }

  if (!patch.unifiedDiff) {
    return (
      <div
        className="flex items-center justify-center h-full text-xs"
        style={{ color: "var(--color-text-secondary)" }}
      >
        No diff available
      </div>
    );
  }

  const lines = patch.unifiedDiff.split("\n");

  return (
    <div
      ref={containerRef}
      className="overflow-auto h-full"
      style={{ background: "var(--color-bg-primary)" }}
    >
      <div
        className="px-4 py-2 text-xs border-b sticky top-0"
        style={{
          borderColor: "var(--color-border-default)",
          background: "var(--color-bg-secondary)",
          color: "var(--color-text-secondary)",
          fontFamily: "var(--font-mono)",
        }}
      >
        {patch.path}
      </div>
      <pre
        className="text-xs overflow-x-auto"
        style={{ fontFamily: "var(--font-mono)", lineHeight: "1.6" }}
      >
        {lines.map((line, i) => (
          <DiffLine key={i} line={line} />
        ))}
      </pre>
    </div>
  );
}

function DiffLine({ line }: { line: string }) {
  if (line.startsWith("@@")) {
    return (
      <div
        className="px-4"
        style={{ background: "var(--color-diff-hunk)", color: "var(--color-text-link)" }}
      >
        {line}
      </div>
    );
  }
  if (line.startsWith("+") && !line.startsWith("+++")) {
    return (
      <div
        className="px-4"
        style={{ background: "var(--color-diff-add-bg)", color: "var(--color-diff-add-text)" }}
      >
        {line}
      </div>
    );
  }
  if (line.startsWith("-") && !line.startsWith("---")) {
    return (
      <div
        className="px-4"
        style={{ background: "var(--color-diff-del-bg)", color: "var(--color-diff-del-text)" }}
      >
        {line}
      </div>
    );
  }
  if (line.startsWith("diff ") || line.startsWith("index ") || line.startsWith("---") || line.startsWith("+++")) {
    return (
      <div className="px-4" style={{ color: "var(--color-text-secondary)" }}>
        {line}
      </div>
    );
  }
  return (
    <div className="px-4" style={{ color: "var(--color-text-primary)" }}>
      {line || "\u00a0"}
    </div>
  );
}
