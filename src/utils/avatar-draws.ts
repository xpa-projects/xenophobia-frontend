import type { AvatarRarity, DrawMethod, DrawPool, DrawPoolStatus, DrawPoolSummary } from "@/types/avatar-draw";
import { formatTaipeiMonthDayTime } from "./datetime";

/** Classes for text, a whole border, and only the bottom edge of a card. */
type RarityLook = { label: string; text: string; border: string; bottom: string };

/** Each rarity's name and colour; the name is always written, so colour is never the only signal. */
export const RARITIES: Record<AvatarRarity, RarityLook> = {
  common: {
    label: "普通",
    text: "text-rarity-common",
    border: "border-rarity-common",
    bottom: "border-b-rarity-common",
  },
  fine: { label: "精良", text: "text-rarity-fine", border: "border-rarity-fine", bottom: "border-b-rarity-fine" },
  rare: { label: "稀有", text: "text-rarity-rare", border: "border-rarity-rare", bottom: "border-b-rarity-rare" },
  epic: { label: "史詩", text: "text-rarity-epic", border: "border-rarity-epic", bottom: "border-b-rarity-epic" },
  legendary: {
    label: "傳說",
    text: "text-rarity-legendary",
    border: "border-rarity-legendary",
    bottom: "border-b-rarity-legendary",
  },
};

/** Lowest first. */
export const RARITY_ORDER = Object.keys(RARITIES) as AvatarRarity[];

/** An unknown code (added later) shows as it is, in the plainest colour. */
export function rarityOf(rarity: string): RarityLook {
  return RARITIES[rarity as AvatarRarity] ?? { ...RARITIES.common, label: rarity };
}

export const DRAW_METHOD_LABELS: Record<DrawMethod, string> = { normal: "一般", small: "小保底", big: "大保底" };

/** A chance the backend sent, in percent: 「54%」, 「1.67%」, 「不到 0.01%」. */
export function formatChance(chance: number): string {
  if (chance > 0 && chance < 0.01) return "不到 0.01%";
  return `${Number(chance.toFixed(2))}%`;
}

/** What a pool holds: 「全部部位」, 「角色：小美」, 「部位：髮型」, 「活動」. */
export function poolScopeText(pool: Pick<DrawPoolSummary, "kind" | "scopeName">): string {
  if (pool.kind === "base") return `角色：${pool.scopeName ?? "—"}`;
  if (pool.kind === "slot") return `部位：${pool.scopeName ?? "—"}`;
  return pool.kind === "event" ? "活動" : "全部部位";
}

export const drawPoolHref = (id: string): string => `/shop/draws/${encodeURIComponent(id)}`;

/** The member's own draws, a list on /shop/draws. */
export const DRAW_HISTORY_ID = "draw-history";

export function drawHistoryHref(page: number): string {
  return `/shop/draws${page > 1 ? `?page=${page}` : ""}#${DRAW_HISTORY_ID}`;
}

/** The 頭像 tab's list of parts waiting for their character. */
export const WAITING_PARTS_ID = "waiting-parts";
export const WAITING_PARTS_HREF = `/member?tab=avatar#${WAITING_PARTS_ID}`;

export const POOL_STATUS_LABELS: Record<DrawPoolStatus, string> = {
  open: "開放中",
  upcoming: "即將開放",
  ended: "已結束",
};

/** 「12/31 23:59 結束」, 「12/24 20:00 開放」, 「12/10 23:59 已結束」; null without a date. */
export function poolTimeText({ status, startsAt, endsAt }: Pick<DrawPoolSummary, "status" | "startsAt" | "endsAt">) {
  if (status === "upcoming") return startsAt && `${formatTaipeiMonthDayTime(startsAt)} 開放`;
  if (!endsAt) return null;
  return `${formatTaipeiMonthDayTime(endsAt)} ${status === "ended" ? "已結束" : "結束"}`;
}

export const DRAW_COLLECTION_HREF = "/shop/draws/collection";
export const DRAW_STAGE_ID = "draw-stage";
/** The pool's table of chances. */
export const DRAW_ODDS_ID = "draw-odds-section";
export const DRAW_PARTS_ID = "draw-parts-section";

/** What a pool's page shows, all of it in the address (spec avatar-draws 試穿, 篩選獎池內容). */
export type DrawPageQuery = {
  /** The outfit, from 0. */
  look: number;
  /** The member's own avatar instead of an outfit. */
  own: boolean;
  /** The part tried on. */
  tryId: string | null;
  slot: string | null;
  rarity: string | null;
  owned: "yes" | "no" | null;
};

type SearchParams = Record<string, string | string[] | undefined>;

export function parseDrawQuery(params: SearchParams): DrawPageQuery {
  const text = (key: string) => {
    const value = params[key];
    return typeof value === "string" && value !== "" ? value : null;
  };
  const look = Number(text("look") ?? 1);
  const owned = text("owned");
  return {
    look: Number.isInteger(look) && look > 0 ? look - 1 : 0,
    own: text("wearer") === "me",
    tryId: text("try"),
    slot: text("slot"),
    rarity: text("rarity"),
    owned: owned === "yes" || owned === "no" ? owned : null,
  };
}

/** A pool's page with some of it changed; what is left at its default stays out of the address. */
export function drawPageHref(
  id: string,
  query: DrawPageQuery,
  change: Partial<DrawPageQuery> = {},
  hash: string = DRAW_STAGE_ID,
): string {
  const { look, own, tryId, slot, rarity, owned } = { ...query, ...change };
  const params = new URLSearchParams();
  if (own) params.set("wearer", "me");
  else if (look > 0) params.set("look", String(look + 1));
  if (tryId) params.set("try", tryId);
  if (slot) params.set("slot", slot);
  if (rarity) params.set("rarity", rarity);
  if (owned) params.set("owned", owned);
  const search = params.toString();
  return `${drawPoolHref(id)}${search ? `?${search}` : ""}#${hash}`;
}

/** The pool's parts under the page's filters. */
export function filterDrawParts(parts: DrawPool["parts"], { slot, rarity, owned }: DrawPageQuery): DrawPool["parts"] {
  return parts.filter(
    (part) =>
      (!slot || part.slot === slot) &&
      (!rarity || part.rarity === rarity) &&
      (!owned || part.owned === (owned === "yes")),
  );
}

/** 「金色翅膀（傳說、小保底）」, for the announcement. */
export function resultText({ part, method }: { part: { name: string; rarity: string }; method: DrawMethod }): string {
  return `${part.name}（${rarityOf(part.rarity).label}${method === "normal" ? "" : `、${DRAW_METHOD_LABELS[method]}`}）`;
}
