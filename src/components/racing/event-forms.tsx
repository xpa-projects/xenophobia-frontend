"use client";

import { Car } from "lucide-react";
import { useActionState, useEffect, useState, type ReactNode } from "react";
import { ctaPrimaryClasses } from "@/components/brand/cta-link";
import { ConfirmDialog } from "@/components/brand/confirm-dialog";
import { PopoverDialog } from "@/components/brand/popover-dialog";
import { CheckboxField, FormField, FormMessage, SelectField, SubmitButton } from "@/components/member/form-controls";
import { useHydrated } from "@/hooks/use-hydrated";
import { cn } from "@/lib/utils";
import type { RaceEventActionState, RaceEventOptions } from "@/types/race-event";
import { entryLabel, type EntryCard } from "@/utils/race-event";
import { ProfilePreview } from "./profile-preview";
import { ServerBookings } from "./server-bookings";
import { WelcomePreview } from "./welcome-preview";

/**
 * Racing event forms: <form action> with useActionState, so they work without JavaScript. Actions arrive bound
 * by the page (a server component); the backend decides, these only show its message and field errors.
 */
export type EventFormAction = (state: RaceEventActionState, form: FormData) => Promise<RaceEventActionState>;

const secondaryButton = cn(
  "inline-flex items-center justify-center gap-2 rounded-sm border border-line-strong px-5 py-3 text-body text-ink",
  "hover:border-signal focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-60",
);

/** A button on a list row: the secondary look, smaller. */
const listButton = cn(secondaryButton, "px-3 py-1.5 text-caption");

/** Every left-hand item sits in column 1 on wide screens; the preview spans their rows in column 2. */
const leftColumn = "lg:col-start-1";

/**
 * Opening an event (spec race-events「開場與快照」「開設賽事頁的設定檔預覽」「開設表單列出伺服器已排的時段」):
 * the chosen profile's preview beside the form (right after the profile select on narrow screens) and the chosen
 * server's bookings under its select. The previews and bookings are the backend's; the form only follows the
 * selects. A refusal (a clash comes back keyed `startsAt`) shows beside its field.
 */
export function CreateRaceEventForm({ action, options }: { action: EventFormAction; options: RaceEventOptions }) {
  const [state, formAction, pending] = useActionState<RaceEventActionState, FormData>(action, {});
  const values = state.values ?? {};
  const hydrated = useHydrated();
  // What the selects show: the visitor's pick since the last answer, else the values sent back with it (the form
  // is reset to those after every submit).
  const [picked, setPicked] = useState<{ for: RaceEventActionState; profileId?: string; serverId?: string }>({
    for: state,
  });
  const current = picked.for === state ? picked : { for: state };
  const profileId = current.profileId ?? values.profileId ?? "";
  const serverId = current.serverId ?? values.serverId ?? "";
  const pick = (change: { profileId?: string; serverId?: string }) =>
    setPicked({ ...current, profileId, serverId, ...change });
  const profile = options.profiles.find((item) => item.id === profileId) ?? null;
  // The backend needs both times for a time attack; the tags follow the chosen profile.
  const timed = profile?.timeAttack ?? false;
  // Only members who may open races see the mock switch (the backend's kinds; older backends send none).
  const racesAllowed = options.kinds?.race ?? true;

  return (
    <form
      action={formAction}
      className="grid gap-6 lg:grid-cols-[minmax(0,36rem)_minmax(0,1fr)] lg:grid-rows-[repeat(11,auto)_1fr] lg:gap-x-12"
    >
      <div className={leftColumn}>
        <FormField
          id="event-title"
          name="title"
          label="標題"
          required
          maxLength={60}
          defaultValue={values.title}
          error={state.fields?.title}
        />
      </div>
      <div className={leftColumn}>
        <SelectField
          id="event-profile"
          name="profileId"
          label="設定檔"
          required
          placeholder="請選擇設定檔"
          options={options.profiles.map((item) => ({
            value: item.id,
            label: `${item.name}（${item.visibility === "private" ? "私人" : "共用"}・${item.trackName ?? "賽道已不在清單"}${
              item.timeAttack ? "・計時賽" : ""
            }）`,
          }))}
          defaultValue={values.profileId}
          onChange={(event) => pick({ profileId: event.target.value })}
          error={state.fields?.profileId}
        />
      </div>
      <div className="lg:col-start-2 lg:row-span-12 lg:row-start-1">
        <div className="lg:sticky lg:top-24">
          <ProfilePreview profile={profile} hydrated={hydrated} />
        </div>
      </div>
      {racesAllowed && (
        <div className={leftColumn}>
          <MockField
            id="event-mock"
            defaultChecked={values.mock === "on"}
            disabled={timed}
            error={state.fields?.mock}
          />
        </div>
      )}
      <div className={leftColumn}>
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
          onChange={(event) => pick({ serverId: event.target.value })}
          error={state.fields?.serverId}
        />
      </div>
      <div className={leftColumn}>
        <ServerBookings servers={options.servers} selectedId={serverId} hydrated={hydrated} />
      </div>
      <div className={leftColumn}>
        <SelectField
          id="event-party"
          name="partyId"
          label="所屬派對"
          placeholder="不屬於派對"
          options={partyOptions(options.parties)}
          defaultValue={values.partyId}
          error={state.fields?.partyId}
        />
        <p className="mt-2 text-caption text-ink-muted">屬於派對的賽事只有報名派對的會員能報名，包含開場者自己。</p>
      </div>
      <div className={leftColumn}>
        <WelcomeSelect
          id="event-welcome"
          templates={options.welcomeTemplates}
          defaultValue={values.welcomeTemplateId ?? options.defaultWelcomeTemplateId ?? ""}
          error={state.fields?.welcomeTemplateId}
        />
      </div>
      <p className={cn(leftColumn, "text-caption text-ink-muted")}>
        計時賽（只有練習節的設定檔）要填開始與結束時間；正賽的開始時間選填，填了才會檢查伺服器時段。
      </p>
      <div className={leftColumn}>
        <FormField
          id="event-starts"
          name="startsAt"
          label="開始時間"
          type="datetime-local"
          required={timed}
          defaultValue={values.startsAt}
          error={state.fields?.startsAt}
        />
      </div>
      <div className={leftColumn}>
        <FormField
          id="event-ends"
          name="endsAt"
          label="結束時間（計時賽）"
          type="datetime-local"
          required={timed}
          defaultValue={values.endsAt}
          error={state.fields?.endsAt}
        />
      </div>
      <div className={leftColumn}>
        <SubmitButton pending={pending}>開設賽事</SubmitButton>
      </div>
      <div className={leftColumn}>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

/**
 * The mock race switch (spec race-events「模擬賽」): a native checkbox, so it works without JavaScript. Disabled
 * while a time attack is chosen (a disabled box is not sent; the backend refuses a timed mock race anyway).
 */
function MockField({
  id,
  defaultChecked,
  disabled = false,
  error,
}: {
  id: string;
  defaultChecked: boolean;
  disabled?: boolean;
  error?: string;
}) {
  const hintId = `${id}-hint`;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-start gap-3">
        <input
          id={id}
          name="mock"
          type="checkbox"
          defaultChecked={defaultChecked}
          disabled={disabled}
          aria-describedby={error ? `${hintId} ${id}-error` : hintId}
          aria-invalid={error ? true : undefined}
          className="mt-1 size-4 shrink-0 accent-signal focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-60"
        />
        <label htmlFor={id} className="text-body text-ink">
          模擬賽
        </label>
      </div>
      <p id={hintId} className="text-caption text-ink-muted">
        模擬賽照正賽的流程進行，但不給出賽點數、不算傳奇榜、不能加入盃賽；圈速照常進計時排行。計時賽不能是模擬賽。
      </p>
      {error && (
        <p id={`${id}-error`} className="text-caption text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * Marking a race as a mock race or back before the server starts (spec race-events「模擬賽」); a refusal (e.g. the
 * race is a championship round) shows beside the button.
 */
export function RaceEventMockForm({ action, mock }: { action: EventFormAction; mock: boolean }) {
  const [state, formAction, pending] = useActionState<RaceEventActionState, FormData>(action, {});
  const checked = state.values ? state.values.mock === "on" : mock;
  return (
    <form action={formAction} className="flex max-w-xl flex-col items-start gap-4">
      <MockField key={String(checked)} id="event-mock-change" defaultChecked={checked} error={state.fields?.mock} />
      <button type="submit" disabled={pending} className={secondaryButton}>
        {pending ? "處理中…" : "儲存模擬賽設定"}
      </button>
      <FormMessage state={state} />
    </form>
  );
}

/**
 * Renaming the event (spec race-events「修改賽事名稱」), for its host until it ends. A server already up keeps the
 * name it started with, which the note says.
 */
export function RaceEventTitleForm({
  action,
  title,
  serverUp,
}: {
  action: EventFormAction;
  title: string;
  /** The server is starting or running: its own name changes only at the next start. */
  serverUp: boolean;
}) {
  const [state, formAction, pending] = useActionState<RaceEventActionState, FormData>(action, {});
  return (
    <form action={formAction} className="flex max-w-xl flex-col items-start gap-4" data-event-title-form>
      <FormField
        id="event-title-change"
        name="title"
        label="賽事名稱"
        required
        maxLength={60}
        defaultValue={state.values?.title ?? title}
        error={state.fields?.title}
        hint={serverUp ? "伺服器上顯示的名稱要到下次開服才會換。" : undefined}
      />
      <button type="submit" disabled={pending} className={secondaryButton}>
        {pending ? "處理中…" : "儲存名稱"}
      </button>
      <FormMessage state={state} />
    </form>
  );
}

/** The dialog's id; one sign-up form per page. */
export const ENTRY_PICKER_ID = "entry-picker";

/**
 * Sign-up (spec race-events「賽事頁顯示車漆」): the current choice and a button outside, the cars in a native
 * popover dialog inside the same form, so it opens, picks and sends without JavaScript. Each card's big picture
 * is the checked skin's preview, laid over the car's picture by CSS alone (`.skin-option:has(input:checked)` in
 * globals.css); 自選 and skins without one leave the car's picture showing. The submit button sits in the dialog:
 * a required radio in a closed popover would block a submit from outside without saying why.
 */
export function JoinRaceEventForm({
  action,
  cards,
  current,
}: {
  action: EventFormAction;
  /** From entryCards(). */
  cards: EntryCard[];
  /** The viewer's choice when signed up, from entryChoiceOf(). */
  current: string | null;
}) {
  const [state, formAction, pending] = useActionState<RaceEventActionState, FormData>(action, {});
  useEffect(() => {
    if (state.ok) document.getElementById(ENTRY_PICKER_ID)?.hidePopover?.();
  }, [state]);
  const checked = state.values?.entry ?? current;
  const chosen = current ? entryLabel(cards, current) : null;
  const error = state.fields?.carId ?? state.fields?.skin;
  return (
    <form action={formAction} className="flex flex-col items-start gap-4">
      <p className="text-body text-ink-secondary">
        目前的選擇：<span className="text-ink">{chosen ?? "尚未報名"}</span>
      </p>
      <button type="button" popoverTarget={ENTRY_PICKER_ID} popoverTargetAction="show" className={ctaPrimaryClasses()}>
        <Car aria-hidden="true" className="size-5" />
        {current ? "更改車種與車漆" : "選擇車種與車漆報名"}
      </button>
      {state.ok ? (
        <FormMessage state={state} />
      ) : (
        // Repeated outside for a page rendered after a no-JavaScript submit, where the dialog starts closed.
        state.message && <p className="text-body text-destructive">{error ?? state.message}</p>
      )}
      <PopoverDialog id={ENTRY_PICKER_ID} title="選擇車種與車漆" size="wide">
        <ul className="grid gap-4 md:grid-cols-2" aria-label="車種">
          {cards.map((card) => (
            <EntryCardItem
              key={card.carId}
              card={card}
              checked={checked}
              describedBy={error ? "entry-error" : undefined}
            />
          ))}
        </ul>
        {error && (
          <p id="entry-error" className="text-caption text-destructive">
            {error}
          </p>
        )}
        {/* Pinned to the bottom of the scrolling body, so 報名 stays in reach however many cars there are. */}
        <div className="sticky -bottom-5 -mx-6 -mb-5 flex flex-wrap items-center gap-4 border-t border-line-subtle bg-surface-elevated px-6 py-4">
          <SubmitButton pending={pending}>{current ? "更改" : "報名"}</SubmitButton>
          {!state.ok && <FormMessage state={state} />}
        </div>
      </PopoverDialog>
    </form>
  );
}

function EntryCardItem({
  card,
  checked,
  describedBy,
}: {
  card: EntryCard;
  checked: string | null;
  describedBy: string | undefined;
}) {
  const headingId = `entry-${card.carId}-name`;
  return (
    <li className="car-pick" data-full={card.full ? "" : undefined}>
      <div className="car-pick-picture">
        {card.pictureUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={card.pictureUrl} alt={card.name} loading="lazy" className="size-full object-cover" />
        ) : (
          <span className="px-4 text-center text-lead text-ink-secondary">{card.name}</span>
        )}
      </div>
      <div className="flex flex-col gap-3 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 id={headingId} className="text-lead text-ink">
            {card.name}
          </h3>
          <span className="font-mono text-caption text-ink-secondary">
            {card.count}
            {card.full && <span className="ml-2 font-sans text-destructive">已額滿</span>}
          </span>
        </div>
        <fieldset aria-labelledby={headingId} disabled={card.full} className="flex flex-wrap gap-2">
          {card.options.map((option) => (
            // The big preview sits beside the label, not in it, so its alt text never joins the radio's name.
            <span key={option.value} className="skin-option">
              <label className="skin-option-label">
                <input
                  type="radio"
                  name="entry"
                  value={option.value}
                  required
                  defaultChecked={checked === option.value}
                  aria-describedby={describedBy}
                  className="sr-only"
                />
                {option.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={option.imageUrl} alt="" loading="lazy" className="skin-option-thumb" />
                )}
                <span>{option.label}</span>
              </label>
              {option.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={option.imageUrl}
                  alt={`${card.name}・${option.label}`}
                  loading="lazy"
                  className="skin-option-picture"
                />
              )}
            </span>
          ))}
        </fieldset>
      </div>
    </li>
  );
}

/** The look of a step's button: the page's main step (`primary`) or any other. */
export type StepTone = "primary" | "secondary";

/**
 * One step for the host or an admin; `confirm` asks for a ticked box first (no dialog without JavaScript).
 * `srLabel` follows the visible label for assistive tech only, e.g. 「：阿明」 on a list row's button.
 */
export function RaceEventStepForm({
  id,
  action,
  label,
  srLabel,
  confirm,
  tone = "secondary",
  small = false,
}: {
  id: string;
  action: EventFormAction;
  label: string;
  srLabel?: string;
  confirm?: string;
  tone?: StepTone;
  /** The size of the other buttons on a list row. */
  small?: boolean;
}) {
  const [state, formAction, pending] = useActionState<RaceEventActionState, FormData>(action, {});
  return (
    <form action={formAction} className="flex flex-col items-start gap-3">
      {confirm && (
        <CheckboxField id={`${id}-confirm`} name="confirm" required>
          {confirm}
        </CheckboxField>
      )}
      <button
        type="submit"
        disabled={pending}
        className={tone === "primary" ? ctaPrimaryClasses() : small ? listButton : secondaryButton}
      >
        {pending ? "處理中…" : label}
        {!pending && srLabel && <span className="sr-only">{srLabel}</span>}
      </button>
      <FormMessage state={state} />
    </form>
  );
}

/**
 * A step behind a confirmation: the button only opens a dialog saying what happens (`children`), whose own button
 * sends it. A native popover, so it works without JavaScript. `destructive` (the default) for steps that end an
 * event; `primary` for the page's main step that is not destructive (開服).
 */
export function ConfirmedStepForm({
  id,
  action,
  label,
  confirmLabel,
  note,
  tone = "destructive",
  children,
}: {
  id: string;
  action: EventFormAction;
  label: string;
  confirmLabel: string;
  /** Beside the button, when pressing it is usually not needed. */
  note?: string;
  tone?: "destructive" | "primary";
  children: ReactNode;
}) {
  const [state, formAction, pending] = useActionState<RaceEventActionState, FormData>(action, {});
  const dialogId = `${id}-dialog`;
  useEffect(() => {
    if (state.message) document.getElementById(dialogId)?.hidePopover?.();
  }, [state, dialogId]);
  return (
    <div className="flex flex-col items-start gap-3">
      <button
        type="button"
        popoverTarget={dialogId}
        popoverTargetAction="show"
        disabled={pending}
        data-tone={tone}
        className={
          tone === "primary"
            ? ctaPrimaryClasses()
            : cn(secondaryButton, "border-destructive/60 text-destructive hover:border-destructive")
        }
      >
        {pending ? "處理中…" : label}
      </button>
      {note && <p className="text-caption text-ink-muted">{note}</p>}
      <FormMessage state={state} />
      <ConfirmDialog
        id={dialogId}
        title={`${label}？`}
        confirm={
          <form action={formAction}>
            <SubmitButton pending={pending} className="px-4 py-2">
              {confirmLabel}
            </SubmitButton>
          </form>
        }
      >
        {children}
      </ConfirmDialog>
    </div>
  );
}

export function ExtendRaceEventForm({ action, endsAt }: { action: EventFormAction; endsAt: string }) {
  const [state, formAction, pending] = useActionState<RaceEventActionState, FormData>(action, {});
  return (
    <form action={formAction} className="flex flex-col items-start gap-3">
      <FormField
        id="event-extend"
        name="endsAt"
        label="新的結束時間"
        type="datetime-local"
        required
        defaultValue={state.values?.endsAt ?? endsAt}
        error={state.fields?.endsAt}
      />
      <button type="submit" disabled={pending} className={secondaryButton}>
        {pending ? "處理中…" : "延長"}
      </button>
      <FormMessage state={state} />
    </form>
  );
}

/**
 * Reapplies a profile before the server starts (spec race-events「開服前重新套用設定檔」): the current one is
 * preselected (it may have been edited since), a ticked box confirms. The backend refuses rules that would
 * leave a driver without a car and says who.
 */
export function ReapplyProfileForm({
  action,
  profiles,
  currentProfileId,
}: {
  action: EventFormAction;
  profiles: { id: string; label: string }[];
  currentProfileId: string | null;
}) {
  const [state, formAction, pending] = useActionState<RaceEventActionState, FormData>(action, {});
  const current = profiles.some((profile) => profile.id === currentProfileId) ? currentProfileId : null;
  return (
    <form action={formAction} className="flex max-w-xl flex-col items-start gap-4">
      <SelectField
        id="event-reapply-profile"
        name="profileId"
        label="重新套用設定檔"
        required
        placeholder="請選擇設定檔"
        options={profiles.map((profile) => ({ value: profile.id, label: profile.label }))}
        defaultValue={state.values?.profileId ?? current ?? undefined}
        error={state.fields?.profileId}
      />
      <p className="text-caption text-ink-muted">
        用設定檔現在的規則與 BOP 取代這場賽事的規則，報名名單不變；會讓已報名的人沒有車位時無法套用。
      </p>
      <CheckboxField id="event-reapply-confirm" name="confirm" required>
        確定要用這份設定檔取代目前的規則
      </CheckboxField>
      <button type="submit" disabled={pending} className={secondaryButton}>
        {pending ? "處理中…" : "重新套用"}
      </button>
      <FormMessage state={state} />
    </form>
  );
}

/** A games party as a select option: its title and start date (the backend's list, newest first). */
export function partyOptions(parties: RaceEventOptions["parties"]): { value: string; label: string }[] {
  return parties.map((party) => ({ value: party.id, label: `${party.title}（${party.startDate || "日期待定"}）` }));
}

/**
 * Moving an event to another party, or to none, before the server starts (spec race-events「改所屬派對」). Drivers
 * not on the new party are signed up there; the message says how many.
 */
export function RaceEventPartyForm({
  action,
  parties,
  currentPartyId,
}: {
  action: EventFormAction;
  parties: RaceEventOptions["parties"];
  currentPartyId: string | null;
}) {
  const [state, formAction, pending] = useActionState<RaceEventActionState, FormData>(action, {});
  return (
    <form action={formAction} className="flex max-w-xl flex-col items-start gap-4">
      <SelectField
        id="event-party-change"
        name="partyId"
        label="所屬派對"
        placeholder="不屬於派對"
        options={partyOptions(parties)}
        defaultValue={state.values?.partyId ?? currentPartyId ?? ""}
        error={state.fields?.partyId}
      />
      <p className="text-caption text-ink-muted">換到另一個派對時，名單上還沒報名那個派對的車手會由系統幫他們報名。</p>
      <button type="submit" disabled={pending} className={secondaryButton}>
        {pending ? "處理中…" : "更改所屬派對"}
      </button>
      <FormMessage state={state} />
    </form>
  );
}

interface WelcomeSelectProps {
  id: string;
  templates: RaceEventOptions["welcomeTemplates"];
  defaultValue: string;
  error?: string;
}

/** The welcome message drivers read in the game chat on joining; blank = none (spec race-server-chat). */
function WelcomeSelect(props: WelcomeSelectProps) {
  // React resets the form after an answer to the first default; a new one brings back what was sent, preview too.
  return <WelcomeSelectWithPreview key={props.defaultValue} {...props} />;
}

function WelcomeSelectWithPreview({ id, templates, defaultValue, error }: WelcomeSelectProps) {
  const [selectedId, setSelectedId] = useState(defaultValue);
  const hydrated = useHydrated();
  return (
    <>
      <SelectField
        id={id}
        name="welcomeTemplateId"
        label="歡迎訊息"
        placeholder="不顯示"
        options={templates.map((template) => ({ value: template.id, label: template.name }))}
        defaultValue={defaultValue}
        onChange={(event) => setSelectedId(event.target.value)}
        error={error}
      />
      <p className="mt-2 text-caption text-ink-muted">車手進場時在遊戲聊天看到的文字，開服前都可以改選。</p>
      <WelcomePreview template={templates.find((item) => item.id === selectedId) ?? null} hydrated={hydrated} />
    </>
  );
}

/** Picking another welcome message before the server starts (spec race-server-chat「每場挑選歡迎訊息」). */
export function RaceEventWelcomeForm({
  action,
  templates,
  currentId,
}: {
  action: EventFormAction;
  templates: RaceEventOptions["welcomeTemplates"];
  currentId: string | null;
}) {
  const [state, formAction, pending] = useActionState<RaceEventActionState, FormData>(action, {});
  return (
    <form action={formAction} className="flex max-w-xl flex-col items-start gap-4">
      <div className="w-full">
        <WelcomeSelect
          id="event-welcome-change"
          templates={templates}
          defaultValue={state.values?.welcomeTemplateId ?? currentId ?? ""}
          error={state.fields?.welcomeTemplateId}
        />
      </div>
      <button type="submit" disabled={pending} className={secondaryButton}>
        {pending ? "處理中…" : "更改歡迎訊息"}
      </button>
      <FormMessage state={state} />
    </form>
  );
}

type ChoiceGroup = { label: string; options: { value: string; label: string }[] };

/** A native select of car・skin choices grouped by car; the backend's `carId`/`skin` errors show under it. */
function EntryChoiceSelect({
  id,
  label,
  groups,
  defaultValue,
  error,
}: {
  id: string;
  label: string;
  groups: ChoiceGroup[];
  defaultValue?: string;
  error?: string;
}) {
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-body text-ink">
        {label}
      </label>
      <select
        id={id}
        name="entry"
        required
        defaultValue={defaultValue ?? ""}
        aria-invalid={error ? true : undefined}
        aria-describedby={errorId}
        className={cn(
          "w-full rounded-sm border border-line-strong bg-surface px-3 py-2.5 text-body text-ink",
          "focus-visible:border-signal focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
          "aria-invalid:border-destructive",
        )}
      >
        <option value="">請選擇車與車漆</option>
        {groups.map((group) => (
          <optgroup key={group.label} label={group.label}>
            {group.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      {error && (
        <p id={errorId} className="text-caption text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * The answer beside a list button: success as a status, a refusal as plain text (field errors included), so it
 * is still read on the page a no-JavaScript submit comes back to, where the dialog starts closed.
 */
function AnswerBeside({ state }: { state: RaceEventActionState }) {
  if (!state.message) return null;
  if (state.ok) return <FormMessage state={state} />;
  const error = state.fields?.memberNumber ?? state.fields?.carId ?? state.fields?.skin;
  return <p className="text-caption text-destructive">{error ?? state.message}</p>;
}

/**
 * The host assigning one driver's car from the sign-up list (spec race-events「指定與代報名的操作畫面」): a button
 * outside the player frame, 「指定車」 or 「改車」 once assigned, named with the nickname for assistive tech; it
 * opens a native popover with one select of car・skin preset to the driver's current choice. The dialog closes
 * on success; a refusal stays beside the field in it and beside the button. Works without JavaScript.
 */
export function AssignCarButton({
  action,
  entryId,
  nickname,
  groups,
  current,
  assigned,
}: {
  action: EventFormAction;
  entryId: string;
  nickname: string;
  groups: ChoiceGroup[];
  current: string;
  assigned: boolean;
}) {
  const [state, formAction, pending] = useActionState<RaceEventActionState, FormData>(action, {});
  const dialogId = `event-assign-${entryId}-dialog`;
  useEffect(() => {
    if (state.ok) document.getElementById(dialogId)?.hidePopover?.();
  }, [state, dialogId]);
  const label = assigned ? "改車" : "指定車";
  return (
    <div className="flex flex-col items-end gap-2">
      <button
        type="button"
        popoverTarget={dialogId}
        popoverTargetAction="show"
        disabled={pending}
        className={listButton}
      >
        {pending ? "處理中…" : label}
        {!pending && <span className="sr-only">：{nickname}</span>}
      </button>
      <AnswerBeside state={state} />
      <PopoverDialog id={dialogId} title={`指定 ${nickname} 的車`}>
        <form action={formAction} className="flex flex-col items-start gap-4">
          <p className="text-caption text-ink-muted">
            指定後車手不能自己換車，仍可取消報名；台數與伺服器格位上限照樣檢查。
          </p>
          <div className="w-full">
            <EntryChoiceSelect
              // React resets the form to the first default after an answer; a new key brings back what was sent.
              key={state.values?.entry ?? current}
              id={`event-assign-${entryId}`}
              label="車與車漆"
              groups={groups}
              defaultValue={state.values?.entry ?? current}
              error={state.fields?.carId ?? state.fields?.skin}
            />
          </div>
          <SubmitButton pending={pending}>指定</SubmitButton>
          {!state.ok && <FormMessage state={state} />}
        </form>
      </PopoverDialog>
    </div>
  );
}

/** The dialog for 代報名; one per page. */
export const ADD_ENTRY_DIALOG_ID = "event-add-entry-dialog";

/**
 * The host putting a member on the list by number (spec race-events「主辦代報名」): a button beside the list's
 * heading opening a native popover with the number and the car・skin. Works without JavaScript.
 */
export function AddEntryButton({ action, groups }: { action: EventFormAction; groups: ChoiceGroup[] }) {
  const [state, formAction, pending] = useActionState<RaceEventActionState, FormData>(action, {});
  useEffect(() => {
    if (state.ok) document.getElementById(ADD_ENTRY_DIALOG_ID)?.hidePopover?.();
  }, [state]);
  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        popoverTarget={ADD_ENTRY_DIALOG_ID}
        popoverTargetAction="show"
        disabled={pending}
        className={listButton}
      >
        {pending ? "處理中…" : "代報名"}
      </button>
      <AnswerBeside state={state} />
      <PopoverDialog id={ADD_ENTRY_DIALOG_ID} title="代報名">
        <form action={formAction} className="flex flex-col items-start gap-4">
          <div className="w-full">
            <FormField
              id="event-add-member"
              name="memberNumber"
              label="會員編號"
              required
              hint="例如 XPA-0012；會員要已綁定 Steam。屬於派對的賽事會一併幫他報名派對。"
              defaultValue={state.values?.memberNumber}
              error={state.fields?.memberNumber}
            />
          </div>
          <div className="w-full">
            <EntryChoiceSelect
              key={state.values?.entry ?? ""}
              id="event-add-entry"
              label="車與車漆"
              groups={groups}
              defaultValue={state.values?.entry}
              error={state.fields?.carId ?? state.fields?.skin}
            />
          </div>
          <SubmitButton pending={pending}>代報名</SubmitButton>
          {!state.ok && <FormMessage state={state} />}
        </form>
      </PopoverDialog>
    </div>
  );
}
