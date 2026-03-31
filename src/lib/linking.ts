import type { Worktree } from "@/types/git";
import type { SessionSummary, PlanSummary, LinkedSession, LinkedPlan } from "@/types/claude";

/**
 * Auto-links Claude sessions to worktrees using:
 * 1. CWD exact match (HIGH confidence) — session.cwd === worktree.path
 * 2. Branch match (MEDIUM confidence) — session.gitBranch === worktree.branch
 * 3. Manual overrides (MANUAL)
 *
 * Claude worktrees are at <repo>/.claude/worktrees/<name>/
 * with branch "worktree-<name>", so cwd match is highly reliable.
 */
export function computeLinkedSessions(
  worktree: Worktree,
  sessions: SessionSummary[],
  manualSessionLinks: Record<string, string[]>
): LinkedSession[] {
  const results: LinkedSession[] = [];
  const seen = new Set<string>();

  const manualIds = new Set(manualSessionLinks[worktree.path] ?? []);

  for (const session of sessions) {
    if (seen.has(session.sessionId)) continue;

    // Priority 1: CWD exact match
    if (session.cwd === worktree.path) {
      results.push({ ...session, confidence: "high" });
      seen.add(session.sessionId);
      continue;
    }

    // Priority 2: Branch match
    if (session.gitBranch && session.gitBranch === worktree.branch) {
      results.push({ ...session, confidence: "medium" });
      seen.add(session.sessionId);
      continue;
    }
  }

  // Priority 3: Manual links not already included
  for (const session of sessions) {
    if (seen.has(session.sessionId)) continue;
    if (manualIds.has(session.sessionId)) {
      results.push({ ...session, confidence: "manual" });
      seen.add(session.sessionId);
    }
  }

  // Sort: high confidence first, then by most recent
  results.sort((a, b) => {
    const order = { high: 0, medium: 1, manual: 2 };
    const confDiff = order[a.confidence] - order[b.confidence];
    if (confDiff !== 0) return confDiff;
    return b.startedAt - a.startedAt;
  });

  return results;
}

/**
 * Links plans to a worktree by matching plan slugs against
 * the slugs of sessions already linked to the worktree.
 */
export function computeLinkedPlans(
  worktree: Worktree,
  linkedSessions: LinkedSession[],
  plans: PlanSummary[],
  manualPlanLinks: Record<string, string[]>
): LinkedPlan[] {
  const results: LinkedPlan[] = [];
  const seen = new Set<string>();

  const sessionSlugs = new Set(
    linkedSessions.map((s) => s.slug).filter(Boolean) as string[]
  );
  const manualSlugs = new Set(manualPlanLinks[worktree.path] ?? []);

  for (const plan of plans) {
    if (seen.has(plan.slug)) continue;

    if (sessionSlugs.has(plan.slug)) {
      results.push({ ...plan, confidence: "auto" });
      seen.add(plan.slug);
      continue;
    }

    if (manualSlugs.has(plan.slug)) {
      results.push({ ...plan, confidence: "manual" });
      seen.add(plan.slug);
    }
  }

  results.sort((a, b) => b.modifiedAt - a.modifiedAt);
  return results;
}
