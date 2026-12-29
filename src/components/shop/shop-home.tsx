import type { ReactNode } from "react";
import { TextLink } from "@/components/brand/text-link";
import { Heading } from "@/components/brand/typography";
import { EarnStrip } from "@/components/shop/earn-strip";
import { hasHomeDraws, HomeDraws } from "@/components/shop/home-draws";
import { iceCampaignCards } from "@/components/shop/ice-cream-shelf";
import { ProductGrid, ProductShelf } from "@/components/shop/product-card";
import { shelfCard, shelfCards } from "@/components/shop/shop-cards";
import type { DrawPools } from "@/types/avatar-draw";
import type { Shop } from "@/types/ice-cream";
import { COSMETICS_SHELF_ID, homeShelves, shopCosmeticsHref } from "@/utils/shop-cosmetics";
import { ICE_CREAMS_SHELF_ID, shopViewHref } from "@/utils/shop-views";

/**
 * The shop's home page (spec point-shop 商店首頁的區塊): 外觀補給 first, then the 賺點數 strip,
 * 限時與限量, a row per kind of look, and the ice creams. Without a pool to show, 限時與限量 leads.
 * Which goods show, and in what order, is the backend's `home`; blocks without content are left out.
 */
export function ShopHome({
  shop,
  draws,
  nickname,
}: {
  shop: Shop;
  /** null when the pools could not be read: only their block is left out. */
  draws: DrawPools | null;
  nickname: string | null;
}) {
  const signedIn = nickname !== null;
  const { focus, rows } = homeShelves(shop.home, shelfCards(shop));

  const drawsBlock = hasHomeDraws(draws) ? <HomeDraws key="draws" draws={draws} /> : null;
  const earnBlock = <EarnStrip key="earn" earn={shop.home?.earn} signedIn={signedIn} />;
  const focusBlock: ReactNode = focus.length > 0 && (
    <ProductShelf key="focus" id="shelf-focus" title="限時與限量">
      {focus.map((card) => shelfCard(card, shop, nickname))}
    </ProductShelf>
  );

  return (
    <div className="flex flex-col gap-section-tight">
      {drawsBlock ? [drawsBlock, earnBlock, focusBlock] : [focusBlock, earnBlock]}
      {rows.length > 0 && (
        <section aria-labelledby={COSMETICS_SHELF_ID}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
            <Heading level={2} id={COSMETICS_SHELF_ID}>
              外觀
            </Heading>
            <TextLink href={shopCosmeticsHref("all", false)} className="text-body">
              看全部外觀
            </TextLink>
          </div>
          {rows.map((row) => {
            const headingId = `${COSMETICS_SHELF_ID}-${row.kind}`;
            return (
              <section key={row.kind} aria-labelledby={headingId} className="mt-10">
                <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                  <Heading level={3} id={headingId}>
                    {row.label}
                  </Heading>
                  <TextLink href={shopCosmeticsHref(row.kind, false)} className="text-body text-ink-secondary">
                    看全部<span className="sr-only">{row.label}</span> {row.total} 件
                  </TextLink>
                </div>
                <ProductGrid labelledBy={headingId}>
                  {row.cards.map((card) => shelfCard(card, shop, nickname))}
                </ProductGrid>
              </section>
            );
          })}
        </section>
      )}
      <section aria-labelledby={ICE_CREAMS_SHELF_ID}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <Heading level={2} id={ICE_CREAMS_SHELF_ID}>
            冰炫風
          </Heading>
          <TextLink href={shopViewHref("ice-creams")} className="text-body">
            看冰炫風
          </TextLink>
        </div>
        {shop.iceCampaigns.length > 0 ? (
          <ProductGrid labelledBy={ICE_CREAMS_SHELF_ID}>{iceCampaignCards(shop, signedIn)}</ProductGrid>
        ) : (
          <p className="mt-3 text-body text-ink-secondary">用 {shop.createCost} 點建立一支送給好友，由你兌現。</p>
        )}
      </section>
    </div>
  );
}
