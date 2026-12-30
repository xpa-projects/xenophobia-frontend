"use client";

import { Check } from "lucide-react";
import { useActionState, useState } from "react";
import { AvatarImage } from "@/components/avatar/avatar-image";
import { TextLink } from "@/components/brand/text-link";
import { useHydrated } from "@/hooks/use-hydrated";
import {
  BASE_BOUND_SLOTS,
  FACE_SLOTS,
  type AvatarLayer,
  type AvatarPartOption,
  type AvatarView,
  type MemberAvatarEditor,
} from "@/types/avatar";
import type { MemberActionState } from "@/types/member";
import { composeLayers, partLayers } from "@/utils/avatar-layers";
import { collectionTabHref } from "@/utils/member-tabs";
import { FormMessage, SubmitButton } from "./form-controls";

/** Slots drawn small on the face: their tiles show the face square, so the part is big enough to see. */
const FACE_TILE_SLOTS = FACE_SLOTS;

/** Slots whose tiles stand on their own; every other tile is drawn over the chosen base (spec member-avatar 部件圖示的襯底). */
const UNBACKED_SLOTS = new Set(["background", "base"]);

/** The radio name of a slot's choice; the value is a part id, "" for none. */
export const avatarFieldName = (slot: string) => `part.${slot}`;

type Choice = Record<string, string>;

/** The helmet switches' field names (spec member-avatar 換裝頁的頭盔開關). */
export const HELMET_FIELDS = { present: "helmet.present", mode: "helmet.mode", visorUp: "helmet.visorUp" } as const;

/** The helmet's three choices: none, worn on the head, held at the chest. */
export const HELMET_MODES = [
  { value: "off", label: "不戴" },
  { value: "head", label: "戴在頭上" },
  { value: "chest", label: "抱在胸前" },
] as const;

export type HelmetMode = (typeof HELMET_MODES)[number]["value"];

type HelmetChoice = { mode: HelmetMode; visorUp: boolean };

function helmetMode(value: string | undefined): HelmetMode {
  return value === "head" || value === "chest" ? value : "off";
}

/** What the switches show: the answer's typed values after a refusal, else the stored ones. */
function initialHelmet(editor: MemberAvatarEditor, values?: Record<string, string>): HelmetChoice {
  if (values?.[HELMET_FIELDS.present]) {
    return { mode: helmetMode(values[HELMET_FIELDS.mode]), visorUp: values[HELMET_FIELDS.visorUp] === "on" };
  }
  const stored = editor.helmet;
  const mode: HelmetMode = !stored?.on ? "off" : stored.held ? "chest" : "head";
  return { mode, visorUp: stored?.visorUp ?? false };
}

/** What each slot shows: the answer's typed values after a refusal, else the backend's selection. */
function initialChoice(editor: MemberAvatarEditor, values?: Record<string, string>): Choice {
  const choice: Choice = {};
  for (const slot of editor.slots) {
    choice[slot.key] = values?.[avatarFieldName(slot.key)] ?? slot.selected ?? "";
  }
  return choice;
}

/** True when the backend says the part is drawn for that base (bound slots only; null = every base). */
function drawnFor(part: AvatarPartOption, slot: string, baseId: string): boolean {
  return !BASE_BOUND_SLOTS.includes(slot) || !part.baseId || part.baseId === baseId;
}

/** The bound slots each base wore in this visit before the member switched away from it. */
export type Drafts = Record<string, Choice>;

/** The bound slots of a choice. */
function boundOf(choice: Choice): Choice {
  return Object.fromEntries(BASE_BOUND_SLOTS.filter((slot) => slot in choice).map((slot) => [slot, choice[slot]]));
}

/**
 * What a base wears in the bound slots (spec member-avatar 每個角色的衣櫃): what it wore earlier in
 * this visit, else what the backend remembers for it, else its default in each slot (the base's own,
 * else one for every base, else none), as the backend does. A remembered part the member can no
 * longer use is left empty.
 */
export function wardrobeChoice(editor: MemberAvatarEditor, baseId: string, drafts: Drafts = {}): Choice {
  if (drafts[baseId]) return drafts[baseId];
  const look = editor.looks?.find((item) => item.baseId === baseId);
  const result: Choice = {};
  for (const slot of editor.slots) {
    if (!BASE_BOUND_SLOTS.includes(slot.key)) continue;
    if (look) {
      const id = look.parts[slot.key] ?? "";
      result[slot.key] = slot.parts.some((part) => part.id === id) ? id : "";
      continue;
    }
    const fallback =
      slot.parts.find((part) => part.isDefault && part.baseId === baseId) ??
      slot.parts.find((part) => part.isDefault && !part.baseId);
    result[slot.key] = fallback?.id ?? "";
  }
  return result;
}

/**
 * The choice after picking a part. Picking another base dresses it in its wardrobe (see
 * wardrobeChoice); the background and the foreground stay.
 */
export function pick(
  editor: MemberAvatarEditor,
  choice: Choice,
  slot: string,
  value: string,
  drafts: Drafts = {},
): Choice {
  const next = { ...choice, [slot]: value };
  if (slot !== "base" || value === choice.base) return next;
  return { ...next, ...wardrobeChoice(editor, value, drafts) };
}

/**
 * The preview of a choice: the picked parts' pictures in the backend's drawing order, and the equipped
 * helmet while it is chosen and allowed: on the head instead of the hat, or at the chest (visor down)
 * instead of the foreground, placed by the picked base's helmet position (display only; the backend decides the saved avatar the same way).
 */
export function previewOf(editor: MemberAvatarEditor, choice: Choice, helmet?: HelmetChoice): AvatarView {
  const look = editor.helmet?.allowed ? editor.helmet.look : null;
  const held = helmet?.mode === "chest";
  const wearing =
    helmet && helmet.mode !== "off" && look
      ? {
          ...look,
          visor: !held && helmet.visorUp ? ("up" as const) : ("down" as const),
          placement: held ? ("chest" as const) : ("head" as const),
        }
      : null;
  const replaced = wearing ? (held ? "foreground" : "headwear") : null;
  const layers = composeLayers(
    ...editor.slots.map((slot) => {
      const part = slot.key === replaced ? undefined : slot.parts.find((p) => p.id === choice[slot.key]);
      return part ? partLayers(slot.key, part) : [];
    }),
  );
  const base = editor.slots.find((slot) => slot.key === "base")?.parts.find((part) => part.id === choice.base);
  return { canvas: editor.canvas, layers, helmet: wearing, helmetFit: base?.helmetFit };
}

/**
 * The 頭像 tab's dress-up form (spec member-avatar 換裝頁): picture tiles per slot as radios, the
 * preview following each pick once JavaScript runs; without it the preview is the saved avatar and
 * saving reloads the page with the new one.
 */
export function AvatarDressForm({
  editor,
  save,
}: {
  editor: MemberAvatarEditor;
  save: (state: MemberActionState, form: FormData) => Promise<MemberActionState>;
}) {
  const [state, action, pending] = useActionState<MemberActionState, FormData>(save, {});
  const initial = initialChoice(editor, state.ok ? undefined : state.values);
  const initialSwitches = initialHelmet(editor, state.ok ? undefined : state.values);
  // Remount the choices whenever what they start from changes (a saved answer, a refusal).
  const key = JSON.stringify([initial, initialSwitches]);
  return (
    <form action={action} aria-label="換裝" className="grid gap-10 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <DressChoices
        key={key}
        editor={editor}
        initial={initial}
        initialHelmet={initialSwitches}
        fields={state.fields}
        pending={pending}
        state={state}
      />
    </form>
  );
}

function DressChoices({
  editor,
  initial,
  initialHelmet,
  fields,
  pending,
  state,
}: {
  editor: MemberAvatarEditor;
  initial: Choice;
  initialHelmet: HelmetChoice;
  fields?: Record<string, string>;
  pending: boolean;
  state: MemberActionState;
}) {
  const [dressing, setDressing] = useState<{ choice: Choice; drafts: Drafts }>({ choice: initial, drafts: {} });
  const choice = dressing.choice;
  const [helmet, setHelmet] = useState(initialHelmet);
  const hydrated = useHydrated();
  const onPick = (slot: string, value: string) =>
    setDressing(({ choice: current, drafts }) => {
      // Leaving a base keeps what it wore, so coming back in this visit brings it back.
      const kept = slot === "base" && current.base ? { ...drafts, [current.base]: boundOf(current) } : drafts;
      return { choice: pick(editor, current, slot, value, kept), drafts: kept };
    });
  const bases = editor.slots.find((slot) => slot.key === "base")?.parts ?? [];
  const baseNames = new Map(bases.map((part) => [part.id, part.name]));
  const chosenBase = bases.find((part) => part.id === choice.base);
  const backdrop = chosenBase ? partLayers("base", chosenBase) : [];
  return (
    <>
      <div data-avatar-preview className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
        <AvatarImage
          avatar={previewOf(editor, choice, helmet)}
          eager
          className="w-full max-w-72 rounded-sm border border-line-subtle bg-surface"
        />
        <p className="text-caption text-ink-secondary">選好之後按儲存，頁首、會員頁與好友看到的頭像都會換成新的。</p>
        <div>
          <SubmitButton pending={pending}>儲存頭像</SubmitButton>
        </div>
        <FormMessage state={state} />
      </div>
      <div className="flex flex-col gap-8">
        {editor.helmet ? (
          <HelmetSwitches
            editor={editor.helmet}
            value={helmet}
            onChange={setHelmet}
            error={fields?.[HELMET_FIELD_ERROR]}
          />
        ) : null}
        {editor.slots
          .filter((slot) => slot.parts.length > 0)
          .map((slot) => {
            const error = fields?.[`parts.${slot.key}`];
            const errorId = `avatar-${slot.key}-error`;
            return (
              <fieldset
                key={slot.key}
                data-avatar-slot={slot.key}
                aria-describedby={error ? errorId : undefined}
                className="flex flex-col gap-3"
              >
                <legend className="mb-3 text-lead text-ink">
                  {slot.label}
                  {slot.required ? null : <span className="ml-2 text-caption text-ink-muted">可不選</span>}
                </legend>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-6">
                  {slot.required ? null : (
                    <PartTile
                      slot={slot.key}
                      value=""
                      name="不使用"
                      checked={choice[slot.key] === ""}
                      onPick={onPick}
                    />
                  )}
                  {slot.parts.map((part) => {
                    const baseName =
                      BASE_BOUND_SLOTS.includes(slot.key) && part.baseId ? baseNames.get(part.baseId) : undefined;
                    return (
                      <PartTile
                        key={part.id}
                        slot={slot.key}
                        value={part.id}
                        name={part.name}
                        note={baseName ? `適用：${baseName}` : undefined}
                        picture={composeLayers(
                          UNBACKED_SLOTS.has(slot.key) ? [] : backdrop,
                          partLayers(slot.key, part),
                        )}
                        canvas={editor.canvas}
                        face={FACE_TILE_SLOTS.has(slot.key)}
                        required={slot.required}
                        checked={choice[slot.key] === part.id}
                        hidden={hydrated && !drawnFor(part, slot.key, choice.base ?? "")}
                        onPick={onPick}
                      />
                    );
                  })}
                </div>
                {error ? (
                  <p id={errorId} className="text-caption text-destructive">
                    {error}
                  </p>
                ) : null}
              </fieldset>
            );
          })}
      </div>
    </>
  );
}

/** The backend's error key for the helmet switch. */
const HELMET_FIELD_ERROR = "helmetOn";

/**
 * 不戴／戴在頭上／抱在胸前 and 掀起面罩 (spec member-avatar 換裝頁的頭盔開關). Only sent while the
 * helmet may be worn (the hidden `helmet.present`); otherwise the two ways of wearing it and the
 * visor are disabled with the backend's reason, and the stored switches are kept.
 */
function HelmetSwitches({
  editor,
  value,
  onChange,
  error,
}: {
  editor: NonNullable<MemberAvatarEditor["helmet"]>;
  value: HelmetChoice;
  onChange: (value: HelmetChoice) => void;
  error?: string;
}) {
  const noteId = "avatar-helmet-note";
  const errorId = "avatar-helmet-error";
  const describedBy = [editor.allowed ? null : noteId, error ? errorId : null].filter(Boolean).join(" ") || undefined;
  return (
    <fieldset data-avatar-helmet-switches aria-describedby={describedBy} className="flex flex-col gap-3">
      <legend className="mb-3 text-lead text-ink">頭盔</legend>
      {editor.allowed ? <input type="hidden" name={HELMET_FIELDS.present} value="1" /> : null}
      <div className="flex flex-wrap gap-x-8 gap-y-3">
        {HELMET_MODES.map((mode) => (
          <label key={mode.value} className="flex items-center gap-2 text-body text-ink">
            <input
              type="radio"
              name={HELMET_FIELDS.mode}
              value={mode.value}
              checked={(editor.allowed ? value.mode : "off") === mode.value}
              disabled={!editor.allowed && mode.value !== "off"}
              onChange={() => onChange({ ...value, mode: mode.value })}
              className="size-4 accent-signal"
            />
            {mode.label}
          </label>
        ))}
        <label className="flex items-center gap-2 text-body text-ink">
          <input
            type="checkbox"
            name={HELMET_FIELDS.visorUp}
            checked={value.visorUp}
            // Held at the chest the visor is always down; a disabled box sends nothing, so it is kept.
            disabled={!editor.allowed || value.mode === "chest"}
            onChange={(event) => onChange({ ...value, visorUp: event.target.checked })}
            className="size-4 accent-signal"
          />
          掀起面罩
        </label>
      </div>
      {editor.allowed ? (
        <p className="text-caption text-ink-secondary">
          用收藏裡裝備的頭盔：戴在頭上會取代帽子；抱在胸前時面罩固定放下，會取代前景。換配色時頭像也跟著換。
        </p>
      ) : (
        <p id={noteId} className="text-caption text-ink-secondary">
          {editor.message ?? "目前不能戴頭盔"}
          {editor.reason === "no-helmet" ? (
            <>
              ：<TextLink href={collectionTabHref("helmet")}>前往收藏的頭盔</TextLink>
            </>
          ) : null}
        </p>
      )}
      {error ? (
        <p id={errorId} className="text-caption text-destructive">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

function PartTile({
  slot,
  value,
  name,
  note,
  picture,
  canvas,
  face,
  required,
  checked,
  hidden,
  onPick,
}: {
  slot: string;
  value: string;
  name: string;
  /** A second line under the name (an outfit's base), read with the name. */
  note?: string;
  /** The part over the chosen base, so it can be seen in place. */
  picture?: AvatarLayer[];
  canvas?: MemberAvatarEditor["canvas"];
  /** Show only the face square of the part (small face parts). */
  face?: boolean;
  required?: boolean;
  checked: boolean;
  /** Left out of the grid (an outfit for another base, once JavaScript runs). */
  hidden?: boolean;
  onPick: (slot: string, value: string) => void;
}) {
  return (
    <label
      data-avatar-part={value || "none"}
      hidden={hidden}
      className="relative flex cursor-pointer flex-col gap-1 rounded-sm border border-line-strong bg-surface p-1.5 has-checked:border-signal has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
    >
      <input
        type="radio"
        name={avatarFieldName(slot)}
        value={value}
        checked={checked}
        onChange={() => onPick(slot, value)}
        required={required}
        aria-label={note ? `${name}（${note}）` : name}
        className="peer sr-only"
      />
      <Check aria-hidden="true" className="absolute top-2 right-2 hidden size-4 text-signal peer-checked:block" />
      <span aria-hidden="true" className="relative block aspect-square overflow-clip rounded-sm bg-surface-elevated">
        {picture && canvas ? (
          <AvatarImage
            avatar={{ canvas, layers: picture }}
            crop={face ? "face" : "full"}
            className="absolute inset-0 size-full"
          />
        ) : null}
      </span>
      <span aria-hidden="true" className="text-caption text-ink [overflow-wrap:anywhere]">
        {name}
      </span>
      {note ? (
        <span aria-hidden="true" className="text-meta text-ink-muted [overflow-wrap:anywhere]">
          {note}
        </span>
      ) : null}
    </label>
  );
}
