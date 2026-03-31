import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, X, ArrowLeft } from "lucide-react";
import { open } from "@tauri-apps/plugin-dialog";
import { useSettingsStore } from "@/store/settingsStore";
import type { ClaudeAccount } from "@/types/settings";
import { cn } from "@/lib/utils";

export default function Settings() {
  const navigate = useNavigate();
  const { settings, saveSettings } = useSettingsStore();
  const [local, setLocal] = useState({ ...settings });
  const [isSaving, setIsSaving] = useState(false);

  const save = async () => {
    setIsSaving(true);
    await saveSettings(local);
    setIsSaving(false);
    navigate("/");
  };

  const addClaudeDir = async () => {
    const selected = await open({ directory: true, title: "Select Claude Data Directory" });
    if (!selected) return;
    setLocal((s) => ({
      ...s,
      claudeDataDirs: [
        ...s.claudeDataDirs,
        { id: crypto.randomUUID(), label: "Account", dataDir: selected as string },
      ],
    }));
  };

  const addRootDir = async () => {
    const selected = await open({ directory: true, title: "Select Root Scan Directory" });
    if (!selected) return;
    setLocal((s) => ({ ...s, rootScanDirs: [...s.rootScanDirs, selected as string] }));
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div
        className="flex items-center gap-3 px-4 h-12 shrink-0"
        style={{
          background: "var(--color-bg-secondary)",
          borderBottom: "1px solid var(--color-border-default)",
          paddingLeft: "80px",
        }}
      >
        <button
          onClick={() => navigate("/")}
          className="flex items-center gap-1 text-sm"
          style={{ color: "var(--color-text-secondary)" }}
        >
          <ArrowLeft size={14} /> Back
        </button>
        <span className="font-semibold" style={{ color: "var(--color-text-primary)" }}>
          Settings
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-6 max-w-2xl">
        {/* Discovery Mode */}
        <Section title="Discovery Mode">
          <div className="flex flex-col gap-2">
            {(["claude-sessions", "root-dir"] as const).map((mode) => (
              <label
                key={mode}
                className={cn(
                  "flex items-center gap-3 p-3 rounded-md cursor-pointer border",
                  local.discoveryMode === mode
                    ? "border-[var(--color-accent-blue)]"
                    : "border-[var(--color-border-default)]"
                )}
                style={{ background: local.discoveryMode === mode ? "var(--color-accent-blue-subtle)" : "var(--color-bg-secondary)" }}
              >
                <input
                  type="radio"
                  checked={local.discoveryMode === mode}
                  onChange={() => setLocal((s) => ({ ...s, discoveryMode: mode }))}
                />
                <span className="text-sm" style={{ color: "var(--color-text-primary)" }}>
                  {mode === "claude-sessions" ? "Claude Session History" : "Root Directory Scan"}
                </span>
              </label>
            ))}
          </div>
        </Section>

        {/* Claude Data Dirs */}
        <Section title="Claude Data Directories">
          <div className="flex flex-col gap-2 mb-3">
            {local.claudeDataDirs.map((d) => (
              <DirRow
                key={d.id}
                item={d}
                onLabelChange={(label) =>
                  setLocal((s) => ({
                    ...s,
                    claudeDataDirs: s.claudeDataDirs.map((x) => (x.id === d.id ? { ...x, label } : x)),
                  }))
                }
                onRemove={() =>
                  setLocal((s) => ({ ...s, claudeDataDirs: s.claudeDataDirs.filter((x) => x.id !== d.id) }))
                }
              />
            ))}
          </div>
          <AddButton onClick={addClaudeDir} label="Add directory" />
        </Section>

        {/* Root Scan Dirs */}
        {local.discoveryMode === "root-dir" && (
          <Section title="Root Scan Directories">
            <div className="flex flex-col gap-2 mb-3">
              {local.rootScanDirs.map((dir) => (
                <div
                  key={dir}
                  className="flex items-center gap-2 p-2 rounded-md"
                  style={{ background: "var(--color-bg-secondary)" }}
                >
                  <span className="flex-1 text-xs truncate" style={{ color: "var(--color-text-primary)" }}>
                    {dir}
                  </span>
                  <button
                    onClick={() => setLocal((s) => ({ ...s, rootScanDirs: s.rootScanDirs.filter((d) => d !== dir) }))}
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
            <AddButton onClick={addRootDir} label="Add directory" />
          </Section>
        )}

        {/* General */}
        <Section title="General">
          <div className="flex flex-col gap-3">
            <FormField label="Default base branch">
              <input
                value={local.defaultBaseBranch}
                onChange={(e) => setLocal((s) => ({ ...s, defaultBaseBranch: e.target.value }))}
                className="px-2 py-1 rounded text-sm border"
                style={{
                  background: "var(--color-bg-overlay)",
                  borderColor: "var(--color-border-default)",
                  color: "var(--color-text-primary)",
                }}
              />
            </FormField>
          </div>
        </Section>

        {/* Save */}
        <div className="flex gap-2 mt-4">
          <button
            onClick={() => navigate("/")}
            className="px-4 py-2 rounded-md text-sm"
            style={{ color: "var(--color-text-secondary)" }}
          >
            Cancel
          </button>
          <button
            onClick={save}
            disabled={isSaving}
            className="px-4 py-2 rounded-md text-sm text-white font-medium disabled:opacity-60"
            style={{ background: "var(--color-accent-blue)" }}
          >
            {isSaving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-6">
      <h3 className="text-sm font-semibold mb-3" style={{ color: "var(--color-text-primary)" }}>
        {title}
      </h3>
      {children}
    </div>
  );
}

function DirRow({
  item,
  onLabelChange,
  onRemove,
}: {
  item: ClaudeAccount;
  onLabelChange: (label: string) => void;
  onRemove: () => void;
}) {
  return (
    <div
      className="flex items-center gap-2 p-2 rounded-md"
      style={{ background: "var(--color-bg-secondary)" }}
    >
      <input
        value={item.label}
        onChange={(e) => onLabelChange(e.target.value)}
        className="w-24 px-2 py-1 rounded text-xs border"
        style={{
          background: "var(--color-bg-overlay)",
          borderColor: "var(--color-border-default)",
          color: "var(--color-text-primary)",
        }}
      />
      <span className="flex-1 text-xs truncate" style={{ color: "var(--color-text-secondary)" }}>
        {item.dataDir}
      </span>
      <button onClick={onRemove} style={{ color: "var(--color-text-secondary)" }}>
        <X size={14} />
      </button>
    </div>
  );
}

function AddButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-2 px-3 py-1.5 rounded-md text-xs border"
      style={{ borderColor: "var(--color-border-default)", color: "var(--color-text-secondary)" }}
    >
      <Plus size={12} /> {label}
    </button>
  );
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
        {label}
      </span>
      {children}
    </div>
  );
}
