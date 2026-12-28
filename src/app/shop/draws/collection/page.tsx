import type { Metadata } from "next";
import { CardGrid } from "@/components/brand/card-grid";
import { PageHeader } from "@/components/brand/page-header";
import { Section } from "@/components/brand/section";
import { TextLink } from "@/components/brand/text-link";
import { CollectionProgress } from "@/components/draws/collection-progress";
import { DrawPoolCard } from "@/components/draws/draw-pool-card";
import { pageMetadata } from "@/lib/page-metadata";
import { fetchDrawPools } from "@/lib/public-content-client";
import { DRAW_COLLECTION_HREF } from "@/utils/avatar-draws";

export const metadata: Metadata = pageMetadata({
  title: "收藏圖鑑",
  description: "每個外觀補給獎池有哪些頭像部件，以及你收藏了多少。",
  path: DRAW_COLLECTION_HREF,
});

/** The collection (spec avatar-draws 收藏圖鑑): every pool shown on the site with how much of it the member owns. */
export default async function DrawCollectionPage() {
  const { pools, others, collection, canvas } = await fetchDrawPools();
  const all = [...pools, ...others];
  return (
    <main id="main">
      <Section spacing="tight" labelledBy="page-title">
        <TextLink href="/shop/draws" className="text-body text-ink-secondary hover:text-ink">
          <span aria-hidden="true">←</span> 外觀補給
        </TextLink>
        <div className="mt-10">
          <PageHeader
            eyebrow="SUPPLY / COLLECTION"
            title="收藏圖鑑"
            description="每個獎池收藏了多少；從哪裡取得的部件都算。點進去可以篩選和試穿。"
          />
        </div>
        {all.length > 0 && (
          <div className="mt-8 max-w-md text-body text-ink-secondary">
            <CollectionProgress owned={collection.ownedCount} total={collection.partCount} />
            {collection.ownedCount === null ? (
              <p className="mt-2">
                <TextLink href="/member/login">登入會員</TextLink>就能看到自己的收藏進度。
              </p>
            ) : (
              <p className="mt-2 text-caption text-ink-muted">同時在幾個獎池的部件只算一次。</p>
            )}
          </div>
        )}
      </Section>
      <Section spacing="tight">
        {all.length === 0 ? (
          <p className="text-lead text-ink-secondary">目前還沒有獎池。</p>
        ) : (
          <CardGrid aria-label="獎池收藏">
            {all.map((pool) => (
              <DrawPoolCard key={pool.id} pool={pool} canvas={canvas} toParts />
            ))}
          </CardGrid>
        )}
      </Section>
    </main>
  );
}
