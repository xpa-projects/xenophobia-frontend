import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { TextLink } from "@/components/brand/text-link";
import { Heading } from "@/components/brand/typography";
import { AvatarBaseLinks } from "@/components/shop/avatar-base-links";
import { ProductGrid, ProductShelf } from "@/components/shop/product-card";
import { shelfCard, shelfCards, type ShelfCard } from "@/components/shop/shop-cards";
import { ShopCosmeticTabs } from "@/components/shop/shop-cosmetic-tabs";
import type { Shop } from "@/types/ice-cream";
import {
  AVATAR_KIND,
  COSMETICS_SHELF_ID,
  cosmeticTabs,
  fittingBase,
  parseHideOwned,
  parseShopBase,
  parseShopCategory,
  sectionsFor,
  shopCosmeticsHref,
  shownGroups,
} from "@/utils/shop-cosmetics";

/**
 * The cosmetics shelf (spec point-shop): tabs for the admins' zones, then the four kinds; the
 * member's 隱藏已擁有; under 全部 one section per kind (each item once), under a kind 其他 and then
 * one section per zone (an item in two zones in both). Each section is a native `<details open>`
 * whose summary holds its h3, so it folds without JavaScript and starts open. A single section needs
 * no heading of its own: the shelf's heading names the grid. Frames preview the member's own
 * nickname (null for visitors: 「你的名字」).
 */
export function LooksShelf({
  shop,
  query,
  nickname,
}: {
  shop: Shop;
  query: { category?: string | string[]; owned?: string | string[]; base?: string | string[] };
  nickname: string | null;
}) {
  const signedIn = nickname !== null;
  const canvas = shop.avatarCanvas;
  const items = shelfCards(shop);
  const card = (item: ShelfCard, scope?: string) => shelfCard(item, shop, nickname, scope);
  const groups = cosmeticTabs(shop.cosmeticCategories ?? [], items);
  const current = parseShopCategory(query.category, groups);
  const hideOwned = parseHideOwned(query.owned, signedIn);
  const bases = canvas ? (shop.avatarBases ?? []) : [];
  const base = parseShopBase(query.base, current, bases);
  const shown = shownGroups(
    fittingBase(sectionsFor(current, shop.cosmeticCategories ?? [], items, groups), base),
    hideOwned,
  );

  let body: ReactNode;
  if (items.length === 0) {
    body = (
      <ProductGrid labelledBy={COSMETICS_SHELF_ID}>
        <li className="col-span-full text-body text-ink-secondary">目前沒有外觀商品</li>
      </ProductGrid>
    );
  } else if (shown.length === 0) {
    body = (
      <p className="mt-6 flex flex-wrap items-baseline gap-x-4 gap-y-2 text-body text-ink-secondary">
        這類外觀你都擁有了
        <TextLink href={shopCosmeticsHref(current, false, base)}>顯示已擁有</TextLink>
      </p>
    );
  } else if (shown.length === 1) {
    body = <ProductGrid labelledBy={COSMETICS_SHELF_ID}>{shown[0].items.map((item) => card(item))}</ProductGrid>;
  } else {
    body = shown.map((group) => {
      const headingId = `${COSMETICS_SHELF_ID}-${group.key}`;
      return (
        <section key={group.key} aria-labelledby={headingId} className="mt-10">
          <details open className="group/section">
            <summary className="flex cursor-pointer list-none items-baseline gap-3 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-signal [&::-webkit-details-marker]:hidden">
              <Heading level={3} id={headingId}>
                {group.label}
              </Heading>
              <span className="font-mono text-caption text-ink-muted">
                {group.items.length}
                <span className="sr-only"> 件</span>
              </span>
              <ChevronDown
                aria-hidden="true"
                className="ml-auto size-5 shrink-0 -rotate-90 self-center text-ink-secondary group-open/section:rotate-0 motion-safe:transition-transform"
              />
            </summary>
            <ProductGrid labelledBy={headingId}>{group.items.map((item) => card(item, group.key))}</ProductGrid>
          </details>
        </section>
      );
    });
  }

  return (
    <ProductShelf id={COSMETICS_SHELF_ID} title="外觀" grid={false}>
      {groups.length > 0 && (
        <ShopCosmeticTabs
          groups={groups}
          total={items.length}
          current={current}
          hideOwned={hideOwned}
          signedIn={signedIn}
          base={base}
        />
      )}
      {current === AVATAR_KIND && canvas && bases.length >= 2 && (
        <AvatarBaseLinks bases={bases} canvas={canvas} current={base} hideOwned={hideOwned} />
      )}
      {body}
    </ProductShelf>
  );
}
