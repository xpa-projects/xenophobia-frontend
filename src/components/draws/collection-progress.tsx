import { cn } from "@/lib/utils";

/**
 * How much of something the member owns (spec avatar-draws 收藏圖鑑): the numbers in words, over a thin
 * bar that only repeats them. Visitors (`owned` null) get the total alone.
 */
export function CollectionProgress({
  owned,
  total,
  className,
}: {
  owned: number | null;
  total: number;
  className?: string;
}) {
  if (owned === null) return <span className={className}>{total} 個部件</span>;
  const share = total === 0 ? 0 : Math.round((owned / total) * 100);
  return (
    <span data-collection-progress className={cn("flex flex-col gap-1.5", className)}>
      <span className="flex items-baseline justify-between gap-3">
        <span>收藏進度</span>
        <span className="font-mono text-ink tabular-nums">
          {owned} / {total}
        </span>
      </span>
      <span aria-hidden="true" className="block h-1 bg-line">
        <span className="block h-full bg-signal" style={{ width: `${share}%` }} />
      </span>
    </span>
  );
}
