import type { AvatarRarity, DrawMethod, DrawPoolSummary } from "@/types/avatar-draw";

/** Each rarity's name and colour; the name is always written, so colour is never the only signal. */
export const RARITIES: Record<AvatarRarity, { label: string; text: string; border: string }> = {
  common: { label: "普通", text: "text-rarity-common", border: "border-rarity-common" },
  fine: { label: "精良", text: "text-rarity-fine", border: "border-rarity-fine" },
  rare: { label: "稀有", text: "text-rarity-rare", border: "border-rarity-rare" },
  epic: { label: "史詩", text: "text-rarity-epic", border: "border-rarity-epic" },
  legendary: { label: "傳說", text: "text-rarity-legendary", border: "border-rarity-legendary" },
};

/** An unknown code (added later) shows as it is, in the plainest colour. */
export function rarityOf(rarity: string): { label: string; text: string; border: string } {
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
