import { useState } from "react";
import { useAppStore } from "@/store/appStore";
import { useClaudeStore } from "@/store/claudeStore";
import { formatRelativeTime } from "@/lib/utils";
import PlanViewer from "./PlanViewer";
import type { LinkedSession, LinkedPlan } from "@/types/claude";

export default function SessionsTab() {
  const { activeWorktreePath } = useAppStore();
  const { linkedSessions, linkedPlans } = useClaudeStore();
  const [activePlan, setActivePlan] = useState<LinkedPlan | null>(null);

  const sessions = activeWorktreePath ? (linkedSessions[activeWorktreePath] ?? []) : [];
  const plans = activeWorktreePath ? (linkedPlans[activeWorktreePath] ?? []) : [];

  if (!activeWorktreePath) {
    return (
      <div className="flex items-center justify-center h-full text-sm" style={{ color: "var(--color-text-secondary)" }}>
        Select a worktree to view its sessions
      </div>
    );
  }

  if (activePlan) {
    return (
      <div className="flex flex-col h-full">
        <div
          className="flex items-center gap-2 px-4 py-2 border-b text-xs cursor-pointer hover:opacity-80"
          style={{ borderColor: "var(--color-border-default)", color: "var(--color-text-link)" }}
          onClick={() => setActivePlan(null)}
        >
          ← Back to sessions
        </div>
        <PlanViewer plan={activePlan} />
      </div>
    );
  }

  return (
    <div className="flex h-full overflow-hidden">
      {/* Sessions list */}
      <div
        className="flex flex-col overflow-y-auto"
        style={{
          width: "320px",
          borderRight: "1px solid var(--color-border-default)",
        }}
      >
        <SectionHeader title="Linked Sessions" count={sessions.length} />
        {sessions.length === 0 ? (
          <EmptyMsg text="No sessions linked to this worktree" />
        ) : (
          sessions.map((s) => <SessionCard key={s.sessionId} session={s} />)
        )}

        <SectionHeader title="Linked Plans" count={plans.length} />
        {plans.length === 0 ? (
          <EmptyMsg text="No plans linked to this worktree" />
        ) : (
          plans.map((p) => (
            <PlanCard key={p.slug} plan={p} onClick={() => setActivePlan(p)} />
          ))
        )}
      </div>

      {/* Detail / empty */}
      <div
        className="flex-1 flex items-center justify-center text-xs"
        style={{ color: "var(--color-text-secondary)" }}
      >
        Select a plan to view its contents
      </div>
    </div>
  );
}

function SectionHeader({ title, count }: { title: string; count: number }) {
  return (
    <div
      className="px-4 py-2 text-xs font-semibold uppercase tracking-wider flex items-center justify-between sticky top-0"
      style={{
        background: "var(--color-bg-secondary)",
        color: "var(--color-text-secondary)",
        borderBottom: "1px solid var(--color-border-muted)",
      }}
    >
      {title}
      <span
        className="px-1.5 py-0.5 rounded-full text-xs"
        style={{ background: "var(--color-bg-overlay)" }}
      >
        {count}
      </span>
    </div>
  );
}

function SessionCard({ session }: { session: LinkedSession }) {
  const confidenceBadge: Record<string, { bg: string; color: string }> = {
    high: { bg: "var(--color-diff-add-bg)", color: "var(--color-diff-add-text)" },
    medium: { bg: "rgba(198,144,38,0.15)", color: "var(--color-text-warning)" },
    manual: { bg: "var(--color-bg-overlay)", color: "var(--color-text-secondary)" },
  };
  const badge = confidenceBadge[session.confidence];

  return (
    <div
      className="px-4 py-3 border-b"
      style={{ borderColor: "var(--color-border-muted)" }}
    >
      <div className="flex items-center gap-2 mb-1">
        <span className="text-sm font-medium truncate" style={{ color: "var(--color-text-primary)" }}>
          {session.slug ?? session.sessionId.slice(0, 12)}
        </span>
        <span
          className="shrink-0 px-1.5 py-0.5 rounded text-xs"
          style={{ background: badge.bg, color: badge.color, fontSize: "10px" }}
        >
          {session.confidence}
        </span>
      </div>
      <div className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
        {formatRelativeTime(session.startedAt)} · {session.gitBranch ?? "unknown branch"}
      </div>
      <div className="text-xs mt-0.5 truncate" style={{ color: "var(--color-text-secondary)" }}>
        {session.cwd}
      </div>
    </div>
  );
}

function PlanCard({ plan, onClick }: { plan: LinkedPlan; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="px-4 py-3 border-b text-left w-full hover:opacity-80 transition-opacity"
      style={{ borderColor: "var(--color-border-muted)" }}
    >
      <div className="text-sm font-medium truncate" style={{ color: "var(--color-text-link)" }}>
        {plan.title || plan.slug}
      </div>
      <div className="text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>
        {formatRelativeTime(plan.modifiedAt)} · {plan.confidence === "auto" ? "auto-linked" : "manual"}
      </div>
    </button>
  );
}

function EmptyMsg({ text }: { text: string }) {
  return (
    <div className="px-4 py-3 text-xs" style={{ color: "var(--color-text-secondary)" }}>
      {text}
    </div>
  );
}
