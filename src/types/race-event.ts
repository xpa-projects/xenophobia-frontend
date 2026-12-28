import type { DriverLooks } from "./race-driver";
import type { ProfileOptions, ProfileParams, RuleLabels } from "./race-profile";

/** Racing events as the backend sends them (spec race-events). The site only shows them. */

export type RaceEventStatus =
  "registering" | "locked" | "scheduled" | "starting" | "running" | "finished" | "aborted" | "not_held";

export interface RaceEventSummary {
  id: string;
  code: string;
  title: string;
  kind: "race" | "timed";
  /** A race that counts nothing (spec race-events「模擬賽」); missing (older backends) = not one. */
  mock?: boolean;
  status: RaceEventStatus;
  trackName: string;
  serverName: string;
  hostName: string;
  entryCount: number;
  startsAt: string | null;
  endsAt: string | null;
  finishedAt: string | null;
  createdAt: string;
  /** The games party it belongs to; a members-only one reads 會員限定派對 for visitors (the backend's). */
  party: { id: string; title: string } | null;
  /** The championship this event is a round of. */
  championship: { id: string; title: string; round: number } | null;
  /** The track's photo as listed now (spec race-events 賽事的賽道照片); null or missing (older backends) = none. */
  trackImageUrl?: string | null;
}

/** A car of an event's rules (or of a profile's preview). */
export interface RuleCar {
  carId: string;
  name: string;
  maxCount: number | null;
  bop: { ballastKg: number; restrictor: number } | null;
  /** Restricted: the allowed skins; else what may be picked beside 自選. Older events: none. */
  skins: RaceEventSkin[];
  skinsRestricted: boolean;
  /** The car's picture (its own, else its first skin with a preview); null = none. */
  pictureUrl: string | null;
}

/** An event's rules as the backend snapshots them; a profile's preview has the same shape. */
export interface RaceRules {
  params: ProfileParams;
  track: { folder: string; layout: string; name: string };
  cars: RuleCar[];
  labels: RuleLabels;
}

export interface RaceEventDetail extends RaceEventSummary {
  profileName: string;
  /** The rules differ from the profile named (spec race-events「本場已調整的標示」); missing = older backend. */
  rulesAdjusted?: boolean;
  /** The template the rules were loaded from (profileName is its name); null = a profile. */
  rulesFromTemplate?: string | null;
  rules: RaceRules & {
    /** Sign-ups on each car, and whether this viewer may no longer pick it: both the backend's. */
    cars: (RuleCar & { taken: number; full: boolean })[];
  };
  /** `skin` null = 自選; `skinName` is what to show either way. Each a driver row with its looks. */
  entries: (DriverLooks & {
    /** The sign-up's id, for the host's assignment forms. */
    id: string;
    nickname: string;
    carId: string;
    carName: string;
    skin: string | null;
    skinName: string;
    /** The host assigned this car (spec race-events「名單標示主辦指定」). */
    assigned: boolean;
  })[];
  results: {
    sessionType: "PRACTICE" | "QUALIFY" | "RACE";
    index: number;
    rows: (DriverLooks & {
      rowId: string;
      /** The final place (race sessions after penalties). */
      position: number;
      name: string;
      carName: string;
      laps: number;
      totalTimeMs: number;
      bestLapMs: number | null;
      dsq: boolean;
      /** Every penalty on the line with its public reason; `label` is 「+5 秒」「扣 3 分」「DSQ」. */
      penalties: {
        id: string;
        kind: string;
        seconds: number | null;
        points: number | null;
        reason: string;
        label: string;
      }[];
    })[];
  }[];
  /**
   * A timed event's one table, every lap live or from a file (spec race-events 成績頁); null for race events,
   * whose `results` are per session. `position` and `bestLapMs` are null for a line with only cut laps.
   */
  timedStandings:
    | (DriverLooks & {
        position: number | null;
        name: string;
        carName: string;
        bestLapMs: number | null;
        laps: number;
      })[]
    | null;
  /** Signed-up members who did not drive the race, as driver rows (spec race-driver-display). */
  didNotStart: (DriverLooks & { nickname: string })[];
  /** The track in the content list, for 「本賽道計時排行」; null when it left the list. */
  trackId: string | null;
  /** 準備清單; null once the event is over. */
  downloads: EventDownloads | null;
  /** 即時賽況 (spec race-live-timing): only while the server is up, else null. Older backends send none. */
  live?: RaceLiveView | null;
  viewer: {
    entry: { carId: string; skin: string | null; assigned: boolean } | null;
    canManage: boolean;
    /** The profile the rules came from; managers only, else null. */
    profileId: string | null;
    join: { address: string; httpPort: number; password: string; link: string } | null;
    /** A signed-in member not on the event's party: sign up there first (the backend decides). */
    partyRequired: boolean;
    /** The welcome message drivers read on joining; managers only, null = none shown. */
    welcomeTemplate: { id: string; name: string } | null;
    /** The game chat's password, slots and commands: the host's and this start's chat admins' only. */
    chatAdmin: ChatAdminView | null;
  };
}

/** A chat admin's part of an event (spec race-server-chat); every text is the backend's. */
export interface ChatAdminView {
  /** Null while there is none to show; `note` says why. */
  password: string | null;
  note: string | null;
  /** The slot numbers the commands take; null for a timed event (`slotsNote` says why) or without a password. */
  slots: { slot: number; nickname: string }[] | null;
  slotsNote: string | null;
  guide: { commands: ChatCommand[]; notes: string[] };
}

/** One chat command, its <密碼> or <格位號碼> still to fill in (`filledCommand()`). */
export interface ChatCommand {
  command: string;
  description: string;
  label: string;
  target: "login" | "driver" | "everyone" | "typed";
}

export interface RaceEventSkin {
  folder: string;
  name: string;
  imageUrl: string | null;
}

export interface RaceEventOptions {
  profiles: {
    id: string;
    name: string;
    visibility: "shared" | "private";
    trackName: string | null;
    timeAttack: boolean;
    preview: ProfilePreview;
    /** The stored rules and the version read, for loading them into the open form. */
    params?: ProfileParams;
    version?: number;
  }[];
  servers: { id: string; name: string; maxClients: number; bookings: ServerBooking[] }[];
  /** Every games party an event may be put under, newest first. */
  parties: { id: string; title: string; startDate: string }[];
  /** The welcome messages an event may show (one chat message per line), and the one new events take. */
  welcomeTemplates: { id: string; name: string; lines: string[] }[];
  defaultWelcomeTemplateId: string | null;
  /** The kinds the viewer may open; only those kinds' profiles are listed. Missing (older backends) = both. */
  kinds?: { race: boolean; timed: boolean };
  /** The rule form's choices, templates of the kinds the member may open, and their save choices. */
  rulesOptions?: ProfileOptions;
  templates?: ProfileOptions["templates"];
  saveChoices?: SaveChoices;
}

/**
 * The save choices a member may use (spec race-events「這次的調整」): updating none, private profiles only, or
 * shared ones too; new profiles in these scopes; their private profiles of the limit.
 */
export interface SaveChoices {
  update: "none" | "private" | "all";
  copyVisibilities: ("private" | "shared")[];
  privateQuota: { used: number; limit: number };
}

/** A car whose BOP would change if the rules were sent now (spec race-events「修改規則時標出 BOP 的變化」). */
export interface BopChange {
  carId: string;
  name: string;
  now: { ballastKg: number; restrictor: number } | null;
  after: { ballastKg: number; restrictor: number } | null;
}

/** The host's 修改規則 page (spec race-events「開服前修改規則」). */
export interface EventRulesForm {
  eventId: string;
  code: string;
  title: string;
  editable: boolean;
  params: ProfileParams;
  source:
    | { kind: "profile"; id: string; name: string; version: number; visibility: string }
    | { kind: "template"; code: string; name: string }
    | null;
  profileName: string;
  rulesAdjusted: boolean;
  bopChanges: BopChange[];
}

/** What a profile would open as now (spec race-events「開設賽事頁的設定檔預覽」); rules null = content missing. */
export interface ProfilePreview {
  rules: RaceRules | null;
  missing: { track: boolean; carCount: number };
}

/** An event holding time on a server; a race's end is the backend's estimate. */
export interface ServerBooking {
  eventId: string;
  code: string;
  title: string;
  startsAt: string;
  endsAt: string;
}

export type RaceEventActionState = {
  ok?: boolean;
  message?: string;
  fields?: Record<string, string>;
  values?: Record<string, string>;
};

/**
 * A download as the backend sends it: present = something to download, `url` only for an active member;
 * null = nothing to download (stock content, or no installer link).
 */
export interface DownloadView {
  url: string | null;
}

/** What to install for an event (準備清單); `locked` = the viewer is not an active member, so no `url`. */
export interface EventDownloads {
  locked: boolean;
  install: DownloadView | null;
  track: { name: string; download: DownloadView | null };
  cars: { carId: string; name: string; download: DownloadView | null }[];
}

/** One of the member's own race sign-ups that is not over (GET /api/member/race-entries). */
export type MemberRaceEntry = {
  eventId: string;
  code: string;
  title: string;
  kind: string;
  status: RaceEventStatus;
  startsAt: string | null;
  trackName: string;
  car: { id: string; name: string };
  /** null = the driver's own choice (自選). */
  skinName: string | null;
  party: { id: string; title: string } | null;
};

/** A line of the live standings (spec race-live-timing), a driver row; the backend orders and words it. */
export interface RaceLiveLine extends DriverLooks {
  /** The same for one driver's car all event long; missing from an older backend. */
  lineKey?: string;
  position: number;
  name: string;
  carName: string;
  /** From the sign-up list; null for 自選 or a driver not on it. */
  skinName: string | null;
  laps: number;
  /** 「領先」「+1.2」「+1 圈」「—」 */
  gap: string;
  lastLapMs: number | null;
  lastLapCut: boolean;
  bestLapMs: number | null;
  /** The best clean lap of the session. */
  fastest: boolean;
  status: "running" | "finished" | "disconnected";
}

/** The event page's 即時賽況; the map's coordinates are already in the drawing's frame. */
export interface RaceLiveView {
  stale: boolean;
  waiting: boolean;
  /** When the backend took the last snapshot; null while waiting, missing from an older backend. */
  updatedAt?: string | null;
  session: { type: "PRACTICE" | "QUALIFY" | "RACE"; label: string } | null;
  /** Null for timed events: their table is the timed standings. */
  standings: RaceLiveLine[] | null;
  map: {
    viewBox: [number, number];
    /** Null when the track has no outline yet. */
    outline: [number, number][] | null;
    cars: { position: number | null; x: number; y: number }[];
  } | null;
}
