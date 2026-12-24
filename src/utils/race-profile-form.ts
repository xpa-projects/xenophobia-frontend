import type { PenaltyItem, ProfileDefaults, ProfileOptions, ProfileParams } from "@/types/race-profile";

/**
 * The racing profile form works without JavaScript, so it is flat named fields (spec race-profiles
 * 「前台的設定檔頁」). These helpers only change the shape: values for the form, the JSON the backend wants,
 * and the backend's field paths back to form fields. Every rule is checked by the backend.
 */

/** Form field name → value, as a FormData would hold it ("on" for ticked boxes). */
export type ProfileFormValues = Record<string, string>;

const CHECKED = "on";
const PENALTY_PREFIX = "penalties.item.";
const str = (value: number | null | undefined) => (value === null || value === undefined ? "" : String(value));
const box = (on: boolean) => (on ? CHECKED : "");

/** The form's starting values from a saved profile, or from a template (no track or cars). */
export function profileFormValues(
  source: ProfileDefaults & Partial<Pick<ProfileParams, "trackId" | "cars" | "bopScope">>,
  extra: { name?: string; visibility?: string } = {},
): ProfileFormValues {
  const { sessions } = source;
  const values: ProfileFormValues = {
    name: extra.name ?? "",
    visibility: extra.visibility ?? "shared",
    trackId: source.trackId ?? "",
    bopScope: source.bopScope ?? "",
    "practice.enabled": box(!!sessions.practice),
    "practice.minutes": str(sessions.practice?.minutes ?? 30),
    "qualify.enabled": box(!!sessions.qualify),
    "qualify.minutes": str(sessions.qualify?.minutes ?? 15),
    "race.enabled": box(!!sessions.race),
    "race.mode": sessions.race?.minutes ? "minutes" : "laps",
    "race.value": str(sessions.race?.laps ?? sessions.race?.minutes ?? 12),
    "secondRace.enabled": box(!!sessions.secondRace),
    "secondRace.positions":
      sessions.secondRace?.reversedPositions === -1 ? "all" : str(sessions.secondRace?.reversedPositions ?? 8),
    "assists.abs": source.assists.abs,
    "assists.tc": source.assists.tc,
    "assists.stability": box(source.assists.stability),
    "assists.autoClutch": box(source.assists.autoClutch),
    "assists.tyreBlankets": box(source.assists.tyreBlankets),
    damagePercent: str(source.damagePercent),
    tyreWearPercent: str(source.tyreWearPercent),
    fuelPercent: str(source.fuelPercent),
    grip: source.grip,
    "weather.0.graphics": source.weather[0]?.graphics ?? "",
    "weather.0.ambientC": str(source.weather[0]?.ambientC),
    "weather.1.enabled": box(source.weather.length > 1),
    "weather.1.graphics": source.weather[1]?.graphics ?? source.weather[0]?.graphics ?? "",
    "weather.1.ambientC": str(source.weather[1]?.ambientC ?? source.weather[0]?.ambientC),
    timeOfDay: source.timeOfDay,
    timeMultiplier: str(source.timeMultiplier),
    raceOverTimeSeconds: str(source.raceOverTimeSeconds),
    resultScreenSeconds: str(source.resultScreenSeconds ?? 10),
    startRule: source.startRule,
    allowedTyresOut: str(source.allowedTyresOut),
    "penalties.kick": box(source.penalties.kick),
    "penalties.massAccidentVsc": box(source.penalties.massAccidentVsc),
    "points.enabled": box(!!source.points),
    "points.table": source.points ? source.points.table.join(",") : "",
    "points.poleBonus": str(source.points?.poleBonus ?? 0),
  };
  for (const code of source.penalties.items) values[`${PENALTY_PREFIX}${code}`] = CHECKED;
  for (const car of source.cars ?? []) {
    values[`car.${car.carId}.selected`] = CHECKED;
    values[`car.${car.carId}.maxCount`] = str(car.maxCount);
    values[`car.${car.carId}.ballastKg`] = str(car.bop?.ballastKg);
    values[`car.${car.carId}.restrictor`] = str(car.bop?.restrictor);
    for (const skinId of car.skinIds ?? []) values[`car.${car.carId}.skin.${skinId}`] = CHECKED;
  }
  return values;
}

/** A submitted FormData as the values map (what the form shows again after a refusal). */
export function formValues(form: FormData): ProfileFormValues {
  const values: ProfileFormValues = {};
  for (const [name, value] of form.entries()) {
    if (typeof value === "string" && !name.startsWith("$ACTION")) values[name] = value;
  }
  return values;
}

/** A number when the text is one; blank is undefined; anything else goes as typed so the backend names it. */
function num(text: string | undefined): number | string | undefined {
  const value = (text ?? "").trim();
  if (value === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : value;
}

const on = (values: ProfileFormValues, name: string) => values[name] === CHECKED;

/** The ticked boxes named `<prefix><id>`, as their ids in the form's order. */
function ticked(values: ProfileFormValues, prefix: string): string[] {
  return Object.keys(values)
    .filter((name) => name.startsWith(prefix) && values[name] === CHECKED)
    .map((name) => name.slice(prefix.length));
}

/** The penalty items switched on, in the form's order. */
export const tickedPenalties = (values: ProfileFormValues) => ticked(values, PENALTY_PREFIX);

/**
 * What the chosen track's missing boundary data means for the penalties switched on (spec race-profiles
 * 「設定檔的邊界資料提醒」); none while every penalty is off. Wording only: the statuses are the backend's.
 */
export function boundaryNotes(
  track: ProfileOptions["tracks"][number] | undefined,
  codes: string[],
  items: PenaltyItem[],
): string[] {
  if (!track || codes.length === 0) return [];
  const lacking = (kind: "pit" | "track") =>
    track.boundaries.filter((item) => item[kind] === "no").map((item) => item.server);
  const noPit = lacking("pit");
  const noTrack = lacking("track");
  const affected = items.filter((item) => item.needsTrackBoundary && codes.includes(item.code));
  return [
    ...(noPit.length > 0
      ? [`${track.name} 在 ${noPit.join("、")} 沒有維修區邊界，不能在那裡開設這份設定檔的正賽。`]
      : []),
    ...(noTrack.length > 0 && affected.length > 0
      ? [
          `${track.name} 在 ${noTrack.join("、")} 沒有賽道邊界，${affected.map((item) => `「${item.label}」`).join("、")}在那裡不會生效。`,
        ]
      : []),
  ];
}

/**
 * The JSON body for the backend, plus the ticked cars in the order sent (to map `cars.N.*` errors back).
 * `carIds` is every car the form listed, in its order.
 */
export function profilePayload(values: ProfileFormValues, carIds: string[]) {
  const sentCars = carIds.filter((id) => on(values, `car.${id}.selected`));
  const raceValue = num(values["race.value"]);
  const positions = values["secondRace.positions"];
  const pointsText = (values["points.table"] ?? "").trim();
  const payload = {
    name: values.name ?? "",
    visibility: values.visibility ?? "shared",
    trackId: values.trackId ?? "",
    // "" = the track's own table (spec race-profiles「設定檔的 BOP 表」).
    bopScope: values.bopScope ? values.bopScope : null,
    cars: sentCars.map((id) => {
      const ballastKg = num(values[`car.${id}.ballastKg`]);
      const restrictor = num(values[`car.${id}.restrictor`]);
      return {
        carId: id,
        maxCount: num(values[`car.${id}.maxCount`]) ?? null,
        bop: ballastKg === undefined && restrictor === undefined ? null : { ballastKg, restrictor },
        // None ticked = any skin.
        skinIds: ticked(values, `car.${id}.skin.`),
      };
    }),
    sessions: {
      practice: on(values, "practice.enabled") ? { minutes: num(values["practice.minutes"]) } : null,
      qualify: on(values, "qualify.enabled") ? { minutes: num(values["qualify.minutes"]) } : null,
      race: on(values, "race.enabled")
        ? values["race.mode"] === "minutes"
          ? { laps: null, minutes: raceValue }
          : { laps: raceValue, minutes: null }
        : null,
      secondRace: on(values, "secondRace.enabled")
        ? { reversedPositions: positions === "all" ? -1 : num(positions) }
        : null,
    },
    assists: {
      abs: values["assists.abs"] ?? "",
      tc: values["assists.tc"] ?? "",
      stability: on(values, "assists.stability"),
      autoClutch: on(values, "assists.autoClutch"),
      tyreBlankets: on(values, "assists.tyreBlankets"),
    },
    damagePercent: num(values.damagePercent),
    tyreWearPercent: num(values.tyreWearPercent),
    fuelPercent: num(values.fuelPercent),
    grip: values.grip ?? "",
    weather: [
      { graphics: values["weather.0.graphics"] ?? "", ambientC: num(values["weather.0.ambientC"]) },
      ...(on(values, "weather.1.enabled")
        ? [{ graphics: values["weather.1.graphics"] ?? "", ambientC: num(values["weather.1.ambientC"]) }]
        : []),
    ],
    timeOfDay: (values.timeOfDay ?? "").trim(),
    timeMultiplier: num(values.timeMultiplier),
    raceOverTimeSeconds: num(values.raceOverTimeSeconds),
    resultScreenSeconds: num(values.resultScreenSeconds),
    startRule: values.startRule ?? "",
    allowedTyresOut: num(values.allowedTyresOut),
    penalties: {
      items: tickedPenalties(values),
      kick: on(values, "penalties.kick"),
      massAccidentVsc: on(values, "penalties.massAccidentVsc"),
    },
    points: on(values, "points.enabled")
      ? {
          table:
            pointsText === ""
              ? []
              : pointsText
                  .split(/[,，\s]+/)
                  .filter(Boolean)
                  .map((item) => num(item)),
          poleBonus: num(values["points.poleBonus"]) ?? 0,
        }
      : null,
  };
  return { payload, sentCars };
}

/**
 * The rules alone, for a racing event (spec race-events「開場時調整規則」): the profile body without its name and
 * scope, plus where the rules came from and how this change is saved. `source` is the hidden `source` field:
 * `profile:<id>` (with `sourceVersion`) or `template:<code>`.
 */
export function eventRulesPayload(values: ProfileFormValues, carIds: string[]) {
  const { payload, sentCars } = profilePayload(values, carIds);
  const { name: _name, visibility: _visibility, ...rules } = payload;
  void _name;
  void _visibility;
  const source = parseRulesSource(values.source);
  const version = num(values.sourceVersion);
  const save = values.save || "event";
  return {
    payload: {
      ...rules,
      ...(source?.kind === "profile" ? { sourceProfileId: source.id, sourceVersion: version } : {}),
      ...(source?.kind === "template" ? { sourceTemplate: source.id } : {}),
      save,
      ...(save === "copy"
        ? { saveName: (values.saveName ?? "").trim(), saveVisibility: values.saveVisibility || undefined }
        : {}),
    },
    sentCars,
  };
}

/** `profile:<id>` or `template:<code>` (the load form's choice); anything else null. */
export function parseRulesSource(text: string | undefined): { kind: "profile" | "template"; id: string } | null {
  const match = /^(profile|template):(.+)$/.exec(text ?? "");
  return match ? { kind: match[1] as "profile" | "template", id: match[2] } : null;
}

/** Where a backend field path shows on the form (the first error per field wins). */
export function formFieldErrors(fields: Record<string, string> | undefined, sentCars: string[]) {
  const errors: Record<string, string> = {};
  const put = (name: string, message: string) => {
    if (!(name in errors)) errors[name] = message;
  };
  for (const [path, message] of Object.entries(fields ?? {})) {
    const car = path.match(/^cars\.(\d+)\.(.+)$/);
    if (car) {
      const id = sentCars[Number(car[1])];
      const field = car[2].replace(/^bop\./, "");
      put(id ? `car.${id}.${field === "carId" ? "selected" : field}` : "cars", message);
      continue;
    }
    const session = path.match(/^sessions\.(practice|qualify)/);
    if (session) put(`${session[1]}.minutes`, message);
    else if (path.startsWith("sessions.race")) put("race.value", message);
    else if (path.startsWith("sessions.secondRace")) put("secondRace.positions", message);
    else if (path.startsWith("penalties.items")) put("penalties.items", message);
    else if (path.startsWith("points.table")) put("points.table", message);
    else if (path === "sourceProfileId" || path === "sourceTemplate" || path === "sourceVersion")
      put("source", message);
    else put(path, message);
  }
  return errors;
}

/**
 * Which picture a car's thumbnail shows on the form (spec race-profiles「前台的設定檔頁」, like the admin's):
 * the skin being pointed at or focused if it has a preview, else the only ticked skin if it has one, else the
 * car's picture (`skinId` null). Presentation only; urls stay the backend's media paths.
 */
export function rowPicture(
  carPictureUrl: string | null,
  skins: { id: string; imageUrl: string | null }[],
  picked: ReadonlySet<string>,
  pointed: string | null,
): { url: string | null; skinId: string | null } {
  const withPicture = (id: string | null | undefined) => skins.find((skin) => skin.id === id && skin.imageUrl);
  const shown = withPicture(pointed) ?? (picked.size === 1 ? withPicture([...picked][0]) : undefined);
  return shown ? { url: shown.imageUrl, skinId: shown.id } : { url: carPictureUrl, skinId: null };
}
