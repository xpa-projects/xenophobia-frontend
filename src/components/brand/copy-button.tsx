"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { useHydrated } from "@/hooks/use-hydrated";

/** How long 「已複製」 stays, so the next copy is seen too. */
const COPIED_MS = 2000;

/**
 * Copies `value`. Not in the server's page, where it could not work without JavaScript; when the browser refuses
 * the clipboard, the value is shown to be selected by hand. `context` is read after the label (「進站通過（阿明）」),
 * for a row of buttons that would otherwise share a name.
 */
export function CopyButton({ value, label, context }: { value: string; label: string; context?: string }) {
  const hydrated = useHydrated();
  const [result, setResult] = useState<"copied" | "refused" | null>(null);
  useEffect(() => {
    if (result !== "copied") return;
    const timer = setTimeout(() => setResult(null), COPIED_MS);
    return () => clearTimeout(timer);
  }, [result]);
  if (!hydrated) return null;

  async function copy() {
    try {
      // Missing altogether outside HTTPS, so it fails the same way as a refusal.
      await navigator.clipboard.writeText(value);
      setResult("copied");
    } catch {
      setResult("refused");
    }
  }

  const Icon = result === "copied" ? Check : Copy;
  return (
    <>
      <button
        type="button"
        onClick={copy}
        className="inline-flex min-h-11 items-center gap-2 rounded-sm border border-line px-3 py-2 text-caption text-ink hover:border-line-strong focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <Icon aria-hidden="true" className="size-4" />
        {label}
        {context && <span className="sr-only">（{context}）</span>}
      </button>
      <span role="status" className="text-caption text-ink-secondary empty:hidden">
        {result === "copied" && "已複製"}
        {result === "refused" && (
          <>
            瀏覽器不允許複製，請自行選取：
            <span className="font-mono text-body text-ink select-all [overflow-wrap:anywhere]">{value}</span>
          </>
        )}
      </span>
    </>
  );
}
