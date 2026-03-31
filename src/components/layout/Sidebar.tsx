import { Link2, FileText, ChevronDown, ChevronRight as ChevronRightIcon } from "lucide-react";
import { useState } from "react";
import { useAppStore } from "@/store/appStore";
import { useRepoStore } from "@/store/repoStore";
import { useClaudeStore } from "@/store/claudeStore";
import { cn, formatRelativeTime } from "@/lib/utils";
import type { Worktree } from "@/types/git";
import type { LinkedSession, LinkedPlan } from "@/types/claude";

export default function Sidebar() {
  const { activeRepoId, activeWorktreePath, setActiveWorktree } = useAppStore();
  const { repos, worktreesByRepo } = useRepoStore();
  const { linkedSessions, linkedPlans } = useClaudeStore();

  const activeRepo = repos.find((r) => r.id === activeRepoId) ?? null;
  const worktrees = activeRepo ? (worktreesByRepo[activeRepo.path] ?? []) : [];
  const sessions = activeWorktreePath ? (linkedSessions[activeWorktreePath] ?? []) : [];
  const plans = activeWorktreePath ? (linkedPlans[activeWorktreePath] ?? []) : [];

  return (
    <div
      className="flex flex-col h-full overflow-hidden shrink-0"
      style={{
        width: "240px",
        background: "var(--color-sidebar-bg)",
        borderRight: "1px solid var(--color-border-default)",
      }}
    >
      <SidebarSection title="Worktrees" count={worktrees.length}>
        {worktrees.length === 0 ? (
          <EmptyState text="No worktrees found" />
        ) : (
          worktrees.map((wt) => (
            <WorktreeItem
              key={wt.path}
              worktree={wt}
              isActive={wt.path === activeWorktreePath}
              onClick={() => setActiveWorktree(wt.path)}
            />
          ))
        )}
      </SidebarSection>

      <SidebarSection title="Sessions" count={sessions.length} collapsible>
        {sessions.length === 0 ? (
          <EmptyState text="No linked sessions" />
        ) : (
          sessions.map((s) => <SessionItem key={s.sessionId} session={s} />)
        )}
      </SidebarSection>

      <SidebarSection title="Plans" count={plans.length} collapsible>
        {plans.length === 0 ? (
          <EmptyState text="No linked plans" />
        ) : (
          plans.map((p) => <PlanItem key={p.slug} plan={p} />)
        )}
      </SidebarSection>
    </div>
  );
}

function SidebarSection({
  title,
  count,
  collapsible,
  children,
}: {
  title: string;
  count: number;
  collapsible?: boolean;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex flex-col min-h-0">
      <button
        onClick={() => collapsible && setCollapsed(!collapsed)}
        className={cn(
          "flex items-center justify-between px-3 py-2 text-xs font-semibold uppercase tracking-wider",
          collapsible && "cursor-pointer hover:opacity-80"
        )}
        style={{ color: "var(--color-text-secondary)" }}
        disabled={!collapsible}
      >
        <span>{title}</span>
        <div className="flex items-center gap-1">
          {count > 0 && (
            <span
              className="px-1.5 py-0.5 rounded-full text-xs"
              style={{ background: "var(--color-bg-overlay)", color: "var(--color-text-secondary)" }}
            >
              {count}
            </span>
          )}
          {collapsible && (collapsed ? <ChevronRightIcon size={12} /> : <ChevronDown size={12} />)}
        </div>
      </button>
      {!collapsed && <div className="flex flex-col overflow-y-auto min-h-0">{children}</div>}
    </div>
  );
}

function WorktreeItem({ worktree, isActive, onClick }: { worktree: Worktree; isActive: boolean; onClick: () => void }) {
  const total = worktree.statusSummary.staged + worktree.statusSummary.unstaged + worktree.statusSummary.untracked;

  return (
    <button
      onClick={onClick}
      className="flex items-center gap-2 px-3 py-2 text-left w-full transition-colors"
      style={{
        background: isActive ? "var(--color-sidebar-active-bg)" : "transparent",
        borderLeft: isActive ? "2px solid var(--color-sidebar-active)" : "2px solid transparent",
        color: isActive ? "var(--color-text-primary)" : "var(--color-text-secondary)",
      }}
    >
      <div className="flex-1 min-w-0">
        <div className="truncate text-sm font-medium">{worktree.name}</div>
        <div className="truncate text-xs opacity-70">{worktree.branch}</div>
      </div>
      {total > 0 && (
        <span
          className="shrink-0 px-1.5 py-0.5 rounded-full text-xs"
          style={{ background: "var(--color-accent-blue)", color: "white" }}
        >
          {total}
        </span>
      )}
    </button>
  );
}

function SessionItem({ session }: { session: LinkedSession }) {
  const confidenceColor: Record<string, string> = {
    high: "var(--color-diff-add-text)",
    medium: "var(--color-text-warning)",
    manual: "var(--color-text-secondary)",
  };

  return (
    <div className="flex items-start gap-2 px-3 py-2">
      <Link2 size={12} className="mt-0.5 shrink-0" style={{ color: "var(--color-text-secondary)" }} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-xs" style={{ color: "var(--color-text-primary)" }}>
            {session.slug ?? session.sessionId.slice(0, 8)}
          </span>
          <span
            className="shrink-0 px-1 py-0 rounded text-xs"
            style={{
              background: "var(--color-bg-overlay)",
              color: confidenceColor[session.confidence],
              fontSize: "10px",
            }}
          >
            {session.confidence}
          </span>
        </div>
        <div className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
          {formatRelativeTime(session.startedAt)}
        </div>
      </div>
    </div>
  );
}

function PlanItem({ plan }: { plan: LinkedPlan }) {
  return (
    <div className="flex items-start gap-2 px-3 py-2">
      <FileText size={12} className="mt-0.5 shrink-0" style={{ color: "var(--color-text-secondary)" }} />
      <div className="flex-1 min-w-0">
        <div className="truncate text-xs" style={{ color: "var(--color-text-primary)" }}>
          {plan.title || plan.slug}
        </div>
        <div className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
          {formatRelativeTime(plan.modifiedAt)}
        </div>
      </div>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="px-3 py-2 text-xs" style={{ color: "var(--color-text-secondary)" }}>
      {text}
    </div>
  );
}
