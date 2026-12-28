import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { drawAvatarPartAction } from "@/app/shop/draws/actions";
import { EditorialGrid } from "@/components/brand/editorial-grid";
import { PageHeader } from "@/components/brand/page-header";
import { Section } from "@/components/brand/section";
import { TextLink } from "@/components/brand/text-link";
import { DrawPanel } from "@/components/draws/draw-panel";
import { DrawOdds, DrawPartList, DrawRules } from "@/components/draws/draw-pool-info";
import { pageMetadata } from "@/lib/page-metadata";
import { fetchDrawPool } from "@/lib/public-content-client";
import { drawHistoryHref, poolScopeText } from "@/utils/avatar-draws";
import { formatTaipeiMonthDayTime } from "@/utils/datetime";
import { mediaUrl } from "@/utils/media";

export async function generateMetadata({ params }: PageProps<"/shop/draws/[id]">): Promise<Metadata> {
  const { id } = await params;
  const pool = await fetchDrawPool(id);
  const path = `/shop/draws/${id}`;
  if (!pool) {
    return pageMetadata({
      title: "找不到這個獎池",
      description: "這個獎池已經結束，或目前沒有開放。",
      path,
      robots: { index: false },
    });
  }
  const [first] = pool.highlights;
  return pageMetadata({
    title: `${pool.title}・頭像抽獎`,
    description: `${poolScopeText(pool)}，${pool.partCount} 個部件，每抽 ${pool.price} 點，機率公開。`,
    path,
    image: first ? { url: mediaUrl(first.imageUrl), alt: first.name } : null,
  });
}

/** One open pool (spec avatar-draws 公開機率, 抽獎頁): draw, the chances and rules, then all its parts. */
export default async function DrawPoolPage({ params }: PageProps<"/shop/draws/[id]">) {
  const { id } = await params;
  const pool = await fetchDrawPool(id);
  if (!pool) notFound();
  const facts = [
    poolScopeText(pool),
    pool.ownedCount === null ? `${pool.partCount} 個部件` : `已擁有 ${pool.ownedCount} / ${pool.partCount} 個部件`,
    `每抽 ${pool.price} 點`,
    ...(pool.endsAt ? [`${formatTaipeiMonthDayTime(pool.endsAt)} 結束`] : []),
  ];
  return (
    <main id="main">
      <Section spacing="tight" labelledBy="page-title">
        <TextLink href="/shop/draws" className="text-body text-ink-secondary hover:text-ink">
          <span aria-hidden="true">←</span> 頭像抽獎
        </TextLink>
        <div className="mt-10">
          <PageHeader
            eyebrow="SHOP / DRAWS"
            title={pool.title}
            description={facts.join("・")}
            actions={
              <>
                <TextLink href="/shop">點數商店</TextLink>
                {pool.member && <TextLink href={drawHistoryHref(1)}>我的抽獎紀錄</TextLink>}
              </>
            }
          />
        </div>
      </Section>
      <Section spacing="tight">
        {pool.partCount === 0 ? (
          <p className="text-lead text-ink-secondary">這個獎池目前沒有部件。</p>
        ) : (
          <EditorialGrid className="gap-y-12">
            <div className="col-span-full lg:col-span-7">
              <DrawPanel pool={pool} draw={drawAvatarPartAction.bind(null, pool.id)} />
            </div>
            <div className="col-span-full flex flex-col gap-10 lg:col-span-4 lg:col-start-9">
              <DrawOdds pool={pool} />
              <DrawRules pool={pool} />
            </div>
          </EditorialGrid>
        )}
      </Section>
      {pool.partCount > 0 && (
        <Section spacing="tight">
          <DrawPartList pool={pool} />
        </Section>
      )}
    </main>
  );
}
