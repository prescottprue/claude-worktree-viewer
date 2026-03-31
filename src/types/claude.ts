export interface SessionSummary {
  sessionId: string;
  slug: string | null;
  cwd: string;
  gitBranch: string | null;
  startedAt: number;
  projectPath: string | null;
  claudeDataDir: string;
}

export type LinkConfidence = "high" | "medium" | "manual";

export interface LinkedSession extends SessionSummary {
  confidence: LinkConfidence;
}

export interface PlanSummary {
  slug: string;
  filePath: string;
  title: string;
  modifiedAt: number;
  claudeDataDir: string;
}

export interface LinkedPlan extends PlanSummary {
  confidence: "auto" | "manual";
}
