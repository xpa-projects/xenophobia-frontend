import { AvatarImage } from "@/components/avatar/avatar-image";
import { CtaLink } from "@/components/brand/cta-link";
import { MetaLabel } from "@/components/brand/meta-label";
import { Heading } from "@/components/brand/typography";
import { CollectionProgress } from "@/components/draws/collection-progress";
import { PoolArt } from "@/components/draws/pool-art";
import { PoolStatus } from "@/components/draws/pool-status";
import { cn } from "@/lib/utils";
import type { DrawPoolSummary, DrawPreview } from "@/types/avatar-draw";
import { drawPoolHref, poolScopeText, poolTimeText } from "@/utils/avatar-draws";

/**
 * The pool that goes first (spec avatar-draws 主打獎池): the words on their own panel, and beside them
 * its art with a character in the whole outfit. `compact` (the shop's home page) is lower, so on a phone
 * the name and the button come sooner.
 */
export function DrawSpotlight({
  pool,
  look,
  compact = false,
}: {
  pool: DrawPoolSummary;
  look: DrawPreview | null;
  compact?: boolean;
}) {
  const time = poolTimeText(pool);
  return (
    <section
      aria-labelledby="draw-spotlight-title"
      data-draw-spotlight={pool.id}
      className="grid overflow-clip rounded-sm border border-line bg-surface lg:grid-cols-[5fr_7fr]"
    >
      <div
        className={cn(
          "order-last flex flex-col items-start justify-center lg:order-first",
          compact ? "gap-3 p-4 md:gap-4 md:p-8" : "gap-5 p-6 md:p-10",
        )}
      >
        <div className="flex flex-wrap items-center gap-3">
          <PoolStatus status={pool.status} />
          <MetaLabel>{poolScopeText(pool)}</MetaLabel>
        </div>
        <Heading level={2} id="draw-spotlight-title" className="[overflow-wrap:anywhere]">
          {pool.title}
        </Heading>
        <p className="text-body text-ink-secondary">
          每抽 <span className="font-mono text-ink tabular-nums">{pool.price}</span> 點{time && `・${time}`}
        </p>
        <CollectionProgress
          owned={pool.ownedCount}
          total={pool.partCount}
          className="w-full max-w-sm text-body text-ink-secondary"
        />
        <CtaLink href={drawPoolHref(pool.id)} label="查看獎池" size={compact ? "default" : "large"} />
        {look && look.outside.length > 0 && (
          <p className="text-caption text-ink-muted">展示的搭配含有不在獎池的部件，進入後可以看到哪些抽得到。</p>
        )}
      </div>
      <div
        className={cn(
          "relative border-b border-line-subtle lg:border-b-0 lg:border-l",
          compact ? "min-h-36 md:min-h-96" : "min-h-72 lg:min-h-112",
        )}
      >
        <PoolArt pool={pool} crate={!look} />
        {look && (
          <AvatarImage
            avatar={look.avatar}
            eager
            className={cn("relative mx-auto", compact ? "size-36 md:size-96" : "h-72 w-72 md:h-112 md:w-112")}
          />
        )}
      </div>
    </section>
  );
}
