import { FlaskConical } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/** A mock race (spec race-events「模擬賽的呈現」): text plus an icon, the tint only supports them. */
export function MockRaceBadge({ className }: { className?: string }) {
  return (
    <Badge variant="outline" data-mock-race className={cn("border-line-strong text-ink-secondary", className)}>
      <FlaskConical aria-hidden="true" />
      模擬賽
    </Badge>
  );
}

/** The kind as the cards and pages word it: 正賽, 模擬賽 or 計時賽. */
export function raceKindText(event: { kind: "race" | "timed"; mock?: boolean }): string {
  if (event.kind === "timed") return "計時賽";
  return event.mock ? "模擬賽" : "正賽";
}

/** The note beside the badge on the event page. */
export const MOCK_RACE_NOTE = "模擬賽不給出賽點數、不算傳奇榜、不能加入盃賽；圈速照常進計時排行。";
