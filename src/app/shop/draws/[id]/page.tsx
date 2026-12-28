import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { drawAvatarPartAction } from "@/app/shop/draws/actions";
import { Section } from "@/components/brand/section";
import { TextLink } from "@/components/brand/text-link";
import { Heading } from "@/components/brand/typography";
import { CollectionProgress } from "@/components/draws/collection-progress";
import { DrawPanel } from "@/components/draws/draw-panel";
import { DrawPartPicture } from "@/components/draws/draw-part-picture";
import { DrawOdds, DrawPartList, DrawRules } from "@/components/draws/draw-pool-info";
import { DrawStage } from "@/components/draws/draw-stage";
import { PoolStatus } from "@/components/draws/pool-status";
import { RarityBadge } from "@/components/draws/rarity-badge";
import { pageMetadata } from "@/lib/page-metadata";
import { fetchDrawPool, fetchDrawPreview } from "@/lib/public-content-client";
import type { DrawPool } from "@/types/avatar-draw";
import {
  DRAW_COLLECTION_HREF,
  DRAW_ODDS_ID,
  type DrawPageQuery,
  drawHistoryHref,
  drawPageHref,
  parseDrawQuery,
  poolScopeText,
  poolTimeText,
  rarityOf,
} from "@/utils/avatar-draws";
import { mediaUrl } from "@/utils/media";

export async function generateMetadata({ params }: PageProps<"/shop/draws/[id]">): Promise<Metadata> {
  const { id } = await params;
  const pool = await fetchDrawPool(id);
  const path = `/shop/draws/${id}`;
  if (!pool) {
    return pageMetadata({
      title: "找不到這個獎池",
      description: "這個獎池不存在，或目前沒有公開。",
      path,
      robots: { index: false },
    });
  }
  const [first] = pool.highlights;
  return pageMetadata({
    title: `${pool.title}・外觀補給`,
    description: `${poolScopeText(pool)}，${pool.partCount} 個部件，每抽 ${pool.price} 點，機率公開。`,
    path,
    image: pool.keyVisualUrl
      ? { url: mediaUrl(pool.keyVisualUrl), alt: pool.title }
      : first
        ? { url: mediaUrl(first.imageUrl), alt: first.name }
        : null,
  });
}

/** The pool's main parts (主打, then the rarest), each a link that puts it on the character. */
function MainParts({ pool, query }: { pool: DrawPool; query: DrawPageQuery }) {
  return (
    <section aria-labelledby="draw-main-parts" className="flex flex-col gap-3">
      <h2 id="draw-main-parts" className="text-caption text-ink-secondary">
        本期主要外觀
      </h2>
      <ul className="grid grid-cols-3 gap-3">
        {pool.highlights.map((part) => (
          <li key={part.id}>
            <Link
              href={drawPageHref(pool.id, query, { tryId: part.id })}
              scroll={false}
              aria-label={`試穿「${part.name}」，${rarityOf(part.rarity).label}`}
              className="flex h-full flex-col items-center gap-2 rounded-sm border border-line bg-surface p-2 text-center text-caption text-ink hover:border-signal focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <DrawPartPicture part={part} canvas={pool.canvas} className="w-full max-w-28" />
              <span className="[overflow-wrap:anywhere]">{part.name}</span>
              <RarityBadge rarity={part.rarity} className="mt-auto" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Why there is nothing to draw: not started, or over. */
function ClosedNote({ pool }: { pool: DrawPool }) {
  return (
    <p role="note" className="border-l-2 border-line-strong pl-3 text-lead text-ink">
      {pool.status === "upcoming"
        ? `${poolTimeText(pool) ?? "即將開放"}，現在可以先看內容和試穿。`
        : "這個獎池已經結束，不能再抽；內容和收藏進度仍可查看。"}
    </p>
  );
}

/**
 * One pool (spec avatar-draws 抽獎頁, 完整角色展示): the character on the left, name, progress and the draws
 * on the right, then everything in it. One column on phones, in the same order.
 */
export default async function DrawPoolPage({ params, searchParams }: PageProps<"/shop/draws/[id]">) {
  const { id } = await params;
  const query = parseDrawQuery(await searchParams);
  const pool = await fetchDrawPool(id);
  if (!pool) notFound();
  // A part that is not in the pool (an old link) is left off, never an error.
  const tryId = pool.parts.some((part) => part.id === query.tryId) ? query.tryId : null;
  const shown = { ...query, tryId };
  const preview = await fetchDrawPreview(id, query.look, query.own, tryId);
  const time = poolTimeText(pool);
  return (
    <main id="main">
      <Section spacing="tight" labelledBy="page-title">
        <TextLink href="/shop/draws" className="text-body text-ink-secondary hover:text-ink">
          <span aria-hidden="true">←</span> 外觀補給
        </TextLink>
        <header className="mt-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div className="flex min-w-0 flex-col gap-3">
            <p className="flex flex-wrap items-center gap-3 text-body text-ink-secondary">
              <PoolStatus status={pool.status} />
              {[poolScopeText(pool), `每抽 ${pool.price} 點`, ...(time ? [time] : [])].join("・")}
            </p>
            <Heading level={1} size={2} id="page-title" className="[overflow-wrap:anywhere]">
              {pool.title}
            </Heading>
          </div>
          {pool.member && (
            <p className="text-body text-ink-secondary">
              我的點數 <span className="font-mono text-lead text-ink tabular-nums">{pool.member.balance}</span> 點
            </p>
          )}
        </header>
        {pool.partCount === 0 ? (
          <p className="mt-10 text-lead text-ink-secondary">這個獎池目前沒有部件。</p>
        ) : (
          <div className="mt-8 grid items-start gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <DrawStage pool={pool} preview={preview} query={shown} />
            <div className="flex min-w-0 flex-col gap-8">
              <CollectionProgress
                owned={pool.ownedCount}
                total={pool.partCount}
                className="text-body text-ink-secondary"
              />
              <MainParts pool={pool} query={shown} />
              {pool.status === "open" ? (
                <DrawPanel pool={pool} draw={drawAvatarPartAction.bind(null, pool.id)} query={shown} />
              ) : (
                <ClosedNote pool={pool} />
              )}
              <p className="flex flex-wrap gap-6 text-body">
                <TextLink href={`#${DRAW_ODDS_ID}`}>機率表</TextLink>
                <TextLink href={DRAW_COLLECTION_HREF}>收藏圖鑑</TextLink>
                {pool.member && <TextLink href={drawHistoryHref(1)}>抽取紀錄</TextLink>}
                <TextLink href="/shop">點數商店</TextLink>
              </p>
            </div>
          </div>
        )}
      </Section>
      {pool.partCount > 0 && (
        <Section spacing="tight">
          <DrawPartList pool={pool} query={shown} />
        </Section>
      )}
      {pool.partCount > 0 && (
        <Section spacing="tight">
          <div className="grid gap-10 md:grid-cols-2">
            <DrawOdds pool={pool} />
            <DrawRules pool={pool} />
          </div>
        </Section>
      )}
    </main>
  );
}
