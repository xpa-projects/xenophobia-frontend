import type { ChatCommand, RaceEventDetail, RaceEventStatus, RaceRules, RuleCar } from "@/types/race-event";
import { formatTaipeiDateTime, formatTaipeiMonthDayTime } from "@/utils/datetime";

/** Words only: every rule (who may join, when it starts) is the backend's. */
export const RACE_EVENT_STATUS_TEXT: Record<RaceEventStatus, string> = {
  registering: "報名中",
  locked: "名單已鎖定",
  scheduled: "即將開始",
  starting: "開服中",
  running: "進行中",
  finished: "已完賽",
  aborted: "已中止",
  not_held: "未舉行",
};

export const SESSION_TEXT: Record<string, string> = { PRACTICE: "練習", QUALIFY: "排位", RACE: "正賽" };

/** The list's sections, in order (spec race-events「Assetto Corsa 遊戲頁」). */
export const EVENT_SECTIONS: { title: string; statuses: RaceEventStatus[] }[] = [
  { title: "進行中", statuses: ["running", "starting"] },
  { title: "報名中", statuses: ["registering", "locked"] },
  { title: "即將開始", statuses: ["scheduled"] },
  { title: "最近完賽", statuses: ["finished", "not_held", "aborted"] },
];

/** 1:23.456 (minutes, seconds, milliseconds); 「—」 for none. */
export function lapTime(ms: number | null): string {
  if (ms === null || ms <= 0) return "—";
  const minutes = Math.floor(ms / 60_000);
  const seconds = Math.floor((ms % 60_000) / 1000);
  const millis = ms % 1000;
  return `${minutes}:${String(seconds).padStart(2, "0")}.${String(millis).padStart(3, "0")}`;
}

/**
 * Whether the event page keeps refreshing itself: until the event is over, since a host or an admin may lock the
 * roster, start the server or end it from another page, and drivers should see that without reloading.
 */
export function keepsRefreshing(status: RaceEventStatus): boolean {
  return status !== "finished" && status !== "aborted" && status !== "not_held";
}

/** An instant as a datetime-local value in Taiwan time ("2026-11-20T21:30"). */
export function toTaipeiLocal(iso: string): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Taipei",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date(iso))
      .map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

type Rules = RaceEventDetail["rules"];

const yesNo = (value: boolean, yes: string, no: string) => (value ? yes : no);

/** 「練習 10 分鐘・排位 15 分鐘・正賽 12 圈・第二場正賽（前 8 名反轉）」 */
export function sessionsText(sessions: Rules["params"]["sessions"]): string {
  return [
    sessions.practice && `練習 ${sessions.practice.minutes} 分鐘`,
    sessions.qualify && `排位 ${sessions.qualify.minutes} 分鐘`,
    sessions.race && (sessions.race.laps ? `正賽 ${sessions.race.laps} 圈` : `正賽 ${sessions.race.minutes} 分鐘`),
    sessions.secondRace &&
      `第二場正賽（${sessions.secondRace.reversedPositions === -1 ? "全部" : `前 ${sessions.secondRace.reversedPositions} 名`}反轉）`,
  ]
    .filter(Boolean)
    .join("・");
}

export interface RuleGroup {
  title: string;
  rows: { label: string; value: string }[];
}

/** The rules' source row: 「設定檔：X」 or 「範本：X」, with 「（本場已調整）」 when they differ from it. */
export interface RulesSourceRow {
  label: string;
  value: string;
}

/**
 * Where an event's rules came from, as the event page and the manage area name it (spec race-events「本場已調整的
 * 標示」): the backend decides `rulesAdjusted`; this only words it.
 */
export function rulesSourceOf(
  event: Pick<RaceEventDetail, "profileName" | "rulesAdjusted" | "rulesFromTemplate">,
): RulesSourceRow {
  const adjusted = event.rulesAdjusted ? "（本場已調整）" : "";
  return { label: event.rulesFromTemplate ? "範本" : "設定檔", value: `${event.profileName}${adjusted}` };
}

/** 「設定檔：GT3 Sprint（本場已調整）」 */
export const rulesSourceText = (row: RulesSourceRow) => `${row.label}：${row.value}`;

/**
 * The event's rules in four groups shown side by side (spec race-events「成績頁」). Wording only: the values and
 * the options' names come from the backend's snapshot and labels.
 */
export function ruleGroups(rules: RaceRules, profileName: string | RulesSourceRow): RuleGroup[] {
  const sourceRow = typeof profileName === "string" ? { label: "設定檔", value: profileName } : profileName;
  const { params, labels } = rules;
  const weather = params.weather
    .map((item, index) => `${labels.weathers[index] ?? item.graphics} ${item.ambientC}°C`)
    .join("、");
  const points = params.points
    ? `${params.points.table.join(", ")}${params.points.poleBonus ? `（桿位 +${params.points.poleBonus}）` : ""}`
    : "不計分";
  return [
    {
      title: "賽程",
      rows: [
        { label: "賽道", value: rules.track.name },
        { label: "節次", value: sessionsText(params.sessions) },
        { label: "遊戲時間", value: `${params.timeOfDay}（${params.timeMultiplier} 倍速）` },
        { label: "起步規則", value: labels.startRule },
      ],
    },
    {
      title: "輔助",
      rows: [
        { label: "ABS", value: labels.abs },
        { label: "循跡控制", value: labels.tc },
        { label: "車身穩定", value: yesNo(params.assists.stability, "允許", "禁用") },
        { label: "自動離合", value: yesNo(params.assists.autoClutch, "允許", "禁用") },
        { label: "輪胎預熱", value: yesNo(params.assists.tyreBlankets, "有", "沒有") },
      ],
    },
    {
      title: "賽道條件",
      rows: [
        { label: "抓地力", value: labels.grip },
        { label: "天氣", value: weather },
        { label: "損壞", value: `${params.damagePercent}%` },
        { label: "輪胎耗損", value: `${params.tyreWearPercent}%` },
        { label: "油耗", value: `${params.fuelPercent}%` },
      ],
    },
    {
      title: "計分與判罰",
      rows: [
        { label: "積分", value: points },
        ...(labels.penalties ?? []),
        { label: "可出界輪數", value: `${params.allowedTyresOut} 輪` },
        ...(labels.bopTable ? [{ label: "BOP 表", value: labels.bopTable }] : []),
        sourceRow,
      ],
    },
  ];
}

/** A car's BOP cell texts; none = written as such, never 0 kg. */
export function bopCells(bop: RuleCar["bop"]): { ballast: string; restrictor: string } {
  return bop
    ? { ballast: `${bop.ballastKg} kg`, restrictor: `${bop.restrictor}%` }
    : { ballast: "沒有 BOP", restrictor: "—" };
}

/** Statuses the backend accepts a reapplied profile in (shown only; the backend decides). */
export const REAPPLY_STATUSES: RaceEventStatus[] = ["registering", "locked", "scheduled"];

export type EventPhase = "prepare" | "live" | "over";

/** Which part of the page leads (spec race-events「賽事頁依階段排版」): a grouping of the status, no rule. */
export function eventPhase(status: RaceEventStatus): EventPhase {
  if (status === "registering" || status === "locked" || status === "scheduled") return "prepare";
  if (status === "starting" || status === "running") return "live";
  return "over";
}

const monthDay = (iso: string) => formatTaipeiMonthDayTime(iso).split(" ")[0];

/** The line under the title saying what happens next; words from the status and the times only. */
export function nextStepText(
  event: Pick<RaceEventDetail, "status" | "kind" | "startsAt" | "endsAt" | "finishedAt">,
): string | null {
  switch (event.status) {
    case "registering":
      return "報名中，主辦鎖定名單後開服";
    case "locked":
      return "名單已鎖定，等主辦開服";
    case "scheduled":
      return event.startsAt && event.endsAt
        ? `${formatTaipeiMonthDayTime(event.startsAt)} 自動開服，${formatTaipeiMonthDayTime(event.endsAt)} 結束`
        : null;
    case "starting":
      return "伺服器啟動中";
    case "running":
      return event.kind === "timed" && event.endsAt ? `${formatTaipeiMonthDayTime(event.endsAt)} 結束` : "比賽進行中";
    case "finished":
      return event.finishedAt ? `${monthDay(event.finishedAt)} 完賽` : "已完賽";
    case "not_held":
      return "沒有收到成績";
    case "aborted":
      return "已中止";
    default:
      return null;
  }
}

const SESSION_ORDER: Record<string, number> = { RACE: 0, QUALIFY: 1, PRACTICE: 2 };

/** Races first, then qualifying, then practice; the same kind by its index. */
export function orderSessions<T extends { sessionType: string; index: number }>(sessions: T[]): T[] {
  return [...sessions].sort(
    (a, b) => (SESSION_ORDER[a.sessionType] ?? 3) - (SESSION_ORDER[b.sessionType] ?? 3) || a.index - b.index,
  );
}

/** What a sign-up shows for a driver without a picked skin (the backend's word too). */
export const OWN_SKIN = "自選";

/** The rules table's skin cell: the allowed skins, or 不限 (spec race-events「賽事頁顯示車漆」). */
export function skinCell(car: RuleCar): string {
  return car.skinsRestricted && car.skins.length > 0 ? car.skins.map((skin) => skin.name).join("、") : "不限";
}

/** One choice on a sign-up card: `<carId>|<folder>`, `<carId>|` = 自選. */
export interface EntryOption {
  value: string;
  /** The skin's name, or 自選. */
  label: string;
  /** The skin's preview as a full URL; null for 自選 and skins without one. */
  imageUrl: string | null;
}

/** One car in the sign-up dialog (spec race-events「賽事頁顯示車漆」). */
export interface EntryCard {
  carId: string;
  name: string;
  /** 「1 / 4」 with a limit, else 「1 人」. */
  count: string;
  full: boolean;
  /** The car's picture as a full URL, or null (the card shows the name instead). */
  pictureUrl: string | null;
  options: EntryOption[];
}

/**
 * The sign-up cards: one per car, its choices as `<carId>|<folder>` (`<carId>|` = 自選), so radios work without
 * JavaScript. A restricted car offers only its skins; any other car 自選 first, then its skins. `toUrl` turns
 * the backend's media paths into addresses. Only reshapes: counts and `full` are the backend's.
 */
export function entryCards(
  cars: Pick<
    Rules["cars"][number],
    "carId" | "name" | "maxCount" | "skins" | "skinsRestricted" | "pictureUrl" | "taken" | "full"
  >[],
  toUrl: (path: string) => string,
): EntryCard[] {
  return cars.map((car) => {
    const skins = car.skins.map((skin) => ({
      value: `${car.carId}|${skin.folder}`,
      label: skin.name,
      imageUrl: skin.imageUrl ? toUrl(skin.imageUrl) : null,
    }));
    const own = { value: `${car.carId}|`, label: OWN_SKIN, imageUrl: null };
    return {
      carId: car.carId,
      name: car.name,
      count: car.maxCount === null ? `${car.taken} 人` : `${car.taken} / ${car.maxCount}`,
      full: car.full,
      pictureUrl: car.pictureUrl ? toUrl(car.pictureUrl) : null,
      options: car.skinsRestricted && skins.length > 0 ? skins : [own, ...skins],
    };
  });
}

/** 「車名・車漆」 of a sign-up, for the summary beside the dialog's button. */
export function entryLabel(cards: EntryCard[], value: string): string | null {
  for (const card of cards) {
    const option = card.options.find((item) => item.value === value);
    if (option) return `${card.name}・${option.label}`;
  }
  return null;
}

/** The choice value of a sign-up, to preselect it. */
export function entryChoiceOf(entry: { carId: string; skin: string | null }): string {
  return `${entry.carId}|${entry.skin ?? ""}`;
}

/**
 * The host's assignment select (spec race-events「指定與代報名的操作畫面」): one `<optgroup>` per car, its
 * choices valued like the sign-up's radios. Only reshapes the cards.
 */
export function entryChoiceGroups(cards: Pick<EntryCard, "name" | "options">[]): {
  label: string;
  options: { value: string; label: string }[];
}[] {
  return cards.map((card) => ({
    label: card.name,
    options: card.options.map((option) => ({ value: option.value, label: `${card.name}・${option.label}` })),
  }));
}

/** A choice back into the backend's fields. */
export function parseEntryChoice(value: string): { carId: string; skin: string } {
  const bar = value.indexOf("|");
  return bar === -1 ? { carId: value, skin: "" } : { carId: value.slice(0, bar), skin: value.slice(bar + 1) };
}

/**
 * 「R12 週五 GT3：11/30 20:00–20:56」 (spec race-events「開設表單列出伺服器已排的時段」); the end gets its own date
 * on another Taiwan day. Formatting only: which events hold time, and until when, is the backend's.
 */
export function bookingText(booking: { code: string; title: string; startsAt: string; endsAt: string }): string {
  const start = formatTaipeiMonthDayTime(booking.startsAt);
  const end = formatTaipeiMonthDayTime(booking.endsAt);
  const [startDay] = start.split(" ");
  const [endDay, endTime] = end.split(" ");
  return `${booking.code} ${booking.title}：${start}–${startDay === endDay ? endTime : end}`;
}

/**
 * An event's link-preview description (spec link-previews 每頁的描述): code, track and the Taiwan start,
 * 「R12・Spa・2026/12/12 20:00」; without a start the last part is left out.
 */
export function eventPreviewText(event: { code: string; trackName: string; startsAt: string | null }): string {
  return [event.code, event.trackName, event.startsAt ? formatTaipeiDateTime(event.startsAt) : null]
    .filter((part): part is string => Boolean(part))
    .join("・");
}

/** A chat command ready to send: the backend's text with its password or slot number filled in. */
export function filledCommand(command: ChatCommand, values: { password?: string; slot?: number }): string {
  return command.command
    .replace("<密碼>", () => values.password ?? "<密碼>")
    .replace("<格位號碼>", () => String(values.slot ?? "<格位號碼>"));
}
