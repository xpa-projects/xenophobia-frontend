import { AvatarImage } from "@/components/avatar/avatar-image";
import { CtaLink } from "@/components/brand/cta-link";
import { MetaLabel } from "@/components/brand/meta-label";
import { Heading } from "@/components/brand/typography";
import { CollectionProgress } from "@/components/draws/collection-progress";
import { PoolArt } from "@/components/draws/pool-art";
import { PoolStatus } from "@/components/draws/pool-status";
import type { DrawPoolSummary, DrawPreview } from "@/types/avatar-draw";
import { drawPoolHref, poolScopeText, poolTimeText } from "@/utils/avatar-draws";

/**
 * The pool that goes first (spec avatar-draws 主打獎池): the words on their own panel, and beside them
 * its art with a character in the whole outfit.
 */
export function DrawSpotlight({ pool, look }: { pool: DrawPoolSummary; look: DrawPreview | null }) {
  const time = poolTimeText(pool);
  return (
    <section
      aria-labelledby="draw-spotlight-title"
      data-draw-spotlight={pool.id}
      className="grid overflow-clip rounded-sm border border-line bg-surface lg:grid-cols-[5fr_7fr]"
    >
      <div className="order-last flex flex-col items-start justify-center gap-5 p-6 md:p-10 lg:order-first">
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
        <CtaLink href={drawPoolHref(pool.id)} label="查看獎池" size="large" />
        {look && look.outside.length > 0 && (
          <p className="text-caption text-ink-muted">展示的搭配含有不在獎池的部件，進入後可以看到哪些抽得到。</p>
        )}
      </div>
      <div className="relative min-h-72 border-b border-line-subtle lg:min-h-112 lg:border-b-0 lg:border-l">
        <PoolArt pool={pool} crate={!look} />
        {look && <AvatarImage avatar={look.avatar} eager className="relative mx-auto h-72 w-72 md:h-112 md:w-112" />}
      </div>
    </section>
  );
}
