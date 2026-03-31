import { create } from "zustand";
import { loadSettings, saveSettings } from "@/lib/tauri";
import type { AppSettings } from "@/types/settings";
import { DEFAULT_SETTINGS } from "@/types/settings";

interface SettingsState {
  settings: AppSettings;
  isLoaded: boolean;
  isSaving: boolean;
  loadSettings: () => Promise<void>;
  saveSettings: (partial: Partial<AppSettings>) => Promise<void>;
  updateLocal: (partial: Partial<AppSettings>) => void;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  isLoaded: false,
  isSaving: false,

  loadSettings: async () => {
    try {
      const settings = await loadSettings();
      set({ settings, isLoaded: true });
    } catch {
      // First run — use defaults
      set({ settings: DEFAULT_SETTINGS, isLoaded: true });
    }
  },

  saveSettings: async (partial) => {
    const next = { ...get().settings, ...partial };
    set({ isSaving: true });
    try {
      await saveSettings(next);
      set({ settings: next });
    } finally {
      set({ isSaving: false });
    }
  },

  updateLocal: (partial) => {
    set((state) => ({ settings: { ...state.settings, ...partial } }));
  },
}));
