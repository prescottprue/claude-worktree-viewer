import { create } from "zustand";

type ActiveTab = "branch-diff" | "changes" | "sessions";

interface AppState {
  activeRepoId: string | null;
  activeWorktreePath: string | null;
  activeTab: ActiveTab;
  selectedFilePath: string | null;
  activeSessionId: string | null;
  isSidebarCollapsed: boolean;

  setActiveRepo: (id: string | null) => void;
  setActiveWorktree: (path: string | null) => void;
  setActiveTab: (tab: ActiveTab) => void;
  setSelectedFile: (path: string | null) => void;
  setActiveSession: (id: string | null) => void;
  toggleSidebar: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  activeRepoId: null,
  activeWorktreePath: null,
  activeTab: "branch-diff",
  selectedFilePath: null,
  activeSessionId: null,
  isSidebarCollapsed: false,

  setActiveRepo: (id) => set({ activeRepoId: id, activeWorktreePath: null, selectedFilePath: null }),
  setActiveWorktree: (path) => set({ activeWorktreePath: path, selectedFilePath: null }),
  setActiveTab: (tab) => set({ activeTab: tab, selectedFilePath: null }),
  setSelectedFile: (path) => set({ selectedFilePath: path }),
  setActiveSession: (id) => set({ activeSessionId: id }),
  toggleSidebar: () => set((s) => ({ isSidebarCollapsed: !s.isSidebarCollapsed })),
}));
