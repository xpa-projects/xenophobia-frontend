"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { FormField, SelectField } from "@/components/member/form-controls";
import { useHydrated } from "@/hooks/use-hydrated";
import { cn } from "@/lib/utils";
import type { BopChange, RaceEventOptions, SaveChoices } from "@/types/race-event";
import type { ProfileOptions } from "@/types/race-profile";
import type { ProfileFormValues } from "@/utils/race-profile-form";
import { MockField, partyOptions, WelcomeSelect, type EventFormAction } from "./event-forms";
import { PROFILE_FORM_ID, ProfileForm, type InsideContext } from "./profile-form";
import { ServerBookings } from "./server-bookings";

/**
 * A racing event's rules edited in place (spec race-events「開場時調整規則」「開服前修改規则」「這次的調整」): the
 * profile form without a name or scope, the event's own groups inside it, and how this change is saved. Every
 * rule and permission is the backend's; these only lay the form out. Works without JavaScript.
 */

/** Where the rules came from, as the backend named it. */
export type RulesSource =
  | { kind: "profile"; id: string; name: string; version: number; visibility: string }
  | { kind: "template"; code: string; name: string };

/** The hidden fields that tell the backend where the rules came from. */
function sourceFields(source: RulesSource): Record<string, string> {
  return source.kind === "profile"
    ? { source: `profile:${source.id}`, sourceVersion: String(source.version) }
    : { source: `template:${source.code}` };
}

const LOAD_NOTE = "帶入後，下面的規則會換成它的內容，可以直接調整";
const OVERWRITE_QUESTION = "換掉會蓋過你調整的規則，確定要帶入嗎？";

/** The load form's choices: `profile:<id>` and `template:<code>`. */
export interface SourceChoice {
  value: string;
  label: string;
}

/**
 * 「從設定檔或範本帶入」 (spec race-events「開設賽事頁」): a GET form that reloads the page with `?from=`. With
 * JavaScript a new choice loads at once, asking first when the rules below were changed.
 */
export function RulesSourcePicker({
  action,
  label = "從設定檔或範本帶入",
  profiles,
  templates,
  selected,
  error,
}: {
  /** The page the GET goes to. */
  action: string;
  label?: string;
  profiles: SourceChoice[];
  templates: SourceChoice[];
  selected: string;
  error?: string;
}) {
  const shown = useRef(selected);
  const confirmed = () => {
    const form = document.getElementById(PROFILE_FORM_ID);
    return form?.dataset.dirty !== "true" || window.confirm(OVERWRITE_QUESTION);
  };
  const change = (event: ChangeEvent<HTMLSelectElement>) => {
    const select = event.currentTarget;
    if (!select.value) return;
    if (!confirmed()) {
      select.value = shown.current;
      return;
    }
    shown.current = select.value;
    select.form?.requestSubmit();
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    if (!confirmed()) event.preventDefault();
  };
  return (
    <form method="get" action={action} onSubmit={submit} className="flex flex-col gap-3" data-rules-source>
      <div className="flex flex-col gap-2">
        <label htmlFor="rules-source" className="text-body text-ink">
          {label}
        </label>
        <p id="rules-source-note" className="text-caption text-ink-secondary">
          {LOAD_NOTE}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <select
            id="rules-source"
            name="from"
            defaultValue={selected}
            onChange={change}
            aria-describedby={error ? "rules-source-note rules-source-error" : "rules-source-note"}
            aria-invalid={error ? true : undefined}
            className={cn(
              "min-w-0 flex-1 rounded-sm border border-line-strong bg-surface px-3 py-2.5 text-body text-ink sm:max-w-md",
              "focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
            )}
          >
            <option value="">請選擇</option>
            {profiles.length > 0 && (
              <optgroup label="設定檔">
                {profiles.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </optgroup>
            )}
            {templates.length > 0 && (
              <optgroup label="範本">
                {templates.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
          <button
            type="submit"
            className={cn(
              "inline-flex items-center justify-center rounded-sm border border-line-strong px-4 py-2.5 text-body text-ink",
              "hover:border-signal focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
            )}
          >
            帶入
          </button>
        </div>
        {error && (
          <p id="rules-source-error" role="alert" className="text-caption text-destructive">
            {error}
          </p>
        )}
      </div>
    </form>
  );
}

/** Which save choices this member may use for these rules (spec race-events「這次的調整」). */
export function saveOptions(choices: SaveChoices, source: RulesSource) {
  const update =
    source.kind === "profile" &&
    (choices.update === "all" || (choices.update === "private" && source.visibility === "private"));
  return { update, copy: choices.copyVisibilities.length > 0 };
}

const SCOPE_LABEL: Record<string, string> = { private: "私人", shared: "共用" };

/**
 * 這次的調整: only this event, update the loaded profile, or a new profile. The name and scope show only while
 * 另存 is picked (CSS `:has`, so without JavaScript too); one scope is written out instead of a select.
 */
export function SaveChoiceFields({
  choices,
  source,
  values,
  errors,
}: {
  choices: SaveChoices;
  source: RulesSource;
  values: ProfileFormValues;
  errors: Record<string, string>;
}) {
  const allowed = saveOptions(choices, source);
  const picked = values.save || "event";
  const options = [
    { value: "event", label: "只用在這場", hint: "設定檔不變；規則和設定檔不同時，賽事頁會標示「本場已調整」。" },
    ...(allowed.update
      ? [{ value: "update", label: `更新設定檔「${source.name}」`, hint: "把這次的規則寫回這份設定檔，再用在這場。" }]
      : []),
    ...(allowed.copy
      ? [{ value: "copy", label: "另存新設定檔", hint: "存成一份新的設定檔，這場改記新的設定檔。" }]
      : []),
  ];
  const quota = choices.privateQuota;
  return (
    <fieldset className="group/save flex flex-col gap-4 border-t border-line pt-6" data-save-choices>
      <legend className="pr-3 text-h3">這次的調整</legend>
      {errors.save && (
        <p id="event-save-error" role="alert" className="text-caption text-destructive">
          {errors.save}
        </p>
      )}
      <div className="flex flex-col gap-3">
        {options.map((option) => (
          <div key={option.value} className="flex items-start gap-3">
            <input
              id={`event-save-${option.value}`}
              type="radio"
              name="save"
              value={option.value}
              defaultChecked={picked === option.value}
              aria-describedby={`event-save-${option.value}-hint`}
              className="mt-1 size-4 shrink-0 accent-signal focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            />
            <div className="flex flex-col gap-1">
              <label htmlFor={`event-save-${option.value}`} className="text-body text-ink">
                {option.label}
              </label>
              <p id={`event-save-${option.value}-hint`} className="text-caption text-ink-muted">
                {option.hint}
              </p>
            </div>
          </div>
        ))}
      </div>
      {allowed.copy && (
        <div
          data-save-copy
          className="hidden flex-col gap-4 border-l border-line pl-4 group-has-[[value=copy]:checked]/save:flex"
        >
          <FormField
            id="event-save-name"
            name="saveName"
            label="新設定檔的名稱"
            maxLength={40}
            markRequired
            defaultValue={values.saveName ?? ""}
            error={errors.saveName}
          />
          {choices.copyVisibilities.length > 1 ? (
            <SelectField
              id="event-save-visibility"
              name="saveVisibility"
              label="範圍"
              placeholder="請選擇"
              options={choices.copyVisibilities.map((code) => ({ value: code, label: SCOPE_LABEL[code] ?? code }))}
              defaultValue={values.saveVisibility ?? ""}
              error={errors.saveVisibility}
            />
          ) : (
            <div className="flex flex-col gap-1" data-only-scope>
              <input type="hidden" name="saveVisibility" value={choices.copyVisibilities[0]} />
              <p className="text-body text-ink-secondary">範圍：{SCOPE_LABEL[choices.copyVisibilities[0]]}</p>
              {errors.saveVisibility && <p className="text-caption text-destructive">{errors.saveVisibility}</p>}
            </div>
          )}
          {choices.copyVisibilities.includes("private") && (
            <p className="text-caption text-ink-muted">
              私人設定檔 {quota.used} / {quota.limit}
            </p>
          )}
        </div>
      )}
    </fieldset>
  );
}

/** The event's own fields on the open page (spec race-events「開設賽事頁」：賽事). */
function EventFields({
  options,
  values,
  errors,
  timed,
}: {
  options: RaceEventOptions;
  values: ProfileFormValues;
  errors: Record<string, string>;
  timed: boolean;
}) {
  const hydrated = useHydrated();
  const [serverId, setServerId] = useState(values.serverId ?? "");
  const racesAllowed = options.kinds?.race ?? true;
  return (
    <fieldset className="flex flex-col gap-6 border-t border-line pt-6">
      <legend className="pr-3 text-h3">賽事</legend>
      <FormField
        id="event-title"
        name="title"
        label="標題"
        required
        maxLength={60}
        defaultValue={values.title}
        error={errors.title}
      />
      <SelectField
        id="event-server"
        name="serverId"
        label="伺服器"
        required
        placeholder="請選擇伺服器"
        options={options.servers.map((server) => ({
          value: server.id,
          label: `${server.name}（最多 ${server.maxClients} 格）`,
        }))}
        defaultValue={values.serverId}
        onChange={(event) => setServerId(event.target.value)}
        error={errors.serverId}
      />
      <ServerBookings servers={options.servers} selectedId={serverId} hydrated={hydrated} />
      <p className="text-caption text-ink-muted">
        計時賽（只有練習節）要填開始與結束時間；正賽的開始時間選填，填了才會檢查伺服器時段。
      </p>
      <FormField
        id="event-starts"
        name="startsAt"
        label="開始時間"
        type="datetime-local"
        required={timed}
        defaultValue={values.startsAt}
        error={errors.startsAt}
      />
      <FormField
        id="event-ends"
        name="endsAt"
        label="結束時間（計時賽）"
        type="datetime-local"
        required={timed}
        defaultValue={values.endsAt}
        error={errors.endsAt}
      />
      <div>
        <SelectField
          id="event-party"
          name="partyId"
          label="所屬派對"
          placeholder="不屬於派對"
          options={partyOptions(options.parties)}
          defaultValue={values.partyId}
          error={errors.partyId}
        />
        <p className="mt-2 text-caption text-ink-muted">屬於派對的賽事只有報名派對的會員能報名，包含開場者自己。</p>
      </div>
      {racesAllowed && (
        <MockField id="event-mock" defaultChecked={values.mock === "on"} disabled={timed} error={errors.mock} />
      )}
      <WelcomeSelect
        id="event-welcome"
        templates={options.welcomeTemplates}
        defaultValue={values.welcomeTemplateId ?? options.defaultWelcomeTemplateId ?? ""}
        error={errors.welcomeTemplateId}
      />
    </fieldset>
  );
}

/**
 * The open page's one form (spec race-events「開設賽事頁」): 賽事, then the rules loaded from `source`, then
 * 這次的調整, with one contents column and the open button beside it.
 */
export function CreateRaceEventForm({
  action,
  options,
  rulesOptions,
  saveChoices,
  source,
  initial,
  timed,
}: {
  action: EventFormAction;
  options: RaceEventOptions;
  rulesOptions: ProfileOptions;
  saveChoices: SaveChoices;
  source: RulesSource;
  initial: ProfileFormValues;
  timed: boolean;
}) {
  return (
    <ProfileForm
      action={action}
      options={rulesOptions}
      initial={initial}
      submitLabel="開設賽事"
      rulesOnly
      tocLabel="開設賽事目錄"
      hiddenFields={sourceFields(source)}
      insideBefore={({ values, errors }: InsideContext) => [
        {
          id: "event-basic",
          label: "賽事",
          content: (
            <EventFields key={values.serverId ?? ""} options={options} values={values} errors={errors} timed={timed} />
          ),
        },
      ]}
      insideAfter={({ values, errors }: InsideContext) => [
        {
          id: "event-save",
          label: "這次的調整",
          content: <SaveChoiceFields choices={saveChoices} source={source} values={values} errors={errors} />,
        },
      ]}
    />
  );
}

/** 「目前 137 kg・0% → 送出後 150 kg・0%」 for a car whose BOP would change. */
export function bopChangeText(change: BopChange): string {
  const text = (bop: BopChange["now"]) => (bop ? `${bop.ballastKg} kg・${bop.restrictor}%` : "沒有 BOP");
  return `目前 ${text(change.now)} → 送出後 ${text(change.after)}`;
}

/**
 * The 修改規則 page's form (spec race-events「開服前修改規則」「修改規則時標出 BOP 的變化」): the rules, a note on
 * each car whose BOP would change, and 這次的調整.
 */
export function EventRulesForm({
  action,
  rulesOptions,
  saveChoices,
  source,
  initial,
  bopChanges,
}: {
  action: EventFormAction;
  rulesOptions: ProfileOptions;
  saveChoices: SaveChoices;
  source: RulesSource;
  initial: ProfileFormValues;
  bopChanges: BopChange[];
}) {
  const carNotes = Object.fromEntries(
    bopChanges.map((change) => [
      change.carId,
      <p key={change.carId} data-bop-change className="text-caption text-warning">
        BOP 表改過：{bopChangeText(change)}
      </p>,
    ]),
  );
  return (
    <ProfileForm
      action={action}
      options={rulesOptions}
      initial={initial}
      submitLabel="儲存規則"
      rulesOnly
      tocLabel="修改規則目錄"
      hiddenFields={sourceFields(source)}
      carNotes={carNotes}
      insideAfter={({ values, errors }: InsideContext) => [
        {
          id: "event-save",
          label: "這次的調整",
          content: <SaveChoiceFields choices={saveChoices} source={source} values={values} errors={errors} />,
        },
      ]}
    />
  );
}
