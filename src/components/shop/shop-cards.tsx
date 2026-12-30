import type { ReactNode } from "react";
import { buyAvatarPartAction, buyCosmeticAction, equipCosmeticAction } from "@/app/member/actions";
import { AvatarImage } from "@/components/avatar/avatar-image";
import { CosmeticPreview } from "@/components/cosmetics/cosmetic-preview";
import { BuyAvatarPartForm } from "@/components/shop/buy-avatar-part-form";
import { BuyCosmeticForm } from "@/components/shop/buy-cosmetic-form";
import { HelmetOnAvatar } from "@/components/shop/helmet-on-avatar";
import { paletteCardParts } from "@/components/shop/palette-preview";
import { ProductCard, type ProductCardProps, ShelfStatus } from "@/components/shop/product-card";
import { signIn } from "@/components/shop/sign-in-link";
import { UpgradeProductCard } from "@/components/shop/upgrade-product-card";
import { type AvatarCanvas, type AvatarView, FACE_SLOTS, type ShopAvatarPart } from "@/types/avatar";
import type { CosmeticLook, ShopCosmetic } from "@/types/cosmetic";
import type { Shop } from "@/types/ice-cream";
import { cosmeticTerms } from "@/utils/cosmetics";
import { formatTaipeiMonthDayTime } from "@/utils/datetime";
import { type AvatarCard, avatarCards, type CosmeticCard, cosmeticCards, defaultLevel } from "@/utils/shop-cosmetics";

/**
 * The cards of the shop's goods, the same on its home page and on the 外觀 view (spec point-shop
 * 商店首頁的區塊). Server Components: the Server Actions are bound here.
 */

/** A card on the 外觀 shelf: a cosmetic (or upgrade chain), or an avatar part. */
export type ShelfCard = CosmeticCard<ShopCosmetic> | AvatarCard<ShopAvatarPart>;

/** Every cosmetic and avatar part the shop lists, in the backend's order. */
export function shelfCards(shop: Shop): ShelfCard[] {
  return [...cosmeticCards(shop.cosmetics ?? []), ...(shop.avatarCanvas ? avatarCards(shop.avatarParts ?? []) : [])];
}

/**
 * One card. `nickname` is the member's own, previewed in frames (null for visitors); `scope` (the
 * section's key) keeps ids unique when a card shows twice on a page.
 */
export function shelfCard(card: ShelfCard, shop: Shop, nickname: string | null, scope?: string): ReactNode {
  return "part" in card
    ? avatarPartCard(card.part, shop.avatarCanvas as AvatarCanvas, scope)
    : cosmeticCard(card, nickname, shop.avatarWearer ?? null, scope);
}

/**
 * A cosmetic card's action: its start of sale while it is a teaser (for members and visitors
 * alike, no button), buy, 已擁有 (collectibles), 已售完, or a sign-in for visitors. An upgrade level
 * (`below` = the level under it) says 需先擁有「X」 while the backend says the member lacks it, else
 * its button is 升級.
 */
function cosmeticAction(item: ShopCosmetic, scope?: string, below?: ShopCosmetic) {
  if (item.upcoming && item.saleStartsAt) {
    return <ShelfStatus kind="upcoming">{formatTaipeiMonthDayTime(item.saleStartsAt)} 開賣</ShelfStatus>;
  }
  const owned = item.owned === true;
  if (!owned && item.soldOut) return <ShelfStatus kind="soldOut">已售完</ShelfStatus>;
  if (item.owned === null && item.stock === null) return signIn("登入會員後即可購買");
  if (!owned && item.requires) {
    return <p className="text-body text-ink-secondary">需先擁有「{item.requires.name}」</p>;
  }
  return (
    <BuyCosmeticForm
      buy={buyCosmeticAction.bind(null, item.id, item.price)}
      owned={owned}
      itemId={item.id}
      idPrefix={scope}
      name={item.name}
      price={item.price}
      kind={item.kind}
      upgradeFromName={item.upgradeFromId ? below?.name : undefined}
      purchase={item.purchase}
      equip={item.kind === "cup" ? undefined : equipCosmeticAction.bind(null, item.kind, item.id)}
    />
  );
}

/** 「12/31 停售」 from a Taiwan date. */
function saleEndText(date: string): string {
  const [, month, day] = date.split("-");
  return `${Number(month)}/${Number(day)} 停售`;
}

/** A cosmetic card's terms: its kind, then the member's cups in stock and the last day of sale. */
function cosmeticTermsOf(item: ShopCosmetic): string[] {
  return [
    cosmeticTerms(item.kind),
    ...(item.stock === null ? [] : [`庫存 ${item.stock}`]),
    ...(item.saleEndsOn ? [saleEndText(item.saleEndsOn)] : []),
  ];
}

/** A limited item's meter (copies left of the limit); nothing for unlimited ones. */
function stockOf(item: ShopCosmetic): { remaining: number; limit: number } | undefined {
  if (item.stockLimit === null || item.stockLimit === undefined) return undefined;
  return { remaining: item.remaining ?? 0, limit: item.stockLimit };
}

/** One cosmetic's card contents (a whole card, or one level of an upgrade card). */
function cosmeticCardProps(
  item: ShopCosmetic,
  nickname: string | null,
  wearer: AvatarView | null,
  scope?: string,
  below?: ShopCosmetic,
): ProductCardProps {
  const id = scope ? `product-cosmetic-${scope}-${item.id}` : `product-cosmetic-${item.id}`;
  // A helmet with avatar art offers 戴在頭像上 in each palette's colours (spec point-shop 頭盔卡片的頭像預覽).
  const decorate =
    item.onAvatar && wearer
      ? (look: CosmeticLook) => <HelmetOnAvatar name={item.name} look={look} wearer={wearer} />
      : undefined;
  const palettes = paletteCardParts({
    id,
    kind: item.kind,
    name: item.name,
    look: item.look,
    palettes: item.palettes,
    sampleName: nickname,
    decorate,
  });
  const plain = <CosmeticPreview kind={item.kind} look={item.look} sampleName={nickname} />;
  return {
    id,
    picture:
      palettes?.picture ??
      (decorate ? (
        <div className="flex flex-col items-center gap-3">
          {plain}
          {decorate(item.look)}
        </div>
      ) : (
        plain
      )),
    pictureOverlay: palettes?.pictureOverlay,
    name: item.name,
    price: `${item.price} 點`,
    terms: cosmeticTermsOf(item),
    tag: item.stockLimit ? `限量 ${item.stockLimit} 份` : undefined,
    stock: stockOf(item),
    soldOut: item.soldOut === true,
    action: cosmeticAction(item, scope, below),
    extra: palettes?.extra,
  };
}

/**
 * One card on the shelf (the same under 全部 and under its category's tab); a frame previews
 * `nickname`. A chain of levels is an UpgradeProductCard, a single item a ProductCard. `scope` (the
 * section's key) keeps ids unique when a card in two zones shows twice on a kind tab.
 */
function cosmeticCard(
  card: CosmeticCard<ShopCosmetic>,
  nickname: string | null,
  wearer: AvatarView | null,
  scope?: string,
) {
  if (card.levels.length === 1) {
    return <ProductCard key={card.key} {...cosmeticCardProps(card.levels[0], nickname, wearer, scope)} />;
  }
  return (
    <UpgradeProductCard
      key={card.key}
      idPrefix={scope ? `${scope}-${card.key}` : card.key}
      baseName={card.levels[0].name}
      defaultIndex={defaultLevel(card.levels)}
      levels={card.levels.map((item, index) => ({
        key: item.id,
        ...cosmeticCardProps(item, nickname, wearer, scope, card.levels[index - 1]),
      }))}
    />
  );
}

/** An older backend sends no `picture`: the part over its backdrop, else over its own base. */
function olderPicture(part: ShopAvatarPart) {
  const imageUrl = part.backdrop !== undefined ? part.backdrop : (part.base?.imageUrl ?? null);
  const own = { slot: part.slot, imageUrl: part.imageUrl };
  return imageUrl ? [{ slot: "base", imageUrl }, own] : [own];
}

/** An avatar part card's action: its start while a teaser, 已售完, a sign-in, or buy / 已擁有. */
function avatarPartAction(part: ShopAvatarPart, scope?: string) {
  if (part.upcoming && part.saleStartsAt) {
    return <ShelfStatus kind="upcoming">{formatTaipeiMonthDayTime(part.saleStartsAt)} 開賣</ShelfStatus>;
  }
  if (part.owned !== true && part.soldOut) return <ShelfStatus kind="soldOut">已售完</ShelfStatus>;
  if (part.owned === null) return signIn("登入會員後即可購買");
  return (
    <BuyAvatarPartForm
      buy={buyAvatarPartAction.bind(null, part.id, part.price, part.name)}
      part={part}
      idPrefix={scope}
    />
  );
}

/**
 * One avatar part's card on the 外觀 shelf (spec point-shop 外觀貨架的頭像部件卡片): pictured on the
 * avatar canvas over a base (spec member-avatar 部件圖示的襯底; face parts as the face square), with
 * the limited tag and meter, the last day of sale and the action from the backend.
 */
function avatarPartCard(part: ShopAvatarPart, canvas: AvatarCanvas, scope?: string) {
  const id = scope ? `product-avatar-part-${scope}-${part.id}` : `product-avatar-part-${part.id}`;
  const limit = part.stockLimit ?? null;
  return (
    <ProductCard
      key={`avatar-${part.id}`}
      id={id}
      picture={
        <AvatarImage
          avatar={{ canvas, layers: part.picture ?? olderPicture(part) }}
          crop={FACE_SLOTS.has(part.slot) ? "face" : "full"}
          className="size-32"
        />
      }
      name={part.name}
      price={`${part.price} 點`}
      terms={[
        `頭像・${part.slotLabel}`,
        ...(part.base ? [`適用：${part.base.name}`] : []),
        "永久",
        ...(part.saleEndsOn ? [saleEndText(part.saleEndsOn)] : []),
      ]}
      tag={limit ? `限量 ${limit} 份` : undefined}
      stock={limit ? { remaining: part.remaining ?? 0, limit } : undefined}
      soldOut={part.soldOut === true}
      action={avatarPartAction(part, scope)}
    />
  );
}
