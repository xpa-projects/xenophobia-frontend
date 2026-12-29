/**
 * The point shop's views (spec point-shop 商店分頁): `/shop` is its home page, `?view=` the others.
 * 外觀補給 is a page of its own (/shop/draws) that shows the same tabs.
 */
export type ShopView = "home" | "looks" | "ice-creams" | "earn";

/**
 * The shelves' ids. The home page's blocks carry the same ones, because messages already published
 * link to /shop#shelf-tasks and a server never sees the part after `#` (spec 商店的舊網址).
 */
export const TASKS_SHELF_ID = "shelf-tasks";
export const ICE_CREAMS_SHELF_ID = "shelf-ice-creams";

type Query = Record<string, string | string[] | undefined>;

const OTHER_VIEWS: readonly string[] = ["looks", "ice-creams", "earn"];
/** The 外觀 view's own settings: an address from before the views existed carries only these. */
const LOOKS_SETTINGS = ["category", "owned", "base"];

export function parseShopView(query: Query): ShopView {
  const { view } = query;
  if (view === undefined) return LOOKS_SETTINGS.some((key) => query[key] !== undefined) ? "looks" : "home";
  return typeof view === "string" && OTHER_VIEWS.includes(view) ? (view as ShopView) : "home";
}

export function shopViewHref(view: ShopView): string {
  return view === "home" ? "/shop" : `/shop?view=${view}`;
}

/** 「2026/12/25」 from a Taiwan date. */
export const shopDateText = (date: string): string => date.replaceAll("-", "/");
