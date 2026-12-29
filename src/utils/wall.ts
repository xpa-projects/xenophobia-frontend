import type { WallAccess, WallAccessState, WallAuthor, WallKind } from "@/types/wall";

export type WallSort = "hot" | "newest";

/** What /wall shows, read from its URL; anything unknown falls back to the defaults. */
export type WallQuery = { kind: WallKind | null; sort: WallSort; page: number };

type SearchParams = Record<string, string | string[] | undefined>;

export function parseWallPage(value: string | string[] | undefined): number {
  return typeof value === "string" && /^[1-9]\d{0,5}$/.test(value) ? Number(value) : 1;
}

export function parseWallQuery(params: SearchParams): WallQuery {
  return {
    kind: params.kind === "chat" || params.kind === "wish" ? params.kind : null,
    sort: params.sort === "newest" ? "newest" : "hot",
    page: parseWallPage(params.page),
  };
}

/** The /wall URL for a query; defaults are left out. */
export function wallHref({ kind, sort, page }: WallQuery): string {
  const params = new URLSearchParams();
  if (kind) params.set("kind", kind);
  if (sort !== "hot") params.set("sort", sort);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/wall?${query}` : "/wall";
}

export const WALL_KIND_LABELS: Record<WallKind, string> = { chat: "閒聊", wish: "許願" };

export const WALL_SORT_LABELS: Record<WallSort, string> = { hot: "熱門", newest: "最新" };

export const WALL_POST_MAX = 100;
export const WALL_REPLY_MAX = 300;

export const WALL_REPORT_CATEGORIES = [
  { value: "inappropriate", label: "不當內容" },
  { value: "harassment", label: "攻擊他人" },
  { value: "personal-data", label: "洩漏個資" },
  { value: "advertising", label: "廣告" },
  { value: "other", label: "其他" },
];

const REASONS: Record<"posting" | "voting" | "reporting", Record<Exclude<WallAccessState, "allowed">, string>> = {
  posting: { paused: "塗鴉牆留言目前暫停", denied: "目前的角色不能在塗鴉牆留言" },
  voting: { paused: "塗鴉牆按讚目前暫停", denied: "目前的角色不能對塗鴉牆按讚" },
  reporting: { paused: "塗鴉牆檢舉目前暫停", denied: "目前的角色不能檢舉塗鴉牆" },
};

/** Why a feature cannot be used now, or null when it can. */
export function wallBlockedReason(access: WallAccess, feature: "posting" | "voting" | "reporting"): string | null {
  const state = access[feature];
  return state === "allowed" ? null : REASONS[feature][state];
}

/** Why nothing can be reported now, today's limit included. */
export function reportBlockedReason(access: WallAccess): string | null {
  return wallBlockedReason(access, "reporting") ?? (access.reportsLeftToday > 0 ? null : "今天的檢舉次數已用完");
}

/** The words for a writer, where there is only room for a name. */
export function wallAuthorName(author: WallAuthor): string {
  if (author.kind === "member") return author.identity.nickname;
  return author.kind === "anonymous" ? author.label : "已離開的會員";
}
