import { connection } from "next/server";
import { cache } from "react";
import { forwardedForHeader } from "@/lib/forwarded-for";
import { memberToken } from "@/lib/member-session";
import type { PublicQueue } from "@/types/queue";
import type { MembersOnlyParty, PartyDetail, PartyListItem, UpcomingPartyResponse } from "@/types/party";
import type { AboutContent } from "@/types/about";
import type { LegalDocument, LegalKey } from "@/types/legal";
import type { Legends } from "@/types/legends";
import type { RaceChampionshipDetail, RaceChampionshipSummary } from "@/types/race-championship";
import type { LapBoard, TrackSummary } from "@/types/race-leaderboard";
import type { CompletedMatch, LadderEntry, MatchDetail, MatchList, MatchSummary, PublicCsMap } from "@/types/match";
import type { DrawPool, DrawPools, DrawPreview } from "@/types/avatar-draw";
import type { Shop } from "@/types/ice-cream";
import type { NewsCategory, NewsItem, NewsPage } from "@/types/news";
import type { Guide, GuideSummary } from "@/types/guide";

export type {
  NextParty,
  PartySummary,
  UpcomingPartyResponse,
  SubParty,
  PartyListItem,
  PartyDetail,
  PartyListFilters,
} from "@/types/party";
export type { AboutContent, ContactInfo, Game, Milestone, TeamProfile } from "@/types/about";

/**
 * Server Components fetch the backend directly. BACKEND_URL wins (it can be an
 * internal address); otherwise fall back to the public URL. Read per call so
 * tests and runtime config changes take effect.
 */
export function backendBaseUrl(): string {
  return process.env.BACKEND_URL ?? process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:3001";
}

type RequestOptions = {
  /**
   * Send the signed-in member's token, for content the backend shows only to members (members-only
   * parties and their titles on matches). Without a valid one the backend answers as to a visitor.
   */
  asMember?: boolean;
};

async function backendGet(path: string, { asMember = false }: RequestOptions = {}): Promise<Response> {
  // Backend content is edited in the admin, so never prerender it at build time: wait for
  // a request (connection) and fetch uncached, so edits show on the next visit.
  await connection();
  // Pass the visitor's address on, so the backend's rate limit counts visitors, not this server.
  const headers: Record<string, string> = { ...(await forwardedForHeader()) };
  const token = asMember ? await memberToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;
  return fetch(`${backendBaseUrl()}${path}`, { headers });
}

/** Fetches JSON from the backend: `null` on 404, throws on any other failed response. */
async function getJson<T>(path: string, options?: RequestOptions): Promise<T | null> {
  const response = await backendGet(path, options);
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`Backend request failed: GET ${path} -> HTTP ${response.status}`);
  }
  return (await response.json()) as T;
}

async function getRequiredJson<T>(path: string, options?: RequestOptions): Promise<T> {
  const data = await getJson<T>(path, options);
  if (data === null) throw new Error(`Backend request failed: GET ${path} -> HTTP 404`);
  return data;
}

// React.cache de-duplicates identical calls within one server request
// (e.g. the layout and a page both reading /api/about).

export const fetchUpcomingParty = cache((): Promise<UpcomingPartyResponse> =>
  getRequiredJson<UpcomingPartyResponse>("/api/parties/upcoming", { asMember: true }),
);

export const fetchPartyList = cache(
  async (status: string, format: string, category: string, order = "asc"): Promise<PartyListItem[]> => {
    const params = new URLSearchParams();
    if (status !== "all") params.set("status", status);
    if (format !== "all") params.set("format", format);
    if (category !== "all") params.set("category", category);
    // The backend sorts; asc (oldest first) is its default.
    if (order !== "asc") params.set("order", order);
    const query = params.toString();
    return getRequiredJson<PartyListItem[]>(`/api/parties${query ? `?${query}` : ""}`, { asMember: true });
  },
);

/** All parties regardless of status (used for the "parties held" figure). */
export const fetchAllParties = cache((): Promise<PartyListItem[]> => fetchPartyList("all", "all", "all"));

/**
 * Resolves to `null` when the party does not exist (404) and to `{ membersOnly: true }` when the
 * backend keeps a members-only party from this visitor (403 MEMBERS_ONLY); throws on any other
 * failed response.
 */
export const fetchPartyDetail = cache(async (id: string): Promise<PartyDetail | MembersOnlyParty | null> => {
  const path = `/api/parties/${encodeURIComponent(id)}`;
  const response = await backendGet(path, { asMember: true });
  if (response.status === 403) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    if (body?.error === "MEMBERS_ONLY") return { membersOnly: true };
  }
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Backend request failed: GET ${path} -> HTTP ${response.status}`);
  return (await response.json()) as PartyDetail;
});

export const fetchAboutContent = cache((): Promise<AboutContent> => getRequiredJson<AboutContent>("/api/about"));

/** Scrim matches, open ones first; only a party's when partyId is given. */
export const fetchMatches = cache((partyId?: string): Promise<MatchList> =>
  getRequiredJson<MatchList>(`/api/matches?pageSize=50${partyId ? `&partyId=${encodeURIComponent(partyId)}` : ""}`, {
    asMember: true,
  }),
);

/** The public view of a match (no ratings, no invite codes); `null` when it does not exist. */
export const fetchMatchDetail = cache((id: string): Promise<MatchDetail | null> =>
  getJson<MatchDetail>(`/api/matches/${encodeURIComponent(id)}`, { asMember: true }),
);

/** The newest finished scrims for the game page: results only, never ratings. */
export const fetchRecentScrims = cache((): Promise<CompletedMatch[]> =>
  getRequiredJson<CompletedMatch[]>("/api/games/cs2/matches", { asMember: true }),
);

/** The matches being played (roster locked, not over), newest first; the backend decides which. */
export const fetchLiveScrims = cache((): Promise<MatchSummary[]> =>
  getRequiredJson<MatchSummary[]>("/api/games/cs2/live", { asMember: true }),
);

/** The enabled maps of the pool, for the queue lobby's picture; any failure is no maps (decoration only). */
export const fetchCsMaps = cache(async (): Promise<PublicCsMap[]> => {
  try {
    return await getRequiredJson<PublicCsMap[]>("/api/maps");
  } catch {
    return [];
  }
});

/** Whether the matchmaking queue is on and how many players wait, public: never names. */
export const fetchPublicQueue = cache((): Promise<PublicQueue> => getRequiredJson<PublicQueue>("/api/queue"));

/** The CS2 rating ladder, public: names and numbers only. */
export const fetchScrimLadder = cache((): Promise<LadderEntry[]> =>
  getRequiredJson<LadderEntry[]>("/api/games/cs2/ladder"),
);

/** Tracks with lap times, each with its record (public). */
export const fetchRaceTracks = cache((): Promise<TrackSummary[]> =>
  getRequiredJson<TrackSummary[]>("/api/race-tracks"),
);

/**
 * One track's lap board, filtered by car and driver; `null` when the track does not exist (404). Sent with the
 * member token, since only an active member gets the track's download link.
 */
export const fetchRaceTrack = cache((id: string, car?: string, driver?: string): Promise<LapBoard | null> => {
  const params = new URLSearchParams();
  if (car) params.set("car", car);
  if (driver) params.set("driver", driver);
  const query = params.toString();
  return getJson<LapBoard>(`/api/race-tracks/${encodeURIComponent(id)}${query ? `?${query}` : ""}`, {
    asMember: true,
  });
});

/** Every racing championship with its leader (public). */
export const fetchRaceChampionships = cache((): Promise<RaceChampionshipSummary[]> =>
  getRequiredJson<RaceChampionshipSummary[]>("/api/race-championships"),
);

/** One championship with its rounds and standings; `null` when it does not exist (404). */
export const fetchRaceChampionship = cache((id: string): Promise<RaceChampionshipDetail | null> =>
  getJson<RaceChampionshipDetail>(`/api/race-championships/${encodeURIComponent(id)}`),
);

/** The Legends boards and the overall ranking, computed by the backend on each request. */
export const fetchLegends = cache((): Promise<Legends> => getRequiredJson<Legends>("/api/legends"));

/** A legal document for the footer dialogs; `null` when the backend does not know it (404). */
export const fetchLegalDocument = cache((key: LegalKey): Promise<LegalDocument | null> =>
  getJson<LegalDocument>(`/api/legal/${key}`),
);

/** The point shop; with the member's token it also says which limited periods they claimed. */
export const fetchShop = cache((): Promise<Shop> => getRequiredJson<Shop>("/api/shop", { asMember: true }));

/** The draw pools (spec avatar-draws), with the member's token also how much of each they own. */
export const fetchDrawPools = cache((): Promise<DrawPools> =>
  getRequiredJson<DrawPools>("/api/avatar-draws", { asMember: true }),
);

/**
 * The character on a pool's page, dressed by the backend (spec avatar-draws 試穿); `null` for a pool
 * without parts, or when the part tried on is not in it.
 */
export const fetchDrawPreview = cache(
  async (id: string, look: number, own: boolean, partId: string | null): Promise<DrawPreview | null> => {
    const params = new URLSearchParams({ look: String(look) });
    if (own) params.set("wearer", "me");
    if (partId) params.set("try", partId);
    const answer = await getJson<{ preview: DrawPreview | null }>(
      `/api/avatar-draws/${encodeURIComponent(id)}/preview?${params.toString()}`,
      { asMember: true },
    );
    return answer?.preview ?? null;
  },
);

/** One pool with the viewer's own chances; `null` when it does not exist or is not shown. */
export const fetchDrawPool = cache((id: string): Promise<DrawPool | null> =>
  getJson<DrawPool>(`/api/avatar-draws/${encodeURIComponent(id)}`, { asMember: true }),
);

/** Messages per page on /news. */
export const NEWS_PAGE_SIZE = 10;

/** One page of /news, newest first; with the member's token it includes members-only messages. */
export const fetchNewsList = cache((category: NewsCategory | null, page: number): Promise<NewsPage> => {
  const params = new URLSearchParams({ page: String(page), pageSize: String(NEWS_PAGE_SIZE) });
  if (category) params.set("category", category);
  return getRequiredJson<NewsPage>(`/api/news?${params.toString()}`, { asMember: true });
});

/** How many 最新消息 the home page lists. */
export const HOME_NEWS_COUNT = 5;

/**
 * The newest 最新消息 (never 網站更新) for the home page; a member token adds members-only ones,
 * like /news. Reading them here does not mark them read.
 */
export const fetchHomeNews = cache(async (): Promise<NewsItem[]> => {
  const params = new URLSearchParams({ category: "news", page: "1", pageSize: String(HOME_NEWS_COUNT) });
  const page = await getRequiredJson<NewsPage>(`/api/news?${params.toString()}`, { asMember: true });
  return page.items;
});

/** One message; `null` when it does not exist, is not out yet, or is for members only. */
export const fetchNews = cache((id: string): Promise<NewsItem | null> =>
  getJson<NewsItem>(`/api/news/${encodeURIComponent(id)}`, { asMember: true }),
);

/** Published guides for /guide, fixed ones first. */
export const fetchGuides = cache((): Promise<GuideSummary[]> => getRequiredJson<GuideSummary[]>("/api/guides"));

/** One published guide; `null` when it does not exist or is not published. */
export const fetchGuide = cache((ref: string): Promise<Guide | null> =>
  getJson<Guide>(`/api/guides/${encodeURIComponent(ref)}`),
);
