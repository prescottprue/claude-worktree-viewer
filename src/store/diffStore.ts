import { create } from "zustand";
import { getUncommittedDiff, getBranchDiff, getFilePatch } from "@/lib/tauri";
import type { DiffFile, FilePatch, DiffMode } from "@/types/git";

interface DiffState {
  uncommittedFiles: Record<string, DiffFile[]>;
  branchDiffFiles: Record<string, DiffFile[]>;
  activeFilePatch: FilePatch | null;
  isLoadingDiff: boolean;
  isLoadingPatch: boolean;

  loadUncommittedDiff: (worktreePath: string) => Promise<void>;
  loadBranchDiff: (worktreePath: string, baseBranch: string) => Promise<void>;
  loadFilePatch: (worktreePath: string, filePath: string, mode: DiffMode) => Promise<void>;
  clearPatch: () => void;
}

export const useDiffStore = create<DiffState>((set) => ({
  uncommittedFiles: {},
  branchDiffFiles: {},
  activeFilePatch: null,
  isLoadingDiff: false,
  isLoadingPatch: false,

  loadUncommittedDiff: async (worktreePath) => {
    set({ isLoadingDiff: true });
    try {
      const files = await getUncommittedDiff(worktreePath);
      set((state) => ({
        uncommittedFiles: { ...state.uncommittedFiles, [worktreePath]: files },
      }));
    } catch (e) {
      console.error("loadUncommittedDiff failed:", e);
    } finally {
      set({ isLoadingDiff: false });
    }
  },

  loadBranchDiff: async (worktreePath, baseBranch) => {
    set({ isLoadingDiff: true });
    const key = `${worktreePath}::${baseBranch}`;
    try {
      const files = await getBranchDiff(worktreePath, baseBranch);
      set((state) => ({
        branchDiffFiles: { ...state.branchDiffFiles, [key]: files },
      }));
    } catch (e) {
      console.error("loadBranchDiff failed:", e);
    } finally {
      set({ isLoadingDiff: false });
    }
  },

  loadFilePatch: async (worktreePath, filePath, mode) => {
    set({ isLoadingPatch: true, activeFilePatch: null });
    try {
      const patch = await getFilePatch(worktreePath, filePath, mode);
      set({ activeFilePatch: patch });
    } catch (e) {
      console.error("loadFilePatch failed:", e);
    } finally {
      set({ isLoadingPatch: false });
    }
  },

  clearPatch: () => set({ activeFilePatch: null }),
}));
