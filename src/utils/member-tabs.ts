import {
  CalendarCheck,
  Clapperboard,
  Coins,
  LayoutDashboard,
  Shirt,
  Sparkles,
  Swords,
  Timer,
  UserRound,
} from "lucide-react";
import { IceCreamIcon } from "@/components/brand/ice-cream-icon";

/** The member page's tabs, in display order; the first is the default. The icon is decorative. */
export const MEMBER_TABS = [
  { value: "overview", label: "總覽", icon: LayoutDashboard },
  { value: "profile", label: "個人資料", icon: UserRound },
  { value: "parties", label: "參加的活動", icon: CalendarCheck },
  { value: "matches", label: "內戰場次", icon: Swords },
  { value: "laps", label: "我的最佳圈", icon: Timer },
  { value: "videos", label: "投稿影片", icon: Clapperboard },
  { value: "points", label: "點數", icon: Coins },
  { value: "ice-creams", label: "冰炫風", icon: IceCreamIcon },
  { value: "cosmetics", label: "收藏", icon: Sparkles },
  { value: "avatar", label: "頭像", icon: Shirt },
] as const;

export type MemberTab = (typeof MEMBER_TABS)[number]["value"];

/** The tab named by `?tab=`; anything missing or unknown is the first tab. */
export function parseMemberTab(value: string | string[] | undefined): MemberTab {
  const tab = MEMBER_TABS.find((item) => item.value === value);
  return tab ? tab.value : MEMBER_TABS[0].value;
}

/** The URL of a tab; the default tab is plain /member. */
export function memberTabHref(tab: MemberTab): string {
  return tab === MEMBER_TABS[0].value ? "/member" : `/member?tab=${tab}`;
}

/**
 * A 點數 tab URL that keeps both of its pagers: `page` (the ledger) and `card` (a long stamp card).
 * Page 1 and an unset card are left out, so the defaults stay plain ?tab=points.
 */
export function pointsTabHref({ page, card }: { page?: number; card?: number }): string {
  const params = new URLSearchParams({ tab: "points" });
  if (page !== undefined && page > 1) params.set("page", String(page));
  if (card !== undefined) params.set("card", String(card));
  return `/member?${params}`;
}

/**
 * The 收藏 tab's kinds (spec member-cosmetics 會員頁「收藏」分頁), in the shop's order.
 */
export const COLLECTION_KINDS = [
  { value: "title", label: "稱號" },
  { value: "frame", label: "玩家框" },
  { value: "stamp", label: "集點卡外觀" },
  { value: "helmet", label: "頭盔" },
  { value: "cup", label: "冰炫風杯" },
] as const;

export type CollectionKind = (typeof COLLECTION_KINDS)[number]["value"];

/**
 * The kind named by `?kind=`; anything missing or unknown is the first kind the member owns something
 * of (counts are display only: the lengths of what the backend sent), else 稱號.
 */
export function parseCollectionKind(
  value: string | string[] | undefined,
  counts: Partial<Record<CollectionKind, number>>,
): CollectionKind {
  const named = COLLECTION_KINDS.find((kind) => kind.value === value);
  if (named) return named.value;
  const first = COLLECTION_KINDS.find((kind) => (counts[kind.value] ?? 0) > 0);
  return first ? first.value : COLLECTION_KINDS[0].value;
}

/** The URL of a 收藏 kind tab, landing on the tab's items. */
export function collectionTabHref(kind: CollectionKind): string {
  return `/member?tab=cosmetics&kind=${kind}#collection-items`;
}
