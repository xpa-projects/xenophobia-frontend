"use client";

import { Check } from "lucide-react";
import { useActionState, useState } from "react";
import { AvatarImage } from "@/components/avatar/avatar-image";
import { useHydrated } from "@/hooks/use-hydrated";
import {
  BASE_BOUND_SLOTS,
  FACE_SLOTS,
  type AvatarPartOption,
  type AvatarView,
  type MemberAvatarEditor,
} from "@/types/avatar";
import type { MemberActionState } from "@/types/member";
import { FormMessage, SubmitButton } from "./form-controls";

/** Slots drawn small on the face: their tiles show the face square, so the part is big enough to see. */
const FACE_TILE_SLOTS = FACE_SLOTS;

/** Slots whose tiles stand on their own; every other tile is drawn over the chosen base (spec member-avatar 部件圖示的襯底). */
const UNBACKED_SLOTS = new Set(["background", "base"]);

/** The radio name of a slot's choice; the value is a part id, "" for none. */
export const avatarFieldName = (slot: string) => `part.${slot}`;

type Choice = Record<string, string>;

/** What each slot shows: the answer's typed values after a refusal, else the backend's selection. */
function initialChoice(editor: MemberAvatarEditor, values?: Record<string, string>): Choice {
  const choice: Choice = {};
  for (const slot of editor.slots) {
    choice[slot.key] = values?.[avatarFieldName(slot.key)] ?? slot.selected ?? "";
  }
  return choice;
}

/** True when the backend says the part is drawn for that base (outfits and hair only; null = every base). */
function drawnFor(part: AvatarPartOption, slot: string, baseId: string): boolean {
  return !BASE_BOUND_SLOTS.includes(slot) || !part.baseId || part.baseId === baseId;
}

/**
 * The choice after picking a part. Picking another base swaps an outfit or hair drawn for the old base
 * to the new base's default (else one for every base, else none), as the backend does when it draws
 * the avatar (spec member-avatar 衣服與髮型綁定基本角色).
 */
export function pick(editor: MemberAvatarEditor, choice: Choice, slot: string, value: string): Choice {
  const next = { ...choice, [slot]: value };
  if (slot !== "base") return next;
  for (const bound of BASE_BOUND_SLOTS) {
    const parts = editor.slots.find((s) => s.key === bound)?.parts ?? [];
    const current = parts.find((part) => part.id === next[bound]);
    if (!current || drawnFor(current, bound, value)) continue;
    const fallback =
      parts.find((part) => part.isDefault && part.baseId === value) ??
      parts.find((part) => part.isDefault && !part.baseId);
    next[bound] = fallback?.id ?? "";
  }
  return next;
}

/** The preview of a choice: each slot's picked part in the backend's slot order (display only). */
export function previewOf(editor: MemberAvatarEditor, choice: Choice): AvatarView {
  const layers = editor.slots.flatMap((slot) => {
    const part = slot.parts.find((p) => p.id === choice[slot.key]);
    return part ? [{ slot: slot.key, imageUrl: part.imageUrl }] : [];
  });
  return { canvas: editor.canvas, layers };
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
  // Remount the choices whenever what they start from changes (a saved answer, a refusal).
  const key = JSON.stringify(initial);
  return (
    <form action={action} aria-label="換裝" className="grid gap-10 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <DressChoices key={key} editor={editor} initial={initial} fields={state.fields} pending={pending} state={state} />
    </form>
  );
}

function DressChoices({
  editor,
  initial,
  fields,
  pending,
  state,
}: {
  editor: MemberAvatarEditor;
  initial: Choice;
  fields?: Record<string, string>;
  pending: boolean;
  state: MemberActionState;
}) {
  const [choice, setChoice] = useState(initial);
  const hydrated = useHydrated();
  const onPick = (slot: string, value: string) => setChoice((current) => pick(editor, current, slot, value));
  const bases = editor.slots.find((slot) => slot.key === "base")?.parts ?? [];
  const baseNames = new Map(bases.map((part) => [part.id, part.name]));
  const chosenBase = bases.find((part) => part.id === choice.base)?.imageUrl;
  return (
    <>
      <div data-avatar-preview className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
        <AvatarImage
          avatar={previewOf(editor, choice)}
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
                        imageUrl={part.imageUrl}
                        canvas={editor.canvas}
                        face={FACE_TILE_SLOTS.has(slot.key)}
                        backdrop={UNBACKED_SLOTS.has(slot.key) ? undefined : chosenBase}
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

function PartTile({
  slot,
  value,
  name,
  note,
  imageUrl,
  canvas,
  face,
  backdrop,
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
  imageUrl?: string;
  canvas?: MemberAvatarEditor["canvas"];
  /** Show only the face square of the part (small face parts). */
  face?: boolean;
  /** The chosen base's picture, drawn under the part so it can be seen in place. */
  backdrop?: string;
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
        {imageUrl && canvas ? (
          <AvatarImage
            avatar={{
              canvas,
              layers: [...(backdrop ? [{ slot: "base", imageUrl: backdrop }] : []), { slot, imageUrl }],
            }}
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
