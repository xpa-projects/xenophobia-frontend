import type { Metadata } from "next";
import { PageHeader } from "@/components/brand/page-header";
import { Section } from "@/components/brand/section";
import { TextLink } from "@/components/brand/text-link";
import { EarnShelf } from "@/components/shop/earn-shelf";
import { IceCreamShelf } from "@/components/shop/ice-cream-shelf";
import { LooksShelf } from "@/components/shop/looks-shelf";
import { ShopBalance } from "@/components/shop/shop-balance";
import { ShopHome } from "@/components/shop/shop-home";
import { ShopTabs } from "@/components/shop/shop-tabs";
import { fetchMemberProfile } from "@/lib/member-session";
import { pageMetadata } from "@/lib/page-metadata";
import { fetchDrawPools, fetchShop } from "@/lib/public-content-client";
import { parseShopView } from "@/utils/shop-views";

export const metadata: Metadata = pageMetadata({
  title: "Shop",
  description: "XenoPhobiA 點數商店：外觀補給、外觀、限定冰炫風，以及每日簽到與新手任務。",
  path: "/shop",
});

/**
 * The point shop, open to everyone (spec point-shop): its home page, or one view from `?view=`
 * (外觀, 冰炫風, 賺點數). Everything, quest states and what a member owns included, comes from the
 * backend; only the home page reads the draw pools, and does without them when they fail.
 */
export default async function ShopPage({ searchParams }: PageProps<"/shop">) {
  const query = await searchParams;
  const view = parseShopView(query);
  const [shop, profile, draws] = await Promise.all([
    fetchShop(),
    fetchMemberProfile(),
    view === "home" ? fetchDrawPools().catch(() => null) : null,
  ]);
  const nickname = profile?.nickname ?? null;

  return (
    <main id="main">
      <Section spacing="tight" labelledBy="page-title" className="pb-8 max-sm:pt-6 max-sm:pb-4">
        <PageHeader
          eyebrow="SHOP / POINTS"
          title="點數商店"
          description="攢點數，抽補給、買外觀、搶冰炫風。"
          actions={<TextLink href="/ice-creams">冰炫風成長史冊</TextLink>}
        />
      </Section>
      <ShopTabs current={view} />
      <Section spacing="tight" className="pt-10 max-sm:pt-6">
        {view === "home" && <ShopHome shop={shop} draws={draws} nickname={nickname} />}
        {view === "looks" && <LooksShelf shop={shop} query={query} nickname={nickname} />}
        {view === "ice-creams" && <IceCreamShelf shop={shop} signedIn={profile !== null} />}
        {view === "earn" && <EarnShelf shop={shop} signedIn={profile !== null} />}
      </Section>
      {shop.balance !== null && <ShopBalance balance={shop.balance} />}
    </main>
  );
}
