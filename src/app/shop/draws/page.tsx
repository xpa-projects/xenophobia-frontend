import type { Metadata } from "next";
import { CardGrid } from "@/components/brand/card-grid";
import { PageHeader } from "@/components/brand/page-header";
import { Section } from "@/components/brand/section";
import { TextLink } from "@/components/brand/text-link";
import { Heading } from "@/components/brand/typography";
import { DrawHistory } from "@/components/draws/draw-history";
import { DrawPoolCard } from "@/components/draws/draw-pool-card";
import { DrawSpotlight } from "@/components/draws/draw-spotlight";
import { fetchDrawHistory } from "@/lib/member-session";
import { pageMetadata } from "@/lib/page-metadata";
import { fetchDrawPools } from "@/lib/public-content-client";
import { DRAW_COLLECTION_HREF, DRAW_HISTORY_ID } from "@/utils/avatar-draws";

export const metadata: Metadata = pageMetadata({
  title: "外觀補給",
  description: "用點數抽頭像部件：機率公開、不會抽到已有的部件，還有大小保底。",
  path: "/shop/draws",
});

/**
 * 外觀補給 (spec avatar-draws 抽獎頁, 主打獎池, 獎池卡片與狀態): the pool that goes first, the others as cards,
 * and for a member their points and their own draws.
 */
export default async function DrawPoolsPage({ searchParams }: PageProps<"/shop/draws">) {
  const query = await searchParams;
  const asked = Number(query.page);
  const page = Number.isInteger(asked) && asked > 0 ? asked : 1;
  const [{ pools, others, spotlight, balance, canvas }, history] = await Promise.all([
    fetchDrawPools(),
    fetchDrawHistory(page),
  ]);
  const first = pools.find((pool) => pool.id === spotlight?.poolId);
  const rest = [...pools.filter((pool) => pool !== first), ...others];
  return (
    <main id="main">
      <Section spacing="tight" labelledBy="page-title">
        <TextLink href="/shop" className="text-body text-ink-secondary hover:text-ink">
          <span aria-hidden="true">←</span> 點數商店
        </TextLink>
        <div className="mt-10">
          <PageHeader
            eyebrow="SHOP / SUPPLY"
            title="外觀補給"
            description="用點數抽頭像部件。機率全部公開，不會抽到你已經有的部件。"
            actions={
              <>
                {balance !== null && (
                  <p className="text-body text-ink-secondary">
                    我的點數 <span className="font-mono text-lead text-ink tabular-nums">{balance}</span> 點
                  </p>
                )}
                <TextLink href={DRAW_COLLECTION_HREF}>收藏圖鑑</TextLink>
                {history && <TextLink href={`#${DRAW_HISTORY_ID}`}>抽取紀錄</TextLink>}
              </>
            }
          />
        </div>
        <div className="mt-12">
          {first ? (
            <DrawSpotlight pool={first} look={spotlight?.look ?? null} />
          ) : (
            <p className="text-lead text-ink-secondary">目前沒有開放的獎池</p>
          )}
        </div>
      </Section>
      {rest.length > 0 && (
        <Section spacing="tight" labelledBy="other-pools">
          <Heading level={2} id="other-pools" className="mb-6">
            {first ? "其他獎池" : "預告與已結束的獎池"}
          </Heading>
          <CardGrid aria-label="其他獎池">
            {rest.map((pool) => (
              <DrawPoolCard key={pool.id} pool={pool} canvas={canvas} />
            ))}
          </CardGrid>
        </Section>
      )}
      {history && (
        <Section spacing="tight">
          <DrawHistory history={history} />
        </Section>
      )}
    </main>
  );
}
