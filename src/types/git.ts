export interface StatusSummary {
  staged: number;
  unstaged: number;
  untracked: number;
}

export interface Worktree {
  path: string;
  name: string;
  branch: string;
  headSha: string;
  headMessage: string;
  statusSummary: StatusSummary;
  isMain: boolean;
}

export interface RepoSummary {
  id: string;
  name: string;
  path: string;
  worktreeCount: number;
}

export type FileStatus = "Added" | "Modified" | "Deleted" | "Renamed" | "Copied" | "Untracked";

export interface DiffFile {
  path: string;
  oldPath: string | null;
  status: FileStatus;
  additions: number;
  deletions: number;
}

export type DiffMode =
  | { type: "Uncommitted" }
  | { type: "BranchDiff"; base: string };

export interface FilePatch {
  path: string;
  oldContent: string | null;
  newContent: string | null;
  unifiedDiff: string;
  language: string;
}

export interface BranchInfo {
  name: string;
  isRemote: boolean;
  lastCommitSha: string;
  lastCommitMessage: string;
}
