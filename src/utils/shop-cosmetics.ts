import { BASE_BOUND_SLOTS } from "@/types/avatar";
import type { ShopHome } from "@/types/ice-cream";
import { COSMETIC_KIND_LABELS } from "@/utils/cosmetics";

/**
 * The point shop's cosmetics shelf (spec point-shop): tabs for the admins' zones and for the four
 * kinds, the sections each tab shows (全部 by kind, a kind by zone with 其他 first, a zone as one),
 * the `?category=` tab and the members' `owned=hide`. Presentation only: an item's kind, its zones
 * and whether the member owns it all come from the backend.
 */

/** The anchor every tab and toggle link jumps to, so the page stays on the cosmetics shelf. */
export const COSMETICS_SHELF_ID = "shelf-cosmetics";

/**
 * The kinds in shelf order; their tab values are the kind codes (zone ids are uuids, never these).
 * `avatar` holds the avatar parts (spec point-shop 外觀貨架的頭像部件卡片), sectioned by slot.
 */
export const KIND_TABS = ["title", "frame", "stamp", "helmet", "cup", "avatar"] as const;

/** The avatar parts' kind on the shelf. */
export const AVATAR_KIND = "avatar";

const KIND_LABELS: Record<string, string> = { ...COSMETIC_KIND_LABELS, [AVATAR_KIND]: "頭像" };

export type ShopCategoryTab = "all" | string;

export type CosmeticGroup<T> = {
  /** A zone id or a kind code. */
  key: string;
  label: string;
  items: T[];
};

type Groupable = { kind: string; categoryIds?: string[] };
type Slotted = Groupable & { slot?: string; slotLabel?: string; slotOrder?: number };
type Ownable = { owned: boolean | null };

/**
 * The tabs after 全部: the admins' zones in their order (an item may be in several, of any kind),
 * then the four kinds in shelf order. Tabs without items are left out; each keeps the backend's
 * order of its items.
 */
export function cosmeticTabs<T extends Groupable>(
  categories: ReadonlyArray<{ id: string; name: string }>,
  items: readonly T[],
): CosmeticGroup<T>[] {
  const zones = categories.map((zone) => ({
    key: zone.id,
    label: zone.name,
    items: items.filter((item) => item.categoryIds?.includes(zone.id) ?? false),
  }));
  return [...zones, ...kindSections(items)].filter((group) => group.items.length > 0);
}

/** 全部 in sections by kind (shelf order), each item once; kinds without items are left out. */
export function kindSections<T extends Groupable>(items: readonly T[]): CosmeticGroup<T>[] {
  return KIND_TABS.map((kind) => ({
    key: kind,
    label: KIND_LABELS[kind],
    items: items.filter((item) => item.kind === kind),
  })).filter((group) => group.items.length > 0);
}

/** The tab named by `?category=`: a group that has items, else 全部. */
export function parseShopCategory(
  value: string | string[] | undefined,
  groups: ReadonlyArray<{ key: string }>,
): ShopCategoryTab {
  return groups.find((group) => group.key === value)?.key ?? "all";
}

/** `owned=hide` counts only for a signed-in member. */
export function parseHideOwned(value: string | string[] | undefined, signedIn: boolean): boolean {
  return signedIn && value === "hide";
}

/** The key of a kind tab's first section, the items in no zone (zone ids are uuids, never this). */
export const NO_ZONE_KEY = "none";

/**
 * A kind tab in sections: 其他 (the kind's items in none of the listed zones) first, then one
 * section per zone in the zones' order with the kind's items in it. An item in two zones is in both
 * sections; ids of zones not in the list count as no zone. Empty sections are left out.
 */
export function zoneSections<T extends Groupable>(
  kind: string,
  categories: ReadonlyArray<{ id: string; name: string }>,
  items: readonly T[],
): CosmeticGroup<T>[] {
  const ofKind = items.filter((item) => item.kind === kind);
  const known = new Set(categories.map((zone) => zone.id));
  const inZone = (item: T, id: string) => item.categoryIds?.includes(id) ?? false;
  return [
    {
      key: NO_ZONE_KEY,
      label: "其他",
      items: ofKind.filter((item) => !(item.categoryIds ?? []).some((id) => known.has(id))),
    },
    ...categories.map((zone) => ({
      key: zone.id,
      label: zone.name,
      items: ofKind.filter((item) => inZone(item, zone.id)),
    })),
  ].filter((group) => group.items.length > 0);
}

/**
 * The 頭像 tab in sections, one per slot in drawing order (the backend's `slotOrder`), each keeping
 * the backend's order of its parts.
 */
export function slotSections<T extends Slotted>(items: readonly T[]): CosmeticGroup<T>[] {
  const parts = items.filter((item) => item.kind === AVATAR_KIND);
  const slots = [...new Set(parts.map((part) => part.slot ?? ""))];
  const orderOf = (slot: string) => parts.find((part) => part.slot === slot)?.slotOrder ?? 99;
  return slots
    .sort((a, b) => orderOf(a) - orderOf(b))
    .map((slot) => ({
      key: `slot-${slot}`,
      label: parts.find((part) => part.slot === slot)?.slotLabel ?? slot,
      items: parts.filter((part) => (part.slot ?? "") === slot),
    }));
}

/**
 * The sections a tab shows: under 全部 the kind sections, under 頭像 the slot sections, under
 * another kind its zone sections, under a zone that zone's tab as one section.
 */
export function sectionsFor<T extends Slotted>(
  current: ShopCategoryTab,
  categories: ReadonlyArray<{ id: string; name: string }>,
  items: readonly T[],
  tabs: readonly CosmeticGroup<T>[],
): CosmeticGroup<T>[] {
  if (current === "all") return kindSections(items);
  if (current === AVATAR_KIND) return slotSections(items);
  if ((KIND_TABS as readonly string[]).includes(current)) return zoneSections(current, categories, items);
  return tabs.filter((group) => group.key === current);
}

/**
 * The sections as shown: with `hideOwned`, collectibles the member owns (`owned === true`) are left
 * out (cups, whose `owned` is null, never are), and sections left empty are dropped.
 */
export function shownGroups<T extends Ownable>(
  groups: readonly CosmeticGroup<T>[],
  hideOwned: boolean,
): CosmeticGroup<T>[] {
  return groups
    .map((group) => ({
      ...group,
      items: hideOwned ? group.items.filter((item) => item.owned !== true) : group.items,
    }))
    .filter((group) => group.items.length > 0);
}

/**
 * The 頭像 tab's `?base=` (spec point-shop 頭像分頁依適用角色篩選): a base the backend listed, only on
 * the 頭像 tab and only with two or more bases; anything else is null (全部).
 */
export function parseShopBase(
  value: string | string[] | undefined,
  current: ShopCategoryTab,
  bases: ReadonlyArray<{ id: string }>,
): string | null {
  if (current !== AVATAR_KIND || bases.length < 2 || typeof value !== "string") return null;
  return bases.some((base) => base.id === value) ? value : null;
}

type BaseBound = { part?: { slot: string; base?: { id?: string } | null } };

/**
 * The sections with the bound slots (spec point-shop 頭像分頁依適用角色篩選) narrowed to the parts
 * that fit `base`: bound to it or to none.
 * Other slots, and every item when `base` is null, stay; sections are dropped later by shownGroups.
 */
export function fittingBase<T extends object>(
  groups: readonly CosmeticGroup<T>[],
  base: string | null,
): CosmeticGroup<T>[] {
  if (!base) return [...groups];
  const fits = (item: T) => {
    const part = "part" in item ? (item as BaseBound).part : undefined;
    if (!part || !BASE_BOUND_SLOTS.includes(part.slot) || !part.base?.id) return true;
    return part.base.id === base;
  };
  return groups.map((group) => ({ ...group, items: group.items.filter(fits) }));
}

/** The level tabs of an upgrade card, by position in the chain (the backend allows three levels). */
export const UPGRADE_LEVEL_LABELS = ["RESTRICTED", "CLASSIFIED", "COVERT"] as const;

type Chainable = Groupable & Ownable & { id: string; upgradeFromId?: string | null };

/**
 * One shelf card: an item alone, or an upgrade chain's listed levels, base first (spec point-shop
 * 外觀升級款的卡片). The card takes its kind and zones from the base, and counts as owned only when
 * every level is (cups, whose `owned` is null, never are), so tabs, sections and 隱藏已擁有 work on
 * cards as they did on items.
 */
export type CosmeticCard<T> = {
  key: string;
  kind: string;
  categoryIds?: string[];
  owned: boolean | null;
  levels: T[];
};

/** Groups the backend's items into cards by `upgradeFromId`, in the order of each card's base. */
export function cosmeticCards<T extends Chainable>(items: readonly T[]): CosmeticCard<T>[] {
  const ids = new Set(items.map((item) => item.id));
  const upgradeOf = new Map<string, T>();
  for (const item of items) {
    if (item.upgradeFromId && ids.has(item.upgradeFromId)) upgradeOf.set(item.upgradeFromId, item);
  }
  return items
    .filter((item) => !item.upgradeFromId || !ids.has(item.upgradeFromId))
    .map((base) => {
      const levels = [base];
      for (let next = upgradeOf.get(base.id); next && levels.length < UPGRADE_LEVEL_LABELS.length;) {
        levels.push(next);
        next = upgradeOf.get(next.id);
      }
      const owned = levels.every((level) => level.owned === true)
        ? true
        : levels.some((level) => level.owned === null)
          ? null
          : false;
      return { key: base.id, kind: base.kind, categoryIds: base.categoryIds, owned, levels };
    });
}

/** One avatar part's card on the 外觀 shelf: groups like a cosmetic card under the kind `avatar`. */
export type AvatarCard<P> = {
  key: string;
  kind: typeof AVATAR_KIND;
  categoryIds?: string[];
  owned: boolean | null;
  slot: string;
  slotLabel: string;
  slotOrder?: number;
  part: P;
};

/** The backend's avatar parts as shelf cards, in its order. */
export function avatarCards<
  P extends {
    id: string;
    slot: string;
    slotLabel: string;
    slotOrder?: number;
    owned: boolean | null;
    categoryIds?: string[];
  },
>(parts: readonly P[]): AvatarCard<P>[] {
  return parts.map((part) => ({
    key: `avatar-${part.id}`,
    kind: AVATAR_KIND,
    categoryIds: part.categoryIds,
    owned: part.owned,
    slot: part.slot,
    slotLabel: part.slotLabel,
    slotOrder: part.slotOrder,
    part,
  }));
}

/** The level a card opens on: the lowest one not owned, else the last (a visitor's is the base). */
export function defaultLevel(levels: ReadonlyArray<Ownable>): number {
  const index = levels.findIndex((level) => level.owned !== true);
  return index === -1 ? levels.length - 1 : index;
}

/**
 * The URL of a tab with the owned toggle, always landing on the cosmetics shelf. `base` (the 頭像
 * tab's 適用角色) is only kept by the 頭像 tab's own links; tab links leave it out.
 */
export function shopCosmeticsHref(category: ShopCategoryTab, hideOwned: boolean, base: string | null = null): string {
  const query = new URLSearchParams(category === "all" ? { view: "looks" } : { category });
  if (base && category === AVATAR_KIND) query.set("base", base);
  if (hideOwned) query.set("owned", "hide");
  return `/shop?${query}#${COSMETICS_SHELF_ID}`;
}

/** Cards a kind shows on the home page while an older backend sends no `home`. */
const FALLBACK_ROW_SIZE = 4;

/**
 * The home page's goods (spec point-shop 首頁的限時與限量, 首頁的各類外觀): the backend's references
 * turned into the shelf's cards, unknown ones left out. A row's `total` is its kind's tab count, so
 * 「看全部 N 件」 says what the tab says.
 */
export function homeShelves<T extends Groupable & { key: string }>(home: ShopHome | undefined, cards: readonly T[]) {
  const kinds = kindSections(cards);
  const byKey = new Map(cards.map((card) => [card.key, card]));
  const cardsOf = (refs: ShopHome["focus"]): T[] =>
    refs.flatMap(({ type, id }) => byKey.get(type === "avatar-part" ? `avatar-${id}` : id) ?? []);
  const shownIn = (kind: CosmeticGroup<T>): T[] =>
    home
      ? cardsOf(home.rows.find((row) => row.kind === kind.key)?.cards ?? [])
      : kind.items.slice(0, FALLBACK_ROW_SIZE);
  return {
    focus: home ? cardsOf(home.focus) : [],
    rows: kinds
      .map((kind) => ({ kind: kind.key, label: kind.label, total: kind.items.length, cards: shownIn(kind) }))
      .filter((row) => row.cards.length > 0),
  };
}
