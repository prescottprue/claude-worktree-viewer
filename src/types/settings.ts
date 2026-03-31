export interface ClaudeAccount {
  id: string;
  label: string;
  dataDir: string;
}

export type DiscoveryMode = "claude-sessions" | "root-dir";

export interface AppSettings {
  version: number;
  discoveryMode: DiscoveryMode;
  claudeDataDirs: ClaudeAccount[];
  rootScanDirs: string[];
  defaultBaseBranch: string;
  theme: "dark" | "light" | "system";
  onboardingComplete: boolean;
  manualSessionLinks: Record<string, string[]>;
  manualPlanLinks: Record<string, string[]>;
}

export const DEFAULT_SETTINGS: AppSettings = {
  version: 1,
  discoveryMode: "claude-sessions",
  claudeDataDirs: [],
  rootScanDirs: [],
  defaultBaseBranch: "main",
  theme: "dark",
  onboardingComplete: false,
  manualSessionLinks: {},
  manualPlanLinks: {},
};
