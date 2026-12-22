"use client";

import type { RaceEventOptions } from "@/types/race-event";

/**
 * The chosen welcome message, one chat message per row (spec race-server-chat「每場挑選歡迎訊息」). The lines are the
 * backend's; without JavaScript only a note, since following the select needs it.
 */
export function WelcomePreview({
  template,
  hydrated,
}: {
  template: RaceEventOptions["welcomeTemplates"][number] | null;
  hydrated: boolean;
}) {
  if (!hydrated) return <p className="mt-3 text-caption text-ink-muted">啟用 JavaScript 才能預覽歡迎訊息。</p>;
  if (!template) return <p className="mt-3 text-caption text-ink-secondary">車手進場時不會看到歡迎訊息。</p>;
  return (
    <div className="mt-3 border-l-2 border-line-strong pl-4" data-welcome-preview>
      <p className="text-caption text-ink-muted">聊天室會顯示（每行前面加上「【XPA】」）</p>
      <ul aria-label="歡迎訊息預覽" className="mt-1 flex flex-col gap-1 text-body text-ink">
        {template.lines.map((line, index) => (
          <li key={index} className="[overflow-wrap:anywhere]">
            {line}
          </li>
        ))}
      </ul>
    </div>
  );
}
