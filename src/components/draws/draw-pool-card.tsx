import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { MetaLabel } from "@/components/brand/meta-label";
import { DrawPartPicture } from "@/components/draws/draw-part-picture";
import { RarityBadge } from "@/components/draws/rarity-badge";
import type { AvatarCanvas } from "@/types/avatar";
import type { DrawPoolSummary } from "@/types/avatar-draw";
import { drawPoolHref, poolScopeText } from "@/utils/avatar-draws";
import { formatTaipeiMonthDayTime } from "@/utils/datetime";

/** One open pool on /shop/draws, wholly one link: a few of its parts, price, contents and end. */
export function DrawPoolCard({ pool, canvas }: { pool: DrawPoolSummary; canvas: AvatarCanvas }) {
  return (
    <li>
      <Link
        href={drawPoolHref(pool.id)}
        className="link-card flex h-full flex-col rounded-sm border bg-surface focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <span className="flex min-h-36 items-end justify-center gap-3 border-b border-line-subtle bg-surface-elevated p-4">
          {pool.highlights.map((part) => (
            <span key={part.id} className="flex flex-col items-center gap-2">
              <DrawPartPicture part={part} canvas={canvas} className="size-20" />
              <RarityBadge rarity={part.rarity} />
            </span>
          ))}
        </span>
        <span className="flex flex-1 flex-col gap-2 p-5">
          <MetaLabel>{poolScopeText(pool)}</MetaLabel>
          <span className="flex items-baseline justify-between gap-3">
            <span className="text-lead text-ink [overflow-wrap:anywhere]">{pool.title}</span>
            <span className="shrink-0 font-mono text-body text-signal">每抽 {pool.price} 點</span>
          </span>
          <span className="mt-auto flex items-end justify-between gap-3 text-caption text-ink-secondary">
            <span>
              {pool.ownedCount === null
                ? `${pool.partCount} 個部件`
                : `已擁有 ${pool.ownedCount} / ${pool.partCount} 個部件`}
              {pool.endsAt && `・${formatTaipeiMonthDayTime(pool.endsAt)} 結束`}
            </span>
            <ArrowRight aria-hidden="true" className="link-card-arrow size-4 shrink-0" />
          </span>
        </span>
      </Link>
    </li>
  );
}
