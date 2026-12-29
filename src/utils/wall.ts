import type { WallAccess, WallAccessState, WallAuthor, WallKind, WallReply } from "@/types/wall";

export type WallSort = "hot" | "newest";

/** Floating bubbles (the default) or rows. */
export type WallView = "bubbles" | "list";

/** What /wall shows, read from its URL; anything unknown falls back to the defaults. */
export type WallQuery = { kind: WallKind | null; sort: WallSort; page: number; view: WallView };

/** What is open beside the bubbles: a message, and the reply being quoted in it. */
export type WallFocus = { post: string; quote?: string };

/** The panel's id: without JavaScript the address scrolls to it. */
export const WALL_FOCUS_ID = "wall-focus";

type SearchParams = Record<string, string | string[] | undefined>;

export function parseWallPage(value: string | string[] | undefined): number {
  return typeof value === "string" && /^[1-9]\d{0,5}$/.test(value) ? Number(value) : 1;
}

const textParam = (value: string | string[] | undefined) => (typeof value === "string" && value ? value : null);

export const parseWallView = (value: string | string[] | undefined): WallView =>
  value === "list" ? "list" : "bubbles";

/** The message `?post=` opens; rows have no panel, so there it means nothing. */
export function parseWallFocus(params: SearchParams): WallFocus | null {
  const post = textParam(params.post);
  if (!post || parseWallView(params.view) === "list") return null;
  const quote = textParam(params.quote);
  return quote ? { post, quote } : { post };
}

export function parseWallQuery(params: SearchParams): WallQuery {
  return {
    kind: params.kind === "chat" || params.kind === "wish" ? params.kind : null,
    sort: params.sort === "newest" ? "newest" : "hot",
    page: parseWallPage(params.page),
    view: parseWallView(params.view),
  };
}

/** The /wall URL for a query; defaults are left out. */
export function wallHref({ kind, sort, page, view }: WallQuery, focus?: WallFocus): string {
  const params = new URLSearchParams();
  if (kind) params.set("kind", kind);
  if (sort !== "hot") params.set("sort", sort);
  return withPlace("/wall", params, { page, view }, focus);
}

/** The /wall/contributions URL, likewise. */
export function contributionsHref(place: { page: number; view: WallView }, focus?: WallFocus): string {
  return withPlace("/wall/contributions", new URLSearchParams(), place, focus);
}

function withPlace(
  path: string,
  params: URLSearchParams,
  { page, view }: { page: number; view: WallView },
  focus?: WallFocus,
): string {
  if (page > 1) params.set("page", String(page));
  if (view !== "bubbles") params.set("view", view);
  if (focus) params.set("post", focus.post);
  if (focus?.quote) params.set("quote", focus.quote);
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

/** The page after this one, the first again after the last. */
export function nextWallPage(page: number, total: number, pageSize: number): number {
  return page < pagesOf(total, pageSize) ? page + 1 : 1;
}

export const pagesOf = (total: number, pageSize: number) => Math.max(1, Math.ceil(total / pageSize));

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

/** Everyone whose reply was rewarded, once each, in the order they wrote. */
export function contributorsOf(replies: WallReply[]): WallAuthor[] {
  const seen = new Map<string, WallAuthor>();
  for (const { id, author, rewarded } of replies) {
    const who =
      author.kind === "member" ? author.identity.cardRef : author.kind === "anonymous" ? author.label : `reply ${id}`;
    if (rewarded && !seen.has(`${author.kind} ${who}`)) seen.set(`${author.kind} ${who}`, author);
  }
  return [...seen.values()];
}
