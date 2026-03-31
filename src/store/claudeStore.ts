import { create } from "zustand";
import { scanClaudeSessions, scanPlans } from "@/lib/tauri";
import { computeLinkedSessions, computeLinkedPlans } from "@/lib/linking";
import type { SessionSummary, PlanSummary, LinkedSession, LinkedPlan } from "@/types/claude";
import type { Worktree } from "@/types/git";

interface ClaudeState {
  sessions: SessionSummary[];
  plans: PlanSummary[];
  linkedSessions: Record<string, LinkedSession[]>;
  linkedPlans: Record<string, LinkedPlan[]>;
  isLoadingSessions: boolean;
  isLoadingPlans: boolean;

  loadSessions: (claudeDataDir: string) => Promise<void>;
  loadPlans: (claudeDataDir: string) => Promise<void>;
  computeLinks: (
    worktrees: Worktree[],
    manualSessionLinks: Record<string, string[]>,
    manualPlanLinks: Record<string, string[]>
  ) => void;
  addManualSessionLink: (
    worktreePath: string,
    sessionId: string,
    manualSessionLinks: Record<string, string[]>,
    worktrees: Worktree[],
    manualPlanLinks: Record<string, string[]>
  ) => void;
  addManualPlanLink: (
    worktreePath: string,
    slug: string,
    manualPlanLinks: Record<string, string[]>,
    worktrees: Worktree[],
    manualSessionLinks: Record<string, string[]>
  ) => void;
}

export const useClaudeStore = create<ClaudeState>((set, get) => ({
  sessions: [],
  plans: [],
  linkedSessions: {},
  linkedPlans: {},
  isLoadingSessions: false,
  isLoadingPlans: false,

  loadSessions: async (claudeDataDir) => {
    set({ isLoadingSessions: true });
    try {
      const newSessions = await scanClaudeSessions(claudeDataDir);
      set((state) => {
        // Merge: remove old sessions from this dir, add new ones
        const existing = state.sessions.filter((s) => s.claudeDataDir !== claudeDataDir);
        return { sessions: [...existing, ...newSessions] };
      });
    } catch (e) {
      console.error("loadSessions failed:", e);
    } finally {
      set({ isLoadingSessions: false });
    }
  },

  loadPlans: async (claudeDataDir) => {
    set({ isLoadingPlans: true });
    try {
      const newPlans = await scanPlans(claudeDataDir);
      set((state) => {
        const existing = state.plans.filter((p) => p.claudeDataDir !== claudeDataDir);
        return { plans: [...existing, ...newPlans] };
      });
    } catch (e) {
      console.error("loadPlans failed:", e);
    } finally {
      set({ isLoadingPlans: false });
    }
  },

  computeLinks: (worktrees, manualSessionLinks, manualPlanLinks) => {
    const { sessions, plans } = get();
    const linkedSessions: Record<string, LinkedSession[]> = {};
    const linkedPlans: Record<string, LinkedPlan[]> = {};

    for (const wt of worktrees) {
      linkedSessions[wt.path] = computeLinkedSessions(wt, sessions, manualSessionLinks);
      linkedPlans[wt.path] = computeLinkedPlans(
        wt,
        linkedSessions[wt.path],
        plans,
        manualPlanLinks
      );
    }

    set({ linkedSessions, linkedPlans });
  },

  addManualSessionLink: (worktreePath, sessionId, manualSessionLinks, worktrees, manualPlanLinks) => {
    const updated = { ...manualSessionLinks };
    if (!updated[worktreePath]) updated[worktreePath] = [];
    if (!updated[worktreePath].includes(sessionId)) {
      updated[worktreePath] = [...updated[worktreePath], sessionId];
    }
    get().computeLinks(worktrees, updated, manualPlanLinks);
  },

  addManualPlanLink: (worktreePath, slug, manualPlanLinks, worktrees, manualSessionLinks) => {
    const updated = { ...manualPlanLinks };
    if (!updated[worktreePath]) updated[worktreePath] = [];
    if (!updated[worktreePath].includes(slug)) {
      updated[worktreePath] = [...updated[worktreePath], slug];
    }
    get().computeLinks(worktrees, manualSessionLinks, updated);
  },
}));
