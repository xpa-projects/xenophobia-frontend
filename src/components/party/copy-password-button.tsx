"use client";

import { Copy } from "lucide-react";
import { useState } from "react";
import { useHydrated } from "@/hooks/use-hydrated";

/**
 * Copies the password, which is never written on the page (spec party-attendee-note 派對頁的活動訊息區塊):
 * only when the browser refuses the clipboard is it shown, to be selected by hand.
 */
export function CopyPasswordButton({ password }: { password: string }) {
  const hydrated = useHydrated();
  const [result, setResult] = useState<"copied" | "refused" | null>(null);
  if (!hydrated) return null;

  async function copy() {
    try {
      // Missing altogether outside HTTPS, so it fails the same way as a refusal.
      await navigator.clipboard.writeText(password);
      setResult("copied");
    } catch {
      setResult("refused");
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={copy}
        className="inline-flex items-center gap-2 rounded-sm border border-line px-3 py-2 text-caption text-ink hover:border-line-strong"
      >
        <Copy aria-hidden="true" className="size-4" />
        複製密碼
      </button>
      <span role="status" className="text-caption text-ink-secondary">
        {result === "copied" && "已複製"}
        {result === "refused" && (
          <>
            瀏覽器不允許複製，請自行選取：
            <span className="font-mono text-body text-ink select-all [overflow-wrap:anywhere]">{password}</span>
          </>
        )}
      </span>
    </>
  );
}
