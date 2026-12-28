import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { MetaLabel } from "@/components/brand/meta-label";
import { CollectionProgress } from "@/components/draws/collection-progress";
import { DrawPartPicture } from "@/components/draws/draw-part-picture";
import { PoolArt } from "@/components/draws/pool-art";
import { PoolStatus } from "@/components/draws/pool-status";
import type { AvatarCanvas } from "@/types/avatar";
import type { DrawPoolSummary } from "@/types/avatar-draw";
import { DRAW_PARTS_ID, drawPoolHref, poolScopeText, poolTimeText } from "@/utils/avatar-draws";

/**
 * One pool, wholly one link (spec avatar-draws 獎池卡片與狀態, 收藏圖鑑): its art with some of its parts,
 * then state, name, time and how much of it the member owns. `toParts` leads to what is in it.
 */
export function DrawPoolCard({
  pool,
  canvas,
  toParts = false,
}: {
  pool: DrawPoolSummary;
  canvas: AvatarCanvas;
  toParts?: boolean;
}) {
  const time = poolTimeText(pool);
  return (
    <li>
      <Link
        href={`${drawPoolHref(pool.id)}${toParts ? `#${DRAW_PARTS_ID}` : ""}`}
        data-pool-card={pool.id}
        className="link-card flex h-full flex-col rounded-sm border bg-surface focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <span className="link-card-media relative block aspect-video overflow-clip border-b border-line-subtle bg-surface-elevated">
          <PoolArt pool={pool} crate={pool.highlights.length === 0} />
          {!pool.keyVisualUrl && (
            <span className="absolute inset-0 flex items-center justify-center gap-3 p-4">
              {pool.highlights.map((part) => (
                <DrawPartPicture
                  key={part.id}
                  part={part}
                  canvas={canvas}
                  className="w-1/3 max-w-28 rounded-sm bg-background/60"
                />
              ))}
            </span>
          )}
        </span>
        <span className="flex flex-1 flex-col gap-3 p-5">
          <span className="flex flex-wrap items-center justify-between gap-2">
            <PoolStatus status={pool.status} />
            <MetaLabel>{poolScopeText(pool)}</MetaLabel>
          </span>
          <span className="text-h3 text-ink [overflow-wrap:anywhere]">{pool.title}</span>
          <span className="flex items-end justify-between gap-3 text-caption text-ink-secondary">
            <span>
              {pool.status === "open" && `每抽 ${pool.price} 點`}
              {pool.status === "open" && time && "・"}
              {time}
            </span>
            <ArrowRight aria-hidden="true" className="link-card-arrow size-4 shrink-0" />
          </span>
          <CollectionProgress
            owned={pool.ownedCount}
            total={pool.partCount}
            className="mt-auto text-caption text-ink-secondary"
          />
        </span>
      </Link>
    </li>
  );
}
