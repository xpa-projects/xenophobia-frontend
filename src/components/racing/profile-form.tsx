"use client";

import { Check, ChevronDown } from "lucide-react";
import { useActionState, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { CheckboxField, FormField, FormMessage, SelectField, SubmitButton } from "@/components/member/form-controls";
import { CarThumb } from "@/components/racing/car-thumb";
import { PenaltyFields } from "@/components/racing/penalty-fields";
import { ProfilePageLayout, SECTION_SCROLL_MARGIN, type ProfileSection } from "@/components/racing/profile-layout";
import { cn } from "@/lib/utils";
import type { Choice, ProfileActionState, ProfileOptions } from "@/types/race-profile";
import { mediaUrl } from "@/utils/media";
import {
  boundaryNotes,
  formValues,
  rowPicture,
  tickedPenalties,
  type ProfileFormValues,
} from "@/utils/race-profile-form";

export type ProfileFormAction = (state: ProfileActionState, form: FormData) => Promise<ProfileActionState>;

interface ProfileFormProps {
  /** Bound by the page (create, or update with the id). */
  action: ProfileFormAction;
  options: ProfileOptions;
  initial: ProfileFormValues;
  submitLabel: string;
  /** The version read, sent back with an update. */
  version?: number;
  /** Shared/private is chosen only when creating (copy to change it later). */
  chooseVisibility?: boolean;
  /** Blocks of the page shown before the form (the ini import), listed in the contents too. */
  before?: ProfileSection[];
  /** Blocks of the page shown after the form (real BOP, copy, delete), outside the form element. */
  after?: ProfileSection[];
  /**
   * Rules only (spec race-events「開場時調整規則」): no name or scope, the event's own pages add their groups
   * inside the form through `insideBefore`/`insideAfter`, which get what the form shows now.
   */
  rulesOnly?: boolean;
  insideBefore?: (shown: InsideContext) => ProfileSection[];
  insideAfter?: (shown: InsideContext) => ProfileSection[];
  /** Fixed hidden fields sent with the form (where the rules came from). */
  hiddenFields?: Record<string, string>;
  /** A note under a car's card, by car id (the BOP changes on the 修改規則 page). */
  carNotes?: Record<string, ReactNode>;
  /** The contents' accessible name. */
  tocLabel?: string;
}

/** What groups added inside the form show: the values and errors of the last answer. */
export interface InsideContext {
  values: ProfileFormValues;
  errors: Record<string, string>;
}

/** The form's id, so the save button beside the contents submits it from outside (spec race-profiles「前台的設定檔頁」). */
export const PROFILE_FORM_ID = "profile-form";

/** The form's groups in order: their anchors and their names in the page's contents. */
const GROUPS = {
  basic: { id: "profile-basic", label: "基本資料" },
  cars: { id: "profile-cars", label: "車種" },
  sessions: { id: "profile-sessions", label: "節次" },
  assists: { id: "profile-assists", label: "輔助與損壞" },
  conditions: { id: "profile-conditions", label: "賽道與天氣" },
  rules: { id: "profile-race-rules", label: "比賽規則" },
  penalties: { id: "profile-penalties", label: "判罰" },
  points: { id: "profile-points", label: "積分" },
} as const;

const choices = (items: { code: string; label: string }[]) =>
  items.map((item) => ({ value: item.code, label: item.label }));

/**
 * The racing profile form (spec race-profiles「前台的設定檔頁」): plain named fields, so it works without
 * JavaScript. It lays out the whole page through `ProfilePageLayout`: the contents (`before`, its own groups,
 * `after`) and a second save button beside them, which submits the form through its `form` attribute. Every car
 * in the list is a card (tick it, set its limit and BOP, open its skins), the second weather has its own box, and
 * the points are one comma-separated field. After a refusal it shows what was sent.
 */
export function ProfileForm({
  action,
  options,
  initial,
  submitLabel,
  version,
  chooseVisibility,
  before = [],
  after = [],
  rulesOnly = false,
  insideBefore,
  insideAfter,
  hiddenFields = {},
  carNotes = {},
  tocLabel,
}: ProfileFormProps) {
  const [state, formAction, pending] = useActionState<ProfileActionState, FormData>(action, {});
  // useActionState queues a second submit, so a double click on 建立 would create two profiles: refuse it here.
  const sending = useRef(false);
  useEffect(() => {
    if (!pending) sending.current = false;
  }, [pending]);
  const guardSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (sending.current) event.preventDefault();
    else sending.current = true;
  };
  const values = state.values ?? initial;
  const errors = state.fields ?? {};
  // What the boundary reminder follows: the track and the penalties picked since the last answer.
  const [live, setLive] = useState<{ for: ProfileActionState; values: ProfileFormValues }>({ for: state, values });
  const shown = live.for === state ? live.values : values;
  const follow = (event: FormEvent<HTMLFormElement>) => {
    // Read by the source picker before loading other rules over these (spec race-events「開設賽事頁」).
    event.currentTarget.dataset.dirty = "true";
    const { name } = event.target as HTMLInputElement;
    if (name === "trackId" || name.startsWith("penalties.item.")) {
      setLive({ for: state, values: formValues(new FormData(event.currentTarget)) });
    }
  };
  const text = (name: string) => values[name] ?? "";
  const checked = (name: string) => values[name] === "on";
  const pointHint = options.pointTables.map((table) => `${table.label}：${table.table.join(",")}`).join("；");

  const shownInside = { values, errors };
  const beforeInside = insideBefore?.(shownInside) ?? [];
  const afterInside = insideAfter?.(shownInside) ?? [];
  const groups = rulesOnly
    ? Object.values(GROUPS).map((g) => (g === GROUPS.basic ? { ...g, label: "賽道" } : g))
    : Object.values(GROUPS);
  const toc = [...before, ...beforeInside, ...groups, ...afterInside, ...after].map(({ id, label }) => ({
    id,
    label,
  }));

  return (
    <ProfilePageLayout
      toc={toc}
      tocLabel={tocLabel}
      aside={
        <div className="hidden flex-col items-start gap-3 lg:flex">
          <SubmitButton pending={pending} form={PROFILE_FORM_ID}>
            {submitLabel}
          </SubmitButton>
          <FormMessage state={state} />
        </div>
      }
    >
      {before.map((section) => (
        <div key={section.id} id={section.id} className={SECTION_SCROLL_MARGIN}>
          {section.content}
        </div>
      ))}
      <form
        id={PROFILE_FORM_ID}
        action={formAction}
        onSubmit={guardSubmit}
        onChange={follow}
        className="flex flex-col gap-10"
      >
        <input type="hidden" name="carIds" value={options.cars.map((car) => car.id).join(",")} />
        {version !== undefined && <input type="hidden" name="version" value={version} />}
        {Object.entries(hiddenFields).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        {beforeInside.map((section) => (
          <div key={section.id} id={section.id} className={SECTION_SCROLL_MARGIN}>
            {section.content}
          </div>
        ))}

        <Group id={GROUPS.basic.id} title={rulesOnly ? "賽道" : "基本資料"}>
          {!rulesOnly && (
            <FormField
              id="profile-name"
              name="name"
              label="名稱"
              required
              maxLength={40}
              defaultValue={text("name")}
              error={errors.name}
            />
          )}
          {rulesOnly ? null : chooseVisibility && options.visibilities.length > 1 ? (
            <SelectField
              id="profile-visibility"
              name="visibility"
              label="範圍"
              required
              placeholder="請選擇"
              options={choices(options.visibilities)}
              defaultValue={text("visibility")}
              error={errors.visibility}
            />
          ) : chooseVisibility ? (
            <OnlyScope scope={options.visibilities[0]} error={errors.visibility} />
          ) : (
            <input type="hidden" name="visibility" value={text("visibility")} />
          )}
          <SelectField
            id="profile-track"
            name="trackId"
            label="賽道"
            required
            placeholder="請選擇賽道"
            options={options.tracks.map((track) => ({
              value: track.id,
              label: track.layout
                ? `${track.name}（${track.folder} / ${track.layout}）`
                : `${track.name}（${track.folder}）`,
            }))}
            defaultValue={text("trackId")}
            error={errors.trackId}
          />
        </Group>

        <Group
          id={GROUPS.cars.id}
          title="車種"
          note="勾選要開放的車。台數上限留空＝不限；加重與進氣限制留空＝開場時依 BOP 表帶入，要覆寫時兩個都要填。"
        >
          {errors.cars && <FieldError id="profile-cars-error">{errors.cars}</FieldError>}
          <div className="max-w-md">
            <SelectField
              id="profile-bop-scope"
              name="bopScope"
              label="BOP 表"
              placeholder="跟著賽道（預設）"
              options={[
                { value: "general", label: "通用組" },
                ...options.tracks.map((track) => ({ value: track.id, label: `${track.name} 的表` })),
              ]}
              defaultValue={text("bopScope")}
              error={errors.bopScope}
            />
            <p className="mt-2 text-caption text-ink-muted">
              沒有覆寫的車從這張表帶入 BOP；選別條賽道時，那張表沒有的車退回通用組。
            </p>
          </div>
          {options.cars.length === 0 ? (
            <p className="text-body text-ink-secondary">車種清單還是空的，請管理員先在後台新增車種。</p>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-4">
              {options.cars.map((car) => {
                const base = `car.${car.id}`;
                const picked = (car.skins ?? []).filter((skin) => checked(`${base}.skin.${skin.id}`)).map((s) => s.id);
                return (
                  <ProfileCarCard
                    // Remount when the form comes back with other values, so the thumbnail follows them.
                    key={`${car.id}:${picked.join(",")}`}
                    car={car}
                    selected={checked(`${base}.selected`)}
                    picked={picked}
                    text={text}
                    errors={errors}
                    note={carNotes[car.id]}
                  />
                );
              })}
            </div>
          )}
        </Group>

        <Group
          id={GROUPS.sessions.id}
          title="節次"
          note="練習、排位、正賽各至多一節，順序固定。正賽前要有練習或排位，讓車手有時間進入伺服器。只有練習節＝計時賽（不計積分）。"
        >
          {errors.sessions && <FieldError id="profile-sessions-error">{errors.sessions}</FieldError>}
          <SessionRow
            box={
              <CheckboxField id="profile-practice" name="practice.enabled" defaultChecked={checked("practice.enabled")}>
                練習
              </CheckboxField>
            }
          >
            <FormField
              id="profile-practice-minutes"
              name="practice.minutes"
              label="練習時長（分鐘）"
              type="number"
              min={1}
              defaultValue={text("practice.minutes")}
              error={errors["practice.minutes"]}
            />
          </SessionRow>
          <SessionRow
            box={
              <CheckboxField id="profile-qualify" name="qualify.enabled" defaultChecked={checked("qualify.enabled")}>
                排位
              </CheckboxField>
            }
          >
            <FormField
              id="profile-qualify-minutes"
              name="qualify.minutes"
              label="排位時長（分鐘）"
              type="number"
              min={1}
              defaultValue={text("qualify.minutes")}
              error={errors["qualify.minutes"]}
            />
          </SessionRow>
          <SessionRow
            box={
              <CheckboxField id="profile-race" name="race.enabled" defaultChecked={checked("race.enabled")}>
                正賽
              </CheckboxField>
            }
          >
            <SelectField
              id="profile-race-mode"
              name="race.mode"
              label="正賽長度單位"
              placeholder="請選擇"
              options={[
                { value: "laps", label: "圈數" },
                { value: "minutes", label: "分鐘" },
              ]}
              defaultValue={text("race.mode")}
            />
            <FormField
              id="profile-race-value"
              name="race.value"
              label="正賽圈數或分鐘"
              type="number"
              min={1}
              defaultValue={text("race.value")}
              error={errors["race.value"]}
            />
          </SessionRow>
          <SessionRow
            box={
              <CheckboxField
                id="profile-second-race"
                name="secondRace.enabled"
                defaultChecked={checked("secondRace.enabled")}
              >
                第二場正賽（反轉發車）
              </CheckboxField>
            }
          >
            <SelectField
              id="profile-second-race-positions"
              name="secondRace.positions"
              label="反轉前幾名"
              placeholder="請選擇"
              options={[
                { value: "all", label: "全部反轉" },
                ...Array.from({ length: 29 }, (_, i) => ({ value: String(i + 2), label: `前 ${i + 2} 名` })),
              ]}
              defaultValue={text("secondRace.positions")}
              error={errors["secondRace.positions"]}
            />
          </SessionRow>
        </Group>

        <Group id={GROUPS.assists.id} title="輔助與損壞">
          <div className="grid gap-6 sm:grid-cols-2">
            <SelectField
              id="profile-abs"
              name="assists.abs"
              label="ABS"
              required
              placeholder="請選擇"
              options={choices(options.assistLevels)}
              defaultValue={text("assists.abs")}
              error={errors["assists.abs"]}
            />
            <SelectField
              id="profile-tc"
              name="assists.tc"
              label="TC"
              required
              placeholder="請選擇"
              options={choices(options.assistLevels)}
              defaultValue={text("assists.tc")}
              error={errors["assists.tc"]}
            />
          </div>
          <div className="flex flex-wrap gap-x-8 gap-y-3">
            <CheckboxField
              id="profile-stability"
              name="assists.stability"
              defaultChecked={checked("assists.stability")}
            >
              允許車身穩定
            </CheckboxField>
            <CheckboxField
              id="profile-autoclutch"
              name="assists.autoClutch"
              defaultChecked={checked("assists.autoClutch")}
            >
              允許自動離合
            </CheckboxField>
            <CheckboxField
              id="profile-blankets"
              name="assists.tyreBlankets"
              defaultChecked={checked("assists.tyreBlankets")}
            >
              輪胎預熱毯
            </CheckboxField>
          </div>
          <div className="grid gap-6 sm:grid-cols-3">
            <FormField
              id="profile-damage"
              name="damagePercent"
              label="損壞倍率（%）"
              type="number"
              required
              min={0}
              max={100}
              defaultValue={text("damagePercent")}
              error={errors.damagePercent}
            />
            <FormField
              id="profile-tyre-wear"
              name="tyreWearPercent"
              label="輪胎磨耗（%）"
              type="number"
              required
              min={0}
              max={500}
              hint="0＝不磨耗"
              defaultValue={text("tyreWearPercent")}
              error={errors.tyreWearPercent}
            />
            <FormField
              id="profile-fuel"
              name="fuelPercent"
              label="油耗（%）"
              type="number"
              required
              min={0}
              max={500}
              hint="0＝不耗油"
              defaultValue={text("fuelPercent")}
              error={errors.fuelPercent}
            />
          </div>
        </Group>

        <Group id={GROUPS.conditions.id} title="賽道與天氣">
          <SelectField
            id="profile-grip"
            name="grip"
            label="抓地力"
            required
            placeholder="請選擇"
            options={choices(options.gripPresets)}
            defaultValue={text("grip")}
            error={errors.grip}
          />
          <div className="grid gap-6 sm:grid-cols-2">
            <SelectField
              id="profile-weather-0"
              name="weather.0.graphics"
              label="天氣"
              required
              placeholder="請選擇天氣"
              options={choices(options.weathers)}
              defaultValue={text("weather.0.graphics")}
              error={errors["weather.0.graphics"]}
            />
            <FormField
              id="profile-weather-0-ambient"
              name="weather.0.ambientC"
              label="氣溫（°C）"
              type="number"
              required
              min={0}
              max={40}
              defaultValue={text("weather.0.ambientC")}
              error={errors["weather.0.ambientC"]}
            />
          </div>
          <CheckboxField id="profile-weather-1" name="weather.1.enabled" defaultChecked={checked("weather.1.enabled")}>
            使用第二組天氣
          </CheckboxField>
          <div className="grid gap-6 sm:grid-cols-2">
            <SelectField
              id="profile-weather-1-graphics"
              name="weather.1.graphics"
              label="第二組天氣"
              placeholder="請選擇天氣"
              options={choices(options.weathers)}
              defaultValue={text("weather.1.graphics")}
              error={errors["weather.1.graphics"]}
            />
            <FormField
              id="profile-weather-1-ambient"
              name="weather.1.ambientC"
              label="第二組天氣的氣溫（°C）"
              type="number"
              min={0}
              max={40}
              defaultValue={text("weather.1.ambientC")}
              error={errors["weather.1.ambientC"]}
            />
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <FormField
              id="profile-time"
              name="timeOfDay"
              label="比賽時刻"
              required
              maxLength={5}
              hint="08:00 到 18:00，例如 14:00"
              defaultValue={text("timeOfDay")}
              error={errors.timeOfDay}
            />
            <FormField
              id="profile-time-mult"
              name="timeMultiplier"
              label="時間流逝倍率"
              type="number"
              required
              min={1}
              max={10}
              defaultValue={text("timeMultiplier")}
              error={errors.timeMultiplier}
            />
          </div>
        </Group>

        <Group id={GROUPS.rules.id} title="比賽規則">
          <div className="grid gap-6 sm:grid-cols-3">
            <FormField
              id="profile-over-time"
              name="raceOverTimeSeconds"
              label="完賽等待（秒）"
              type="number"
              required
              min={30}
              max={600}
              hint="冠軍完賽後，其他人還有多久可以跑完"
              defaultValue={text("raceOverTimeSeconds")}
              error={errors.raceOverTimeSeconds}
            />
            <FormField
              id="profile-result-screen"
              name="resultScreenSeconds"
              label="成績畫面時間（秒）"
              type="number"
              required
              min={0}
              max={300}
              hint="每節結束後停在成績畫面多久"
              defaultValue={text("resultScreenSeconds")}
              error={errors.resultScreenSeconds}
            />
            <SelectField
              id="profile-start-rule"
              name="startRule"
              label="起步規則"
              required
              placeholder="請選擇"
              options={choices(options.startRules)}
              defaultValue={text("startRule")}
              error={errors.startRule}
            />
            <FormField
              id="profile-tyres-out"
              name="allowedTyresOut"
              label="允許出界輪數"
              type="number"
              required
              min={0}
              max={4}
              defaultValue={text("allowedTyresOut")}
              error={errors.allowedTyresOut}
            />
          </div>
        </Group>

        <Group
          id={GROUPS.penalties.id}
          title="判罰"
          note="只在正賽生效：勾選的項目由判罰外掛在比賽中當場要求進站通過。全部不勾＝由管理員賽後判罰。"
        >
          {errors.penalties && <FieldError id="profile-penalties-error">{errors.penalties}</FieldError>}
          <PenaltyFields
            items={options.penaltyItems}
            notes={boundaryNotes(
              options.tracks.find((track) => track.id === shown.trackId),
              tickedPenalties(shown),
              options.penaltyItems,
            )}
            checked={checked}
            error={errors["penalties.items"]}
          />
        </Group>

        <Group id={GROUPS.points.id} title="積分" note="計時賽不計積分。">
          {errors.points && <FieldError id="profile-points-error">{errors.points}</FieldError>}
          <CheckboxField id="profile-points" name="points.enabled" defaultChecked={checked("points.enabled")}>
            計算積分
          </CheckboxField>
          <FormField
            id="profile-points-table"
            name="points.table"
            label="各名次積分"
            hint={`第 1 名起，以逗號分隔。可以複製內建的積分表：${pointHint}`}
            defaultValue={text("points.table")}
            error={errors["points.table"]}
          />
          <FormField
            id="profile-pole"
            name="points.poleBonus"
            label="Pole 加分"
            type="number"
            min={0}
            max={10}
            defaultValue={text("points.poleBonus")}
            error={errors["points.poleBonus"]}
          />
        </Group>

        {afterInside.map((section) => (
          <div key={section.id} id={section.id} className={SECTION_SCROLL_MARGIN}>
            {section.content}
          </div>
        ))}

        <div className="flex flex-col items-start gap-3">
          <SubmitButton pending={pending}>{submitLabel}</SubmitButton>
          {/* Beside the contents from lg; one copy shown at a time, so it is announced once. */}
          <div className="lg:hidden">
            <FormMessage state={state} />
          </div>
        </div>
      </form>
      {after.map((section) => (
        <div key={section.id} id={section.id} className={SECTION_SCROLL_MARGIN}>
          {section.content}
        </div>
      ))}
    </ProfilePageLayout>
  );
}

function Group({ id, title, note, children }: { id: string; title: string; note?: string; children: ReactNode }) {
  return (
    <fieldset id={id} className={cn("flex flex-col gap-6 border-t border-line pt-6", SECTION_SCROLL_MARGIN)}>
      <legend className="pr-3 text-h3">{title}</legend>
      {note && <p className="text-caption text-ink-secondary">{note}</p>}
      {children}
    </fieldset>
  );
}

function SessionRow({ box, children }: { box: ReactNode; children: ReactNode }) {
  return (
    <div className="grid gap-4 sm:grid-cols-[12rem_1fr_1fr] sm:items-end">
      <div className="sm:pb-3">{box}</div>
      {children}
    </div>
  );
}

function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} role="alert" className="text-caption text-destructive">
      {children}
    </p>
  );
}

const CAR_NUMBERS = [
  ["maxCount", "台數上限", "台數上限"],
  ["ballastKg", "加重（kg）", "加重 kg"],
  ["restrictor", "進氣限制（%）", "進氣 %"],
] as const;

type ProfileCar = ProfileOptions["cars"][number];

/** A skin whose name is just its folder (no name given) shows the text once. */
const nameIsFolder = (skin: { name: string; folder: string }) =>
  skin.name.trim().toLowerCase() === skin.folder.trim().toLowerCase();

/**
 * One car on the form (spec race-profiles「前台的設定檔頁」): a card with the picture, tick, name and folder and the
 * three numbers, then its skins folded in a `<details>` (open when the backend refused them). The fold shows only
 * while the car is ticked, and an open fold makes the card span the whole row (CSS `:has()` in globals.css, so
 * without JavaScript too). The inputs stay uncontrolled; the state only picks the picture (`rowPicture()`) and
 * counts the ticked skins for the summary.
 */
function ProfileCarCard({
  car,
  selected,
  picked: initialPicked,
  text,
  errors,
  note,
}: {
  car: ProfileCar;
  selected: boolean;
  picked: string[];
  text: (name: string) => string;
  errors: Record<string, string>;
  note?: ReactNode;
}) {
  const [picked, setPicked] = useState(() => new Set(initialPicked));
  const [pointed, setPointed] = useState<string | null>(null);
  const base = `car.${car.id}`;
  const id = `profile-car-${car.id}`;
  const skins = car.skins ?? [];
  const selectError = errors[`${base}.selected`];
  const skinError = errors[`${base}.skinIds`];
  const picture = rowPicture(car.pictureUrl, skins, picked, pointed);
  const shownSkin = skins.find((skin) => skin.id === picture.skinId);

  const toggle = (skinId: string, on: boolean) =>
    setPicked((current) => {
      const next = new Set(current);
      if (on) next.add(skinId);
      else next.delete(skinId);
      return next;
    });

  return (
    <div
      data-profile-car={car.id}
      className="flex min-w-0 flex-col rounded-sm border border-line bg-surface has-[[data-car-select]:checked]:border-signal"
    >
      <div data-car-head className="flex flex-col gap-3 p-3">
        <CarThumb url={picture.url} alt={shownSkin ? `${car.name}・${shownSkin.name}` : car.name} size="fill" />
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex items-start gap-3">
            <input
              id={id}
              name={`${base}.selected`}
              type="checkbox"
              data-car-select
              defaultChecked={selected}
              aria-invalid={selectError ? true : undefined}
              aria-describedby={selectError ? `${id}-error` : undefined}
              className="mt-1 size-4 shrink-0 accent-signal focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            />
            <label htmlFor={id} className="min-w-0 text-body text-ink [overflow-wrap:anywhere]">
              {car.name}
              <span className="block font-mono text-caption break-all text-ink-muted">{car.folder}</span>
            </label>
          </div>
          {selectError && (
            <p id={`${id}-error`} className="text-caption text-destructive">
              {selectError}
            </p>
          )}
          {note}
          <div className="grid grid-cols-3 gap-2">
            {CAR_NUMBERS.map(([field, label, short]) => (
              <CellNumber
                key={field}
                id={`${id}-${field}`}
                name={`${base}.${field}`}
                carName={car.name}
                label={label}
                shortLabel={short}
                defaultValue={text(`${base}.${field}`)}
                error={errors[`${base}.${field}`]}
              />
            ))}
          </div>
        </div>
      </div>
      {skins.length > 0 && (
        <details
          data-car-skins-fold
          open={Boolean(skinError)}
          className="group/skins mt-auto border-t border-line-subtle"
        >
          <summary
            className={cn(
              "flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5 text-caption text-ink-secondary hover:text-ink",
              "focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none [&::-webkit-details-marker]:hidden",
            )}
          >
            <span>
              車漆 {skins.length} 款・{picked.size > 0 ? `已選 ${picked.size} 款` : "不限"}
            </span>
            <ChevronDown
              aria-hidden
              className="size-4 shrink-0 transition-transform group-open/skins:rotate-180 motion-reduce:transition-none"
            />
          </summary>
          <fieldset
            data-car-skins
            className="px-3 pb-3"
            aria-describedby={skinError ? `${id}-skins-error` : undefined}
            onMouseLeave={() => setPointed(null)}
          >
            <legend className="text-caption text-ink-muted">
              {car.name} 允許的車漆（都不勾＝不限；只勾一款＝固定顏色）
            </legend>
            <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-3">
              {skins.map((skin) => (
                <label
                  key={skin.id}
                  data-skin-tile={skin.id}
                  className={cn(
                    "group relative flex min-w-0 cursor-pointer flex-col gap-1.5 rounded-sm border border-line p-2",
                    "hover:border-line-strong has-checked:border-signal",
                    "has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                  )}
                  onMouseEnter={() => setPointed(skin.id)}
                >
                  <input
                    type="checkbox"
                    name={`${base}.skin.${skin.id}`}
                    defaultChecked={initialPicked.includes(skin.id)}
                    onChange={(event) => toggle(skin.id, event.currentTarget.checked)}
                    onFocus={() => setPointed(skin.id)}
                    onBlur={() => setPointed(null)}
                    className="sr-only"
                  />
                  {skin.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- uploaded media from the backend
                    <img
                      src={mediaUrl(skin.imageUrl)}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="aspect-video w-full rounded-sm bg-surface-elevated object-cover"
                    />
                  ) : (
                    <span className="flex aspect-video w-full items-center justify-center rounded-sm bg-surface-elevated text-caption text-ink-muted">
                      沒有預覽圖
                    </span>
                  )}
                  <span data-skin-name className="text-body text-ink [overflow-wrap:anywhere]">
                    {skin.name}
                  </span>
                  {!nameIsFolder(skin) && (
                    <span className="font-mono text-caption break-all text-ink-muted">{skin.folder}</span>
                  )}
                  <span
                    aria-hidden
                    className="absolute top-3 right-3 hidden size-6 items-center justify-center rounded-full bg-signal text-cta-ink group-has-checked:flex"
                  >
                    <Check className="size-4" />
                  </span>
                </label>
              ))}
            </div>
            {skinError && <FieldError id={`${id}-skins-error`}>{skinError}</FieldError>}
          </fieldset>
        </details>
      )}
    </div>
  );
}

/**
 * A small number input of a car: a short label on screen, and for assistive tech the car and the full column
 * name (「URD Bayro GT3 台數上限」), so field errors and tests keep the same names.
 */
function CellNumber({
  id,
  name,
  carName,
  label,
  shortLabel,
  defaultValue,
  error,
}: {
  id: string;
  name: string;
  carName: string;
  label: string;
  shortLabel: string;
  defaultValue: string;
  error?: string;
}) {
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className="flex min-w-0 flex-col gap-1">
      {/* The short text is what fits the card; the input's own name carries the car and the full column name. */}
      <label htmlFor={id} className="text-caption text-ink-muted">
        {shortLabel}
      </label>
      <input
        id={id}
        name={name}
        type="number"
        min={0}
        aria-label={`${carName} ${label}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={errorId}
        defaultValue={defaultValue}
        className={cn(
          "w-full min-w-0 rounded-sm border border-line-strong bg-surface px-2 py-1.5 text-body text-ink",
          "focus-visible:border-signal focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
          "aria-invalid:border-destructive",
        )}
      />
      {error && (
        <p id={errorId} className="text-caption text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/** The backend offers one scope only (private, without race.manage.shared): sent as it is and said in words. */
function OnlyScope({ scope, error }: { scope: Choice | undefined; error?: string }) {
  if (!scope) return null;
  return (
    <div className="flex flex-col gap-1" data-only-scope>
      <input type="hidden" name="visibility" value={scope.code} />
      <p className="text-body text-ink-secondary">範圍：{scope.label}</p>
      {error && <p className="text-caption text-destructive">{error}</p>}
    </div>
  );
}
