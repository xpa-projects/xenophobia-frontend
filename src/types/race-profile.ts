/** Racing profiles as the backend sends them (spec race-profiles). The site only shows them. */

export type ProfileVisibility = "shared" | "private";

export interface Choice {
  code: string;
  label: string;
}

/** One penalty the form can switch on, with the facts its note is worded from. */
export interface PenaltyItem {
  code: string;
  label: string;
  /** Kicks instead of a drive-through while kicking is allowed. */
  kicks: boolean;
  needsTrackBoundary: boolean;
  hint: string | null;
}

/** A track's boundary data on one AC server, for the form's reminder. */
export interface TrackBoundary {
  server: string;
  pit: "yes" | "no" | "unreadable";
  track: "yes" | "no" | "unreadable";
}

/** The chosen options' Chinese names and the penalty rules as rows, from the backend. */
export interface RuleLabels {
  abs: string;
  tc: string;
  grip: string;
  startRule: string;
  /** One per weather. */
  weathers: string[];
  /** The BOP table the cars were read from (跟著賽道, 通用組 or a track). */
  bopTable?: string;
  /** Empty for a time attack: penalties work in the race only. */
  penalties?: { label: string; value: string }[];
}

export interface ProfileParams {
  schemaVersion: number;
  trackId: string;
  /** The BOP table: null = the track's own, "general", or a track id (spec race-profiles「設定檔的 BOP 表」). */
  bopScope?: string | null;
  cars: {
    carId: string;
    maxCount: number | null;
    bop: { ballastKg: number; restrictor: number } | null;
    /** Allowed skins; [] = any skin. */
    skinIds: string[];
  }[];
  sessions: {
    practice: { minutes: number } | null;
    qualify: { minutes: number } | null;
    race: { laps: number | null; minutes: number | null } | null;
    secondRace: { reversedPositions: number } | null;
  };
  assists: { abs: string; tc: string; stability: boolean; autoClutch: boolean; tyreBlankets: boolean };
  damagePercent: number;
  tyreWearPercent: number;
  fuelPercent: number;
  grip: string;
  weather: { graphics: string; ambientC: number }[];
  timeOfDay: string;
  timeMultiplier: number;
  raceOverTimeSeconds: number;
  /** Seconds on the results screen after each session (RESULT_SCREEN_TIME). */
  resultScreenSeconds: number;
  startRule: string;
  allowedTyresOut: number;
  /** `items`: the switched-on penalty codes (spec race-profiles「判罰項目」). */
  penalties: { items: string[]; kick: boolean; massAccidentVsc: boolean; money: boolean };
  points: { table: number[]; poleBonus: number } | null;
}

/** A template's values: everything but the track and cars. */
export type ProfileDefaults = Omit<ProfileParams, "schemaVersion" | "trackId" | "cars" | "bopScope">;

export interface ProfileOptions {
  templates: { code: string; label: string; description: string; defaults: ProfileDefaults }[];
  pointTables: { code: string; label: string; table: number[]; poleBonus: number }[];
  /** `pictureUrl`: the car's own image, else its first skin with a preview (the backend's choice); a media path. */
  cars: { id: string; name: string; folder: string; pictureUrl: string | null; skins: ProfileSkinOption[] }[];
  tracks: { id: string; name: string; folder: string; layout: string; boundaries: TrackBoundary[] }[];
  penaltyItems: PenaltyItem[];
  assistLevels: Choice[];
  gripPresets: Choice[];
  weathers: Choice[];
  startRules: Choice[];
  /** The scopes this member may create: only private without race.manage.shared (the backend's choice). */
  visibilities: Choice[];
  limits: Record<string, number | string>;
  /** The member's private profiles of the limit (member options only; spec race-profiles「共用與私人」). */
  privateQuota?: { used: number; limit: number };
}

export interface ProfileSkinOption {
  id: string;
  folder: string;
  name: string;
  imageUrl: string | null;
}

export interface RaceProfileSummary {
  id: string;
  name: string;
  visibility: ProfileVisibility;
  trackName: string | null;
  carCount: number;
  sessionSummary: string;
  timeAttack: boolean;
  version: number;
  updatedAt: string;
  updatedBy: string | null;
  mine: boolean;
  /** The backend's answer: members delete only their private profiles, shared ones only from the admin. */
  canDelete: boolean;
  /** The backend's answer: the viewer may save this profile (shared ones need race.manage.shared). */
  canEdit: boolean;
}

export type BopSource = "profile" | "track" | "general" | "none";

export interface RaceProfileDetail extends RaceProfileSummary {
  createdBy: string | null;
  params: ProfileParams;
  track: { id: string; name: string | null; folder: string | null; layout: string | null };
  cars: {
    carId: string;
    name: string | null;
    folder: string | null;
    maxCount: number | null;
    bop: { ballastKg: number; restrictor: number } | null;
    /** `tableName`: the table a track or general value came from (a track's name, or 通用組). */
    effectiveBop: { ballastKg: number | null; restrictor: number | null; source: BopSource; tableName?: string | null };
    /** The allowed skins in order; [] = any skin. */
    skins: { id: string; folder: string; name: string }[];
  }[];
  /** `bopTrack`: the borrowed BOP table's track left the list (the track's own table is used). */
  missing: { track: boolean; carIds: string[]; bopTrack?: boolean };
  labels: RuleLabels;
}

/** What importing ini files gives the new profile page (spec race-profiles「新增設定檔頁的匯入」). */
export type ProfileImportState = {
  message?: string;
  /** Keyed serverCfg / entryList. */
  fields?: Record<string, string>;
  /** The draft as form values; the form is filled with them. */
  values?: Record<string, string>;
  /** What the backend changed, left out or did not import, as sentences. */
  notes?: string[];
  /** Changes with every import, so the form is remounted with the new draft. */
  importId?: string;
};

export type ProfileActionState = {
  ok?: boolean;
  message?: string;
  /** Keyed by the form's own field names (see utils/race-profile-form.ts). */
  fields?: Record<string, string>;
  /** What was submitted, shown again after a refusal. */
  values?: Record<string, string>;
};
