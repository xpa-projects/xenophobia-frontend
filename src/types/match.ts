import type { PlayerIdentityView } from "@/types/identity";
import type { CosmeticLook } from "./cosmetic";
import type { IceShowcaseItem } from "./ice-cream";
/** Scrim match types, as the backend's /api/matches routes return them. */

export type MatchStatus =
  | "lobby"
  | "roster_locked"
  | "team_draft"
  | "teams_confirmed"
  | "veto_active"
  | "veto_complete"
  | "server_starting"
  | "server_ready"
  | "in_game"
  | "completed"
  | "cancelled";

export type VetoRule = "random" | "stronger_first" | "weaker_first";

/** Why a team bans first, as the backend's code (the site puts it into words). */
export type FirstBanReason = "random" | "a-higher" | "b-higher" | "a-lower" | "b-lower" | "tie-random";

/** The map veto, as every match view returns it once it has started. */
export type MatchVeto = {
  rule: VetoRule;
  firstTeam: "A" | "B";
  firstReason: FirstBanReason;
  stepSeconds: number;
  startedAt: string;
  /** imageUrl: the map's image when the veto started (backend path, see mediaUrl), or null. */
  maps: {
    key: string;
    name: string;
    imageUrl: string | null;
    bannedBy: "A" | "B" | null;
    step: number | null;
    /** Each team's wins on this map (the team's players added up), for the radar. */
    wins: { A: number; B: number };
  }[];
  bans: {
    step: number;
    team: "A" | "B";
    mapKey: string;
    mapName: string;
    byManager: boolean;
    random: boolean;
    actorLabel: string;
    at: string;
  }[];
  /** null once the map is decided. */
  turn: "A" | "B" | null;
  /** The number the next ban must carry; null once decided. */
  step: number | null;
  stepDeadline: string | null;
  overdue: boolean;
  finalMap: { key: string; name: string; imageUrl: string | null } | null;
};

/** The match on its game server, for everyone (no address or password). */
export type MatchServer = {
  serverName: string | null;
  scoreA: number | null;
  scoreB: number | null;
  /** Set once completed; null then is a draw. */
  winner: "A" | "B" | null;
  /** server: MatchZy's result; manual: typed in by a manager (no full stats). */
  /** demo: an admin applied a demo uploaded by hand (shown as 「依 demo」). */
  /** closed: marked completed without a score (no scores, no winner; shown as 「未記錄比分」). */
  resultSource: "server" | "manual" | "demo" | "closed" | null;
  /** The server holds the config and answers on the final map; missing from older backends (taken as true). */
  joinable?: boolean;
  liveAt: string | null;
  completedAt: string | null;
};

/** How to join the server: only for the match's players and its managers. */
export type MatchConnect = { address: string; password: string; url: string };

/**
 * Which stats columns can be trusted: `basic` while KAST, first kills and deaths, multi-kills and
 * clutches are not counted from a demo yet (a server result whose demo is not parsed, or a demo
 * applied before the demo counted them); those show as 「—」.
 */
export type StatsDetail = "full" | "basic";

/** One player's stats; every derived number (ADR, HS%, K/D, KAST%…) comes worked out from the backend. */
export type MatchPlayerStats = {
  playerId: string;
  name: string;
  team: "A" | "B";
  kills: number;
  deaths: number;
  assists: number;
  damage: number;
  roundsPlayed: number;
  adr: number;
  headshotPercent: number;
  /** Kills minus deaths. */
  kdDiff: number;
  /** Kills per death, two decimals. */
  kdRatio: number;
  kastPercent: number;
  /** Rounds with two or more kills. */
  multiKillRounds: number;
  headshotKills: number;
  multiKills: { 2: number; 3: number; 4: number; 5: number };
  clutches: number;
  firstKills: number;
  firstDeaths: number;
  tradeKills: number;
  mvp: number;
  /** SWING per round from the demo, in percentage points (null until the demo is parsed). */
  swing: number | null;
};

/** The last start on a server, for managers. */
export type MatchServerSession = {
  status: "starting" | "loaded" | "live" | "finished" | "aborted" | "failed";
  serverId: string;
  serverName: string | null;
  startedBy: string;
  createdAt: string;
  deadlineAt: string;
  scriptRunAt: string | null;
  rconSentAt: string | null;
  configFetchedAt: string | null;
  /** The final map was asked for, the map step was over (password set), the server could be joined; missing from older backends. */
  mapLoadSentAt?: string | null;
  passwordSetAt?: string | null;
  joinableAt?: string | null;
  liveAt: string | null;
  endedAt: string | null;
  error: string | null;
};

/** A scrim server the start form offers. */
export type ScrimServerOption = {
  id: string;
  name: string;
  inUse: boolean;
  /** The newest finished health check failed: the system skips it, a manager may still pick it. */
  lastCheckFailed: boolean;
};

export type MatchSummary = {
  id: string;
  title: string;
  status: MatchStatus;
  game: { id: string; name: string };
  party: { id: string; title: string } | null;
  playerCount: number;
  capacity: number;
  createdAt: string;
  /** Who created it: 管理員 for matches made in the admin, else the member's nickname at the time. */
  createdBy: string;
  /**
   * The map the veto decided (imageUrl: its image when the veto started, a backend path for mediaUrl, or null);
   * null before that. Missing from an older backend, which means the same as null.
   */
  finalMap?: { name: string; imageUrl: string | null } | null;
};

export type MatchPlayer = {
  playerId: string;
  name: string;
  team: "A" | "B" | null;
  isCaptain: boolean;
  joinedAt: string;
  /** Public: the current rating, or the confirmed snapshot once the teams are confirmed. */
  rating: number;
  /** Public, once the match is rated: this match's change. */
  ratingChange?: RatingChange;
  /** The equipped title (spec member-cosmetics); null or missing when none. */
  memberTitle?: CosmeticLook | null;
  /** The equipped scrim-room frame; null for guests and when none. */
  frame?: CosmeticLook | null;
  /** The ice creams the member shows (at most three, in order); empty or missing for guests. */
  iceShowcase?: IceShowcaseItem[];
  /** The person as every list shows them (spec player-identity-display); missing from an older backend. */
  identity?: PlayerIdentityView;
};

/** One player's change in one rated match: the team result plus the personal part. */
export type RatingChange = {
  delta: number;
  teamPart: number;
  personalPart: number;
  /** "no-stats" when there was nothing to compare (a manual result, or no stats for the player). */
  note: string | null;
};

export type MatchEntry = {
  id: string;
  /** false for a solo sign-up (no invite code). */
  isGroup: boolean;
  ownerPlayerId: string;
  players: MatchPlayer[];
  /** Only in the manager's view. */
  inviteCode?: string | null;
};

export type ConfirmedTeam = {
  /** What the manager named the team, else A 隊 / B 隊 (the backend applies the default). */
  name: string;
  playerIds: string[];
  captainId: string | null;
  total: number;
  average: number;
};

export type MatchDetail = MatchSummary & {
  entries: MatchEntry[];
  teams: { A: ConfirmedTeam; B: ConfirmedTeam; difference: number } | null;
  lockedAt: string | null;
  confirmedAt: string | null;
  cancelledAt: string | null;
  veto: MatchVeto | null;
  /** From the start on a server on: its name and the live or final score. */
  server: MatchServer | null;
  /** While the teams are drafted: the candidates, for everyone to follow (only managers choose). */
  candidates: TeamCandidate[] | null;
  /** Whether the team names can change now (confirmed teams, before the start on a server). */
  teamNamesOpen: boolean;
  /** Every player's numbers from the server or an applied demo (public). */
  stats: MatchPlayerStats[];
  statsDetail: StatsDetail;
  /** The match's MVP: highest SWING over both teams (ties all count); empty before that. Missing from an older backend. */
  mvp?: MatchMvp[];
  /** Made by the matchmaking queue (spec scrim-matchmaking). */
  fromQueue?: boolean;
  /** The system moves the match on by itself while on (spec scrim-auto-advance). */
  autoAdvance?: AutoAdvance;
};

/** One MVP of a completed, scored match (spec scrim-match-server 場次 MVP). */
export type MatchMvp = { playerId: string; name: string; team: "A" | "B"; swing: number };

/** Why auto-advance went off, as the backend's code. */
export type AutoStopReason = "admin" | "admin-off" | "server-failed" | "no-server";

export type AutoAdvance = { enabled: boolean; stopReason: AutoStopReason | null; stoppedAt: string | null };

export type ViewerMatch = MatchDetail & {
  viewer: {
    /** null for a member who has not linked Steam. */
    playerId: string | null;
    entryId: string | null;
    inviteCode: string | null;
    canManage: boolean;
    /** The viewer is the captain of the team whose turn it is to ban. */
    canBan: boolean;
    /** The team the viewer captains: they may rename it while `teamNamesOpen`. */
    captainOf: "A" | "B" | null;
    /** How to join, for this match's players and its creator while it waits or runs. */
    connect: MatchConnect | null;
    /** The demo is there and the viewer may download it (this match's players and its creator). */
    canDownloadDemo: boolean;
    /** A queue match's captain may hand over now, to one of `teammates`. */
    canHandOverCaptain?: boolean;
    teammates?: { playerId: string; name: string }[];
  };
};

export type CandidateSide = {
  playerIds: string[];
  total: number;
  average: number;
  /** Every player at their current rating (public). */
  players: {
    playerId: string;
    name: string;
    rating: number;
    memberTitle?: CosmeticLook | null;
    frame?: CosmeticLook | null;
    iceShowcase?: IceShowcaseItem[];
    identity?: PlayerIdentityView;
  }[];
  suggestedCaptain: string;
};

export type TeamCandidate = { teamA: CandidateSide; teamB: CandidateSide; difference: number };

export type ManagedMatch = MatchDetail & {
  createdBy: string;
  createdByMemberId: string | null;
  connect: MatchConnect | null;
  serverSession: MatchServerSession | null;
};

/** The member page's 內戰場次 tab: GET /api/member/matches. */
export type MemberMatches = {
  /** false until the member links Steam (no player, so no rating or matches). */
  steamLinked: boolean;
  rating: number | null;
  items: (MatchSummary & {
    team: "A" | "B" | null;
    isCaptain: boolean;
    ratingChange: RatingChange | null;
    /** Completed without a score (shown as 「未記錄比分」). */
    unscored: boolean;
    /** The result once completed; null before that or without a score. Missing from an older backend. */
    scoreA?: number | null;
    scoreB?: number | null;
    /** null for a draw or no result. */
    winner?: "A" | "B" | null;
  })[];
  /** Admins' adjustments of the member's rating, newest first. */
  adjustments: { before: number; after: number; delta: number; at: string }[];
  /** Every rating change, newest first, like a guest's (for the trend). Missing from an older backend. */
  history?: RatingHistoryChange[];
};

/** A guest's own rating history: GET /api/player/me/ratings. */
export type RatingHistory = {
  rating: number;
  changes: RatingHistoryChange[];
};

/** One rating change in a history, newest first. */
export type RatingHistoryChange = {
  kind: "match" | "manual";
  before: number;
  after: number;
  delta: number;
  teamPart: number | null;
  personalPart: number | null;
  note: string | null;
  at: string;
  match: { id: string; title: string } | null;
};

/** A map of the pool as anyone sees it: GET /api/maps (enabled ones, in order). */
export type PublicCsMap = { key: string; name: string; imageUrl: string | null };

/** A finished match on the game page (results only): GET /api/games/cs2/matches. */
export type CompletedMatch = {
  id: string;
  title: string;
  party: { id: string; title: string } | null;
  mapName: string | null;
  teams: { A: string; B: string };
  scoreA: number | null;
  scoreB: number | null;
  winner: "A" | "B" | null;
  completedAt: string | null;
};

/** One line of the rating ladder (signed-in people only): GET /api/games/cs2/ladder. */
export type LadderEntry = {
  place: number;
  playerId: string;
  name: string;
  rating: number;
  matches: number;
  wins: number;
};

export type MatchList = { items: MatchSummary[]; total: number; page: number; pageSize: number };

/** The result of a match form's Server Action (same shape as the member forms). */
export type MatchActionState = {
  ok?: boolean;
  message?: string;
  fields?: Record<string, string>;
  /** What was submitted, so a form React resets after the action can show it again. */
  values?: Record<string, string>;
};
