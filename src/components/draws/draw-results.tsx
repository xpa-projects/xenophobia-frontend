import { Sparkles } from "lucide-react";
import type { Ref } from "react";
import { TextLink } from "@/components/brand/text-link";
import { DrawPartPicture } from "@/components/draws/draw-part-picture";
import { RarityBadge } from "@/components/draws/rarity-badge";
import { cn } from "@/lib/utils";
import type { DrawPool, DrawResult } from "@/types/avatar-draw";
import {
  DRAW_METHOD_LABELS,
  type DrawPageQuery,
  drawPageHref,
  rarityOf,
  WAITING_PARTS_HREF,
} from "@/utils/avatar-draws";

/**
 * The parts just drawn, in the order drawn (spec avatar-draws 抽獎結果): cards of one size whatever the
 * rarity, each with a way to try it on. The announcement is the panel's; this is for reading.
 */
export function DrawResults({
  results,
  pool,
  query,
  titleRef,
}: {
  results: DrawResult[];
  pool: DrawPool;
  query: DrawPageQuery;
  titleRef?: Ref<HTMLHeadingElement>;
}) {
  return (
    <section aria-labelledby="draw-results-title" data-draw-results className="@container flex flex-col gap-4">
      <h2 ref={titleRef} id="draw-results-title" tabIndex={-1} className="text-lead text-ink focus:outline-none">
        抽到 {results.length} 個部件
      </h2>
      <ol className={cn("grid gap-3", results.length > 1 && "grid-cols-2 @xl:grid-cols-3")}>
        {results.map(({ part, method, needsBase }) => {
          const { text, bottom } = rarityOf(part.rarity);
          return (
            <li
              key={part.id}
              data-draw-result={part.id}
              className={cn(
                "flex min-w-0 gap-3 rounded-sm border border-b-2 border-line bg-surface p-3",
                results.length > 1 ? "flex-col" : "items-center gap-5",
                bottom,
              )}
            >
              <span className={cn("relative shrink-0", text, results.length > 1 && "mx-auto")}>
                <span aria-hidden="true" className="draw-halo absolute inset-0" />
                <DrawPartPicture
                  part={part}
                  canvas={pool.canvas}
                  className={results.length > 1 ? "size-28" : "size-32 md:size-40"}
                />
              </span>
              <div className="flex min-w-0 flex-col items-start gap-1.5">
                <p className="inline-flex items-center gap-1 text-caption text-ink">
                  <Sparkles aria-hidden="true" className="size-3.5" />
                  新獲得
                  {method !== "normal" && `・${DRAW_METHOD_LABELS[method]}`}
                </p>
                <p className={cn("text-ink [overflow-wrap:anywhere]", results.length > 1 ? "text-body" : "text-h3")}>
                  {part.name}
                </p>
                <p className="flex flex-wrap items-center gap-2 text-caption text-ink-secondary">
                  <RarityBadge rarity={part.rarity} />
                  {part.slotLabel}
                </p>
                {needsBase && (
                  <p className="text-caption text-ink-secondary">
                    需要角色：{needsBase}（<TextLink href={WAITING_PARTS_HREF}>看等待角色的部件</TextLink>）
                  </p>
                )}
                <TextLink href={drawPageHref(pool.id, query, { own: true, tryId: part.id })} className="text-caption">
                  試穿<span className="sr-only">「{part.name}」</span>
                </TextLink>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="text-caption text-ink-secondary">
        <TextLink href="/member?tab=avatar">到頭像分頁換上</TextLink>
      </p>
    </section>
  );
}
