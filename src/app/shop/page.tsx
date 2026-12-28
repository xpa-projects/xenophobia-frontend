import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-metadata";
import type { ReactNode } from "react";
import { CalendarCheck, ChevronDown, Flame, Gift } from "lucide-react";
import {
  buyAvatarPartAction,
  buyCosmeticAction,
  claimIceCampaignAction,
  claimPointCampaignAction,
  claimQuestAction,
  equipCosmeticAction,
} from "@/app/member/actions";
import { PageHeader } from "@/components/brand/page-header";
import { Section } from "@/components/brand/section";
import { TextLink } from "@/components/brand/text-link";
import { CosmeticPreview } from "@/components/cosmetics/cosmetic-preview";
import { FriendActionButton } from "@/components/member/friend-forms";
import { Heading } from "@/components/brand/typography";
import { BuyCosmeticForm } from "@/components/shop/buy-cosmetic-form";
import { BuyAvatarPartForm } from "@/components/shop/buy-avatar-part-form";
import { AvatarImage } from "@/components/avatar/avatar-image";
import { type AvatarCanvas, type AvatarView, FACE_SLOTS, type ShopAvatarPart } from "@/types/avatar";
import type { Shop } from "@/types/ice-cream";
import {
  ProductCard,
  type ProductCardProps,
  ProductGrid,
  ProductShelf,
  ShelfStatus,
} from "@/components/shop/product-card";
import { HelmetOnAvatar } from "@/components/shop/helmet-on-avatar";
import { paletteCardParts } from "@/components/shop/palette-preview";
import { UpgradeProductCard } from "@/components/shop/upgrade-product-card";
import { ShopBalance } from "@/components/shop/shop-balance";
import { AvatarBaseLinks } from "@/components/shop/avatar-base-links";
import { ShopCosmeticTabs } from "@/components/shop/shop-cosmetic-tabs";
import { DrawsEntry } from "@/components/shop/draws-entry";
import { ShopJumpNav } from "@/components/shop/shop-jump-nav";
import { fetchMemberProfile } from "@/lib/member-session";
import { fetchShop } from "@/lib/public-content-client";
import type { CosmeticLook, ShopCosmetic } from "@/types/cosmetic";
import type { ShopQuest } from "@/types/quest";
import { cosmeticTerms } from "@/utils/cosmetics";
import { formatTaipeiMonthDayTime } from "@/utils/datetime";
import { questIcon } from "@/utils/quests";
import { QuestGoalLink } from "@/components/member/quest-goal-link";
import {
  type AvatarCard,
  AVATAR_KIND,
  avatarCards,
  fittingBase,
  COSMETICS_SHELF_ID,
  type CosmeticCard,
  cosmeticCards,
  cosmeticTabs,
  defaultLevel,
  parseHideOwned,
  parseShopBase,
  parseShopCategory,
  sectionsFor,
  shopCosmeticsHref,
  shownGroups,
} from "@/utils/shop-cosmetics";

/** A card on the 外觀 shelf: a cosmetic (or upgrade chain), or an avatar part. */
type ShelfCard = CosmeticCard<ShopCosmetic> | AvatarCard<ShopAvatarPart>;

export const metadata: Metadata = pageMetadata({
  title: "Shop",
  description: "XenoPhobiA 點數商店：限定冰炫風、每日簽到、連續簽到活動、新手任務與外觀。",
  path: "/shop",
});

const dateText = (date: string) => date.replaceAll("-", "/");

const PICTURE_CLASSES = "size-14";

/** A quest card's action, from the backend's state (null for visitors). */
function questAction(quest: ShopQuest, signIn: (label: string) => ReactNode) {
  if (quest.state === null) return signIn("登入會員後即可領取");
  if (quest.state === "claimable") {
    return <FriendActionButton action={claimQuestAction.bind(null, quest.code)} label="領取" primary />;
  }
  if (quest.state === "claimed") return <ShelfStatus kind="done">已領取</ShelfStatus>;
  return <QuestGoalLink code={quest.code} />;
}

/**
 * A cosmetic card's action: its start of sale while it is a teaser (for members and visitors
 * alike, no button), buy, 已擁有 (collectibles), 已售完, or a sign-in for visitors. An upgrade level
 * (`below` = the level under it) says 需先擁有「X」 while the backend says the member lacks it, else
 * its button is 升級.
 */
function cosmeticAction(
  item: ShopCosmetic,
  signIn: (label: string) => ReactNode,
  scope?: string,
  below?: ShopCosmetic,
) {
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
  signIn: (label: string) => ReactNode,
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
    action: cosmeticAction(item, signIn, scope, below),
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
  signIn: (label: string) => ReactNode,
  nickname: string | null,
  wearer: AvatarView | null,
  scope?: string,
) {
  if (card.levels.length === 1) {
    return <ProductCard key={card.key} {...cosmeticCardProps(card.levels[0], signIn, nickname, wearer, scope)} />;
  }
  return (
    <UpgradeProductCard
      key={card.key}
      idPrefix={scope ? `${scope}-${card.key}` : card.key}
      baseName={card.levels[0].name}
      defaultIndex={defaultLevel(card.levels)}
      levels={card.levels.map((item, index) => ({
        key: item.id,
        ...cosmeticCardProps(item, signIn, nickname, wearer, scope, card.levels[index - 1]),
      }))}
    />
  );
}

/**
 * The cosmetics shelf (spec point-shop): tabs for the admins' zones, then the four kinds; the
 * member's 隱藏已擁有; under 全部 one section per kind (each item once), under a kind 其他 and then
 * one section per zone (an item in two zones in both). Each section is a native `<details open>`
 * whose summary holds its h3, so it folds without JavaScript and starts open. A single section needs
 * no heading of its own: the shelf's heading names the grid. Frames preview the member's own
 * nickname (null for visitors: 「你的名字」).
 */
function CosmeticsShelf({
  shop,
  query,
  nickname,
  signIn,
}: {
  shop: Shop;
  query: { category?: string | string[]; owned?: string | string[]; base?: string | string[] };
  nickname: string | null;
  signIn: (label: string) => ReactNode;
}) {
  const signedIn = nickname !== null;
  const canvas = shop.avatarCanvas;
  const items: ShelfCard[] = [
    ...cosmeticCards(shop.cosmetics ?? []),
    ...(canvas ? avatarCards(shop.avatarParts ?? []) : []),
  ];
  const card = (item: ShelfCard, scope?: string) =>
    "part" in item
      ? avatarPartCard(item.part, canvas as AvatarCanvas, signIn, scope)
      : cosmeticCard(item, signIn, nickname, shop.avatarWearer ?? null, scope);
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

/** The base the card draws a part over: the backend's backdrop, else (older backend) the part's own base. */
function backdropLayer(part: ShopAvatarPart) {
  const imageUrl = part.backdrop !== undefined ? part.backdrop : (part.base?.imageUrl ?? null);
  return imageUrl ? [{ slot: "base", imageUrl }] : [];
}

/** An avatar part card's action: its start while a teaser, 已售完, a sign-in, or buy / 已擁有. */
function avatarPartAction(part: ShopAvatarPart, signIn: (label: string) => ReactNode, scope?: string) {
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
function avatarPartCard(
  part: ShopAvatarPart,
  canvas: AvatarCanvas,
  signIn: (label: string) => ReactNode,
  scope?: string,
) {
  const id = scope ? `product-avatar-part-${scope}-${part.id}` : `product-avatar-part-${part.id}`;
  const limit = part.stockLimit ?? null;
  return (
    <ProductCard
      key={`avatar-${part.id}`}
      id={id}
      picture={
        <AvatarImage
          avatar={{ canvas, layers: [...backdropLayer(part), { slot: part.slot, imageUrl: part.imageUrl }] }}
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
      action={avatarPartAction(part, signIn, scope)}
    />
  );
}

/**
 * The point shop, open to everyone: square product cards on two shelves, each under its heading.
 * 冰炫風 holds the limited ice creams running now (tagged 期間限定; members claim one each per period)
 * and issuing your own; 點數任務 holds the ways to earn points: daily check-in, the running streak
 * campaign and the newbie quests (tagged 新手任務); 外觀 holds the cosmetics on sale (titles, player
 * room frames, stamp cards, helmets, ice cream cups and avatar parts, each previewed). Everything, quest states and what a
 * member owns included, comes from the backend.
 */
export default async function ShopPage({ searchParams }: PageProps<"/shop">) {
  const [shop, profile, query] = await Promise.all([fetchShop(), fetchMemberProfile(), searchParams]);
  const signIn = (label: string) => <TextLink href="/member/login">{label}</TextLink>;
  const checkInLink = profile ? <TextLink href="/member?tab=points">前往簽到</TextLink> : signIn("登入會員後即可簽到");

  return (
    <main id="main">
      <Section spacing="tight" labelledBy="page-title">
        <PageHeader
          eyebrow="SHOP / POINTS"
          title="點數商店"
          description="簽到攢點數，換點好料。限定冰炫風手刀搶，自己發的冰炫風送朋友。"
          actions={<TextLink href="/ice-creams">冰炫風成長史冊</TextLink>}
        />
        <ShopJumpNav />
        <DrawsEntry openPools={shop.avatarDraws?.openPools ?? 0} />
      </Section>

      <Section spacing="tight">
        <div className="flex flex-col gap-section-tight">
          <ProductShelf id="shelf-ice-creams" title="冰炫風">
            {shop.iceCampaigns.map((campaign) => (
              <ProductCard
                key={campaign.id}
                id={`product-${campaign.id}`}
                tag="期間限定"
                name={`${campaign.title}・冰炫風`}
                price="免費"
                terms={["每人限兌換一次", `${dateText(campaign.endDate)} 結束`]}
                action={
                  !profile ? (
                    signIn("登入會員後即可兌換")
                  ) : campaign.claimed ? (
                    <ShelfStatus kind="done">已兌換</ShelfStatus>
                  ) : (
                    <FriendActionButton action={claimIceCampaignAction.bind(null, campaign.id)} label="兌換" primary />
                  )
                }
              />
            ))}
            <ProductCard
              id="product-create"
              name="冰炫風"
              price={`${shop.createCost} 點`}
              terms={["送給好友", "由你兌現"]}
              action={
                profile ? (
                  <TextLink href="/member?tab=ice-creams">到我的冰炫風建立</TextLink>
                ) : (
                  signIn("登入會員後即可建立")
                )
              }
            />
          </ProductShelf>
          <ProductShelf id="shelf-tasks" title="點數任務" dense>
            {(shop.pointCampaigns ?? []).map((campaign) => (
              <ProductCard
                dense
                key={campaign.id}
                id={`product-point-campaign-${campaign.id}`}
                tag="期間限定"
                picture={<Gift aria-hidden="true" className={PICTURE_CLASSES} />}
                name={campaign.title}
                price={`+${campaign.points} 點`}
                terms={["每人限領一次", `${dateText(campaign.endDate)} 結束`]}
                action={
                  !profile ? (
                    signIn("登入會員後即可領取")
                  ) : (
                    <FriendActionButton
                      action={claimPointCampaignAction.bind(null, campaign.id)}
                      label="領取"
                      primary
                      done={campaign.claimed ? <ShelfStatus kind="done">已領取</ShelfStatus> : undefined}
                    />
                  )
                }
              />
            ))}
            <ProductCard
              dense
              id="product-checkin"
              picture={<CalendarCheck aria-hidden="true" className={PICTURE_CLASSES} />}
              name="每日簽到"
              price={`+${shop.checkin.points} 點`}
              terms={["每天一次（台灣時間）"]}
              action={checkInLink}
            />
            {shop.streakCampaign && (
              <ProductCard
                dense
                id="product-streak"
                picture={<Flame aria-hidden="true" className={PICTURE_CLASSES} />}
                name={shop.streakCampaign.title}
                price="+1 點"
                terms={[
                  `連續簽到滿 ${shop.streakCampaign.requiredDays} 天`,
                  `${dateText(shop.streakCampaign.endDate)} 結束`,
                ]}
                action={checkInLink}
              />
            )}
            {(shop.quests ?? []).map((quest) => {
              const Icon = questIcon(quest.code);
              return (
                <ProductCard
                  dense
                  key={quest.code}
                  id={`product-quest-${quest.code}`}
                  tag="新手任務"
                  picture={<Icon aria-hidden="true" className={PICTURE_CLASSES} />}
                  name={quest.title}
                  price={`+${quest.points} 點`}
                  terms={[quest.description, "每人限領一次"]}
                  action={questAction(quest, signIn)}
                />
              );
            })}
          </ProductShelf>
          <CosmeticsShelf shop={shop} query={query} nickname={profile?.nickname ?? null} signIn={signIn} />
        </div>
      </Section>
      {shop.balance !== null && <ShopBalance balance={shop.balance} />}
    </main>
  );
}
