import { CalendarClock, CircleSlash, PackageOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DrawPoolStatus } from "@/types/avatar-draw";
import { POOL_STATUS_LABELS } from "@/utils/avatar-draws";

const LOOK = {
  open: { icon: PackageOpen, classes: "border-signal text-ink" },
  upcoming: { icon: CalendarClock, classes: "border-line-strong text-ink" },
  ended: { icon: CircleSlash, classes: "border-line text-ink-secondary" },
} as const;

/** Where a pool stands, in words with an icon (spec avatar-draws 獎池卡片與狀態). */
export function PoolStatus({ status }: { status: DrawPoolStatus }) {
  const { icon: Icon, classes } = LOOK[status];
  return (
    <span
      data-pool-status={status}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-sm border bg-background px-2 py-0.5 text-meta whitespace-nowrap",
        classes,
      )}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      {POOL_STATUS_LABELS[status]}
    </span>
  );
}
