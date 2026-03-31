import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight, FolderSearch, GitBranch, Plus, X } from "lucide-react";
import { open } from "@tauri-apps/plugin-dialog";
import { useSettingsStore } from "@/store/settingsStore";
import type { DiscoveryMode, ClaudeAccount } from "@/types/settings";
import { cn } from "@/lib/utils";
import { getHomeDir } from "@/lib/tauri";

type Step = "mode" | "claude-data" | "root-dirs" | "confirm";

interface WizardState {
  discoveryMode: DiscoveryMode;
  claudeDataDirs: ClaudeAccount[];
  rootScanDirs: string[];
}

export default function Onboarding() {
  const navigate = useNavigate();
  const { saveSettings } = useSettingsStore();
  const [step, setStep] = useState<Step>("mode");
  const [homeDir, setHomeDir] = useState("~");
  const [wizard, setWizard] = useState<WizardState>({
    discoveryMode: "claude-sessions",
    claudeDataDirs: [],
    rootScanDirs: [],
  });

  useEffect(() => {
    getHomeDir().then((home) => {
      setHomeDir(home);
      // Auto-detect common Claude dirs
      const common = [`${home}/.claude-account2`, `${home}/.claude`];
      // We'll add them with "detected" label — backend will verify existence
      setWizard((w) => ({
        ...w,
        claudeDataDirs: common.map((dir, i) => ({
          id: `detected-${i}`,
          label: i === 0 ? "Primary" : "Secondary",
          dataDir: dir,
        })),
      }));
    });
  }, []);

  const addClaudeDir = async () => {
    const selected = await open({ directory: true, title: "Select Claude Data Directory" });
    if (!selected) return;
    const path = selected as string;
    setWizard((w) => ({
      ...w,
      claudeDataDirs: [
        ...w.claudeDataDirs,
        { id: crypto.randomUUID(), label: "Account", dataDir: path },
      ],
    }));
  };

  const addRootDir = async () => {
    const selected = await open({ directory: true, title: "Select Root Directory" });
    if (!selected) return;
    setWizard((w) => ({ ...w, rootScanDirs: [...w.rootScanDirs, selected as string] }));
  };

  const finish = async () => {
    await saveSettings({
      discoveryMode: wizard.discoveryMode,
      claudeDataDirs: wizard.claudeDataDirs,
      rootScanDirs: wizard.rootScanDirs,
      onboardingComplete: true,
    });
    navigate("/");
  };

  return (
    <div className="flex flex-col items-center justify-center h-full px-8" style={{ background: "var(--color-bg-primary)" }}>
      {/* Steps indicator */}
      <div className="flex items-center gap-2 mb-8">
        {(["mode", "claude-data", "confirm"] as Step[]).map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <div
              className={cn(
                "w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium",
                step === s
                  ? "text-white"
                  : i < ["mode", "claude-data", "confirm"].indexOf(step)
                  ? "text-white"
                  : "text-[var(--color-text-secondary)]"
              )}
              style={{
                background:
                  step === s
                    ? "var(--color-accent-blue)"
                    : i < ["mode", "claude-data", "confirm"].indexOf(step)
                    ? "var(--color-diff-add-text)"
                    : "var(--color-bg-overlay)",
              }}
            >
              {i + 1}
            </div>
            {i < 2 && <div className="w-8 h-px" style={{ background: "var(--color-border-default)" }} />}
          </div>
        ))}
      </div>

      <div className="w-full max-w-lg">
        {step === "mode" && (
          <ModeStep
            value={wizard.discoveryMode}
            onChange={(mode) => setWizard((w) => ({ ...w, discoveryMode: mode }))}
            onNext={() => setStep("claude-data")}
          />
        )}
        {step === "claude-data" && (
          <ClaudeDataStep
            dirs={wizard.claudeDataDirs}
            homeDir={homeDir}
            onAdd={addClaudeDir}
            onRemove={(id) =>
              setWizard((w) => ({ ...w, claudeDataDirs: w.claudeDataDirs.filter((d) => d.id !== id) }))
            }
            onLabelChange={(id, label) =>
              setWizard((w) => ({
                ...w,
                claudeDataDirs: w.claudeDataDirs.map((d) => (d.id === id ? { ...d, label } : d)),
              }))
            }
            onNext={() =>
              setStep(wizard.discoveryMode === "root-dir" ? "root-dirs" : "confirm")
            }
            onBack={() => setStep("mode")}
          />
        )}
        {step === "root-dirs" && (
          <RootDirStep
            dirs={wizard.rootScanDirs}
            onAdd={addRootDir}
            onRemove={(dir) =>
              setWizard((w) => ({ ...w, rootScanDirs: w.rootScanDirs.filter((d) => d !== dir) }))
            }
            onNext={() => setStep("confirm")}
            onBack={() => setStep("claude-data")}
          />
        )}
        {step === "confirm" && (
          <ConfirmStep wizard={wizard} onBack={() => setStep(wizard.discoveryMode === "root-dir" ? "root-dirs" : "claude-data")} onFinish={finish} />
        )}
      </div>
    </div>
  );
}

function ModeStep({
  value,
  onChange,
  onNext,
}: {
  value: DiscoveryMode;
  onChange: (m: DiscoveryMode) => void;
  onNext: () => void;
}) {
  return (
    <div>
      <h1 className="text-xl font-semibold mb-1" style={{ color: "var(--color-text-primary)" }}>
        Welcome to Worktree Viewer
      </h1>
      <p className="mb-6" style={{ color: "var(--color-text-secondary)" }}>
        How should we discover your git repositories?
      </p>
      <div className="flex flex-col gap-3 mb-8">
        <ModeCard
          icon={<GitBranch size={20} />}
          title="Claude Session History"
          description="Discover repos from your Claude session history. Best if you use claude --worktree."
          selected={value === "claude-sessions"}
          onClick={() => onChange("claude-sessions")}
        />
        <ModeCard
          icon={<FolderSearch size={20} />}
          title="Scan Root Directory"
          description="Scan a folder for all git repos that have Claude worktrees."
          selected={value === "root-dir"}
          onClick={() => onChange("root-dir")}
        />
      </div>
      <button
        onClick={onNext}
        className="flex items-center gap-2 px-4 py-2 rounded-md font-medium text-white"
        style={{ background: "var(--color-accent-blue)" }}
      >
        Continue <ChevronRight size={16} />
      </button>
    </div>
  );
}

function ModeCard({
  icon,
  title,
  description,
  selected,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-start gap-4 p-4 rounded-lg text-left border transition-colors w-full",
        selected ? "border-[var(--color-accent-blue)]" : "border-[var(--color-border-default)]"
      )}
      style={{
        background: selected ? "var(--color-accent-blue-subtle)" : "var(--color-bg-secondary)",
      }}
    >
      <div style={{ color: selected ? "var(--color-text-link)" : "var(--color-text-secondary)" }}>
        {icon}
      </div>
      <div>
        <div className="font-medium mb-1" style={{ color: "var(--color-text-primary)" }}>
          {title}
        </div>
        <div className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
          {description}
        </div>
      </div>
    </button>
  );
}

function ClaudeDataStep({
  dirs,
  homeDir,
  onAdd,
  onRemove,
  onLabelChange,
  onNext,
  onBack,
}: {
  dirs: ClaudeAccount[];
  homeDir: string;
  onAdd: () => void;
  onRemove: (id: string) => void;
  onLabelChange: (id: string, label: string) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  return (
    <div>
      <h2 className="text-lg font-semibold mb-1" style={{ color: "var(--color-text-primary)" }}>
        Claude Data Directories
      </h2>
      <p className="mb-4 text-xs" style={{ color: "var(--color-text-secondary)" }}>
        Where Claude Code stores sessions and plans. Usually{" "}
        <code className="px-1 rounded" style={{ background: "var(--color-bg-overlay)" }}>
          {homeDir}/.claude-account2
        </code>
      </p>

      <div className="flex flex-col gap-2 mb-4">
        {dirs.map((d) => (
          <div
            key={d.id}
            className="flex items-center gap-2 p-3 rounded-md"
            style={{ background: "var(--color-bg-secondary)" }}
          >
            <input
              value={d.label}
              onChange={(e) => onLabelChange(d.id, e.target.value)}
              className="w-24 px-2 py-1 rounded text-xs border"
              style={{
                background: "var(--color-bg-overlay)",
                borderColor: "var(--color-border-default)",
                color: "var(--color-text-primary)",
              }}
            />
            <span className="flex-1 text-xs truncate" style={{ color: "var(--color-text-secondary)" }}>
              {d.dataDir}
            </span>
            <button onClick={() => onRemove(d.id)} style={{ color: "var(--color-text-secondary)" }}>
              <X size={14} />
            </button>
          </div>
        ))}
      </div>

      <button
        onClick={onAdd}
        className="flex items-center gap-2 px-3 py-1.5 rounded-md text-xs mb-6 border"
        style={{
          borderColor: "var(--color-border-default)",
          color: "var(--color-text-secondary)",
        }}
      >
        <Plus size={14} /> Add directory
      </button>

      <div className="flex gap-2">
        <button
          onClick={onBack}
          className="px-4 py-2 rounded-md text-sm"
          style={{ color: "var(--color-text-secondary)" }}
        >
          Back
        </button>
        <button
          onClick={onNext}
          className="flex items-center gap-2 px-4 py-2 rounded-md font-medium text-sm text-white"
          style={{ background: "var(--color-accent-blue)" }}
        >
          Continue <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

function RootDirStep({
  dirs,
  onAdd,
  onRemove,
  onNext,
  onBack,
}: {
  dirs: string[];
  onAdd: () => void;
  onRemove: (dir: string) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  return (
    <div>
      <h2 className="text-lg font-semibold mb-1" style={{ color: "var(--color-text-primary)" }}>
        Root Scan Directories
      </h2>
      <p className="mb-4 text-xs" style={{ color: "var(--color-text-secondary)" }}>
        Folders to scan for git repos with Claude worktrees.
      </p>

      <div className="flex flex-col gap-2 mb-4">
        {dirs.map((dir) => (
          <div
            key={dir}
            className="flex items-center gap-2 p-3 rounded-md"
            style={{ background: "var(--color-bg-secondary)" }}
          >
            <span className="flex-1 text-xs truncate" style={{ color: "var(--color-text-primary)" }}>
              {dir}
            </span>
            <button onClick={() => onRemove(dir)} style={{ color: "var(--color-text-secondary)" }}>
              <X size={14} />
            </button>
          </div>
        ))}
        {dirs.length === 0 && (
          <p className="text-xs text-center py-4" style={{ color: "var(--color-text-secondary)" }}>
            No directories added yet
          </p>
        )}
      </div>

      <button
        onClick={onAdd}
        className="flex items-center gap-2 px-3 py-1.5 rounded-md text-xs mb-6 border"
        style={{ borderColor: "var(--color-border-default)", color: "var(--color-text-secondary)" }}
      >
        <Plus size={14} /> Add directory
      </button>

      <div className="flex gap-2">
        <button onClick={onBack} className="px-4 py-2 rounded-md text-sm" style={{ color: "var(--color-text-secondary)" }}>
          Back
        </button>
        <button
          onClick={onNext}
          className="flex items-center gap-2 px-4 py-2 rounded-md font-medium text-sm text-white"
          style={{ background: "var(--color-accent-blue)" }}
        >
          Continue <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

function ConfirmStep({
  wizard,
  onBack,
  onFinish,
}: {
  wizard: WizardState;
  onBack: () => void;
  onFinish: () => void;
}) {
  return (
    <div>
      <h2 className="text-lg font-semibold mb-1" style={{ color: "var(--color-text-primary)" }}>
        Ready to launch
      </h2>
      <p className="mb-6 text-xs" style={{ color: "var(--color-text-secondary)" }}>
        You can change any of these settings later.
      </p>

      <div className="rounded-lg p-4 mb-6 space-y-3" style={{ background: "var(--color-bg-secondary)" }}>
        <SummaryRow label="Discovery mode" value={wizard.discoveryMode === "claude-sessions" ? "Claude Sessions" : "Root Directory"} />
        <SummaryRow
          label="Claude data dirs"
          value={wizard.claudeDataDirs.length > 0 ? wizard.claudeDataDirs.map((d) => d.label).join(", ") : "None"}
        />
        {wizard.discoveryMode === "root-dir" && (
          <SummaryRow label="Scan dirs" value={wizard.rootScanDirs.length > 0 ? wizard.rootScanDirs.join(", ") : "None"} />
        )}
      </div>

      <div className="flex gap-2">
        <button onClick={onBack} className="px-4 py-2 rounded-md text-sm" style={{ color: "var(--color-text-secondary)" }}>
          Back
        </button>
        <button
          onClick={onFinish}
          className="px-4 py-2 rounded-md font-medium text-sm text-white"
          style={{ background: "var(--color-accent-blue)" }}
        >
          Launch App
        </button>
      </div>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-xs">
      <span style={{ color: "var(--color-text-secondary)" }}>{label}</span>
      <span style={{ color: "var(--color-text-primary)" }}>{value}</span>
    </div>
  );
}
