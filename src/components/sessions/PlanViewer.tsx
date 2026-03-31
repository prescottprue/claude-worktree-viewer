import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { getPlanContent } from "@/lib/tauri";
import type { LinkedPlan } from "@/types/claude";

export default function PlanViewer({ plan }: { plan: LinkedPlan }) {
  const [content, setContent] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setIsLoading(true);
    setError(null);
    getPlanContent(plan.filePath)
      .then((c) => setContent(c))
      .catch((e) => setError(String(e)))
      .finally(() => setIsLoading(false));
  }, [plan.filePath]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full text-xs" style={{ color: "var(--color-text-secondary)" }}>
        Loading plan...
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-full text-xs" style={{ color: "var(--color-text-danger)" }}>
        Failed to load plan: {error}
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="prose prose-invert max-w-none" style={{ color: "var(--color-text-primary)" }}>
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            h1: ({ children }) => (
              <h1 className="text-xl font-bold mb-4" style={{ color: "var(--color-text-primary)" }}>{children}</h1>
            ),
            h2: ({ children }) => (
              <h2 className="text-base font-semibold mt-6 mb-3" style={{ color: "var(--color-text-primary)" }}>{children}</h2>
            ),
            h3: ({ children }) => (
              <h3 className="text-sm font-semibold mt-4 mb-2" style={{ color: "var(--color-text-primary)" }}>{children}</h3>
            ),
            p: ({ children }) => (
              <p className="mb-3 text-sm leading-relaxed" style={{ color: "var(--color-text-primary)" }}>{children}</p>
            ),
            code: ({ children, className }) => {
              const isBlock = className?.includes("language-");
              return isBlock ? (
                <code
                  className="block p-3 rounded-md text-xs overflow-x-auto mb-3"
                  style={{
                    background: "var(--color-bg-secondary)",
                    color: "var(--color-text-primary)",
                    fontFamily: "var(--font-mono)",
                  }}
                >
                  {children}
                </code>
              ) : (
                <code
                  className="px-1 rounded text-xs"
                  style={{
                    background: "var(--color-bg-overlay)",
                    color: "var(--color-text-primary)",
                    fontFamily: "var(--font-mono)",
                  }}
                >
                  {children}
                </code>
              );
            },
            ul: ({ children }) => (
              <ul className="list-disc pl-5 mb-3 space-y-1 text-sm" style={{ color: "var(--color-text-primary)" }}>
                {children}
              </ul>
            ),
            ol: ({ children }) => (
              <ol className="list-decimal pl-5 mb-3 space-y-1 text-sm" style={{ color: "var(--color-text-primary)" }}>
                {children}
              </ol>
            ),
            blockquote: ({ children }) => (
              <blockquote
                className="pl-3 border-l-2 mb-3 text-sm italic"
                style={{ borderColor: "var(--color-accent-blue)", color: "var(--color-text-secondary)" }}
              >
                {children}
              </blockquote>
            ),
            a: ({ children, href }) => (
              <a href={href} style={{ color: "var(--color-text-link)" }}>
                {children}
              </a>
            ),
            hr: () => <hr style={{ borderColor: "var(--color-border-default)", margin: "16px 0" }} />,
          }}
        >
          {content ?? ""}
        </ReactMarkdown>
      </div>
    </div>
  );
}
