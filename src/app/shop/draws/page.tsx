import type { Metadata } from "next";
import { CardGrid } from "@/components/brand/card-grid";
import { PageHeader } from "@/components/brand/page-header";
import { Section } from "@/components/brand/section";
import { TextLink } from "@/components/brand/text-link";
import { DrawHistory } from "@/components/draws/draw-history";
import { DrawPoolCard } from "@/components/draws/draw-pool-card";
import { fetchDrawHistory } from "@/lib/member-session";
import { pageMetadata } from "@/lib/page-metadata";
import { fetchDrawPools } from "@/lib/public-content-client";

export const metadata: Metadata = pageMetadata({
  title: "頭像抽獎",
  description: "用點數抽頭像部件：機率公開、不會抽到已有的部件，還有大小保底。",
  path: "/shop/draws",
});

/** The open draw pools (spec avatar-draws 抽獎頁), and for a member their own draws. */
export default async function DrawPoolsPage({ searchParams }: PageProps<"/shop/draws">) {
  const query = await searchParams;
  const asked = Number(query.page);
  const page = Number.isInteger(asked) && asked > 0 ? asked : 1;
  const [{ pools, canvas }, history] = await Promise.all([fetchDrawPools(), fetchDrawHistory(page)]);
  return (
    <main id="main">
      <Section spacing="tight" labelledBy="page-title">
        <TextLink href="/shop" className="text-body text-ink-secondary hover:text-ink">
          <span aria-hidden="true">←</span> 點數商店
        </TextLink>
        <div className="mt-10">
          <PageHeader
            eyebrow="SHOP / DRAWS"
            title="頭像抽獎"
            description="用點數抽頭像部件。機率全部公開，不會抽到你已經有的部件。"
          />
        </div>
      </Section>
      <Section spacing="tight">
        {pools.length === 0 ? (
          <p className="text-lead text-ink-secondary">目前沒有開放的獎池</p>
        ) : (
          <CardGrid aria-label="開放中的獎池">
            {pools.map((pool) => (
              <DrawPoolCard key={pool.id} pool={pool} canvas={canvas} />
            ))}
          </CardGrid>
        )}
      </Section>
      {history && (
        <Section spacing="tight">
          <DrawHistory history={history} />
        </Section>
      )}
    </main>
  );
}
