"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { createIceCreamAction, saveIceShowcaseAction } from "@/app/member/actions";
import { ConfirmDialog } from "@/components/brand/confirm-dialog";
import { IceCreamIcon } from "@/components/brand/ice-cream-icon";
import { isPopoverOpen } from "@/lib/popover";
import type { CupStock } from "@/types/cosmetic";
import type { MemberActionState } from "@/types/member";
import { iceCreamName } from "@/utils/ice-cream-events";
import { secondaryButtonClasses } from "./friend-forms";
import { FormMessage, SelectField, SubmitButton } from "./form-controls";

/**
 * Forms of the 冰炫風 tab. Plain <form action> elements bound to Server Actions, so they work
 * without JavaScript; the backend decides every refusal and its wording.
 */

export function CreateIceCreamForm({ cost }: { cost: number }) {
  const [state, action, pending] = useActionState<MemberActionState>(createIceCreamAction, {});
  return (
    <form action={action} className="flex flex-col items-start gap-3">
      <SubmitButton pending={pending}>
        <IceCreamIcon />
        建立冰炫風（{cost} 點）
      </SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}

/**
 * Gives one held token to a friend picked from the member's own friend list. `gift` is
 * `giftIceCreamAction` bound to the token by the panel (a server component).
 */
export function GiftIceCreamForm({
  id,
  serial,
  friends,
  gift,
}: {
  id: string;
  serial: number;
  friends: { memberId: string; nickname: string }[];
  gift: (state: MemberActionState, form: FormData) => Promise<MemberActionState>;
}) {
  const [state, action, pending] = useActionState<MemberActionState, FormData>(gift, {});
  const selectId = `gift-${id}`;
  return (
    <form action={action} aria-label={`把${iceCreamName(serial)}送給好友`} className="flex flex-col gap-2">
      <div className="flex flex-wrap items-end gap-3">
        <label htmlFor={selectId} className="flex flex-col gap-1 text-caption text-ink-secondary">
          送給好友
          <select
            id={selectId}
            name="memberId"
            required
            defaultValue=""
            className="min-w-40 rounded-sm border border-line-strong bg-surface px-3 py-2 text-body text-ink focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <option value="" disabled>
              選擇好友
            </option>
            {friends.map((friend) => (
              <option key={friend.memberId} value={friend.memberId}>
                {friend.nickname}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" disabled={pending} className={secondaryButtonClasses}>
          {pending ? "處理中…" : "送出"}
        </button>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

/**
 * 換杯子 in a held token's detail dialog (spec ice-creams 冰炫風杯的顯示): one picture card per cup in
 * the member's stock (sr-only radio, the cup drawn, its name and 「剩 N 個」, named 「聖誕杯，剩 2 個」),
 * the first one chosen, so the form always has a value. 換上 opens a confirmation inside the same form
 * (a cup is used up and the default cup never comes back) whose 確認換上 is the only submit; the
 * confirmation does not name the cup, which stays visible behind it. Works without JavaScript; with
 * it, the confirmation closes once the answer arrives. With an empty stock it points to the shop.
 * `change` is `changeCupAction` bound to the token on the server (binding a Server Action in a client
 * component hung the no-JavaScript submission in `next dev`, see BuyCosmeticForm).
 */
export function ChangeCupForm({
  id,
  serial,
  stock,
  change,
}: {
  id: string;
  serial: number;
  stock: CupStock[];
  change: (state: MemberActionState, form: FormData) => Promise<MemberActionState>;
}) {
  const [state, action, pending] = useActionState<MemberActionState, FormData>(change, {});
  const dialogId = `change-cup-${id}`;
  const answered = useRef(state);
  useEffect(() => {
    if (answered.current === state) return;
    answered.current = state;
    const dialog = document.getElementById(dialogId);
    if (dialog && isPopoverOpen(dialog)) dialog.hidePopover();
  }, [state, dialogId]);

  if (stock.length === 0) {
    // The stock can run out with the change just made: keep its message above the shop hint.
    return (
      <div className="flex flex-col gap-2">
        <FormMessage state={state} />
        <p className="text-caption text-ink-secondary">
          想換杯子？先到
          <Link href="/shop?category=cup#shelf-cosmetics" className="underline underline-offset-4">
            點數商店
          </Link>
          買一個冰炫風杯，換一次用掉一個。
        </p>
      </div>
    );
  }
  return (
    <form action={action} aria-label={`替${iceCreamName(serial)}換杯子`} className="flex flex-col gap-3">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-caption text-ink-secondary">選擇杯子（用掉一個，換不回預設杯）</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {stock.map((entry, index) => (
            <label
              key={entry.item.id}
              data-cup-option={entry.item.id}
              className="relative flex cursor-pointer flex-col items-center gap-1 rounded-sm border border-line-strong bg-surface p-3 text-center has-checked:border-signal has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
            >
              <input
                type="radio"
                name="itemId"
                value={entry.item.id}
                defaultChecked={index === 0}
                aria-label={`${entry.item.name}，剩 ${entry.count} 個`}
                className="peer sr-only"
              />
              <Check
                aria-hidden="true"
                className="absolute top-2 right-2 hidden size-4 text-signal peer-checked:block"
              />
              <IceCreamIcon aria-hidden="true" className="size-12 text-ink-secondary" look={entry.item} />
              <span aria-hidden="true" className="text-body text-ink [overflow-wrap:anywhere]">
                {entry.item.name}
              </span>
              <span aria-hidden="true" className="font-mono text-caption text-ink-secondary tabular-nums">
                剩 {entry.count} 個
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <button type="button" popoverTarget={dialogId} className={secondaryButtonClasses}>
          換上
        </button>
      </div>
      <ConfirmDialog
        id={dialogId}
        title="確認換杯子"
        confirm={
          <SubmitButton pending={pending} className="px-4 py-2">
            確認換上
          </SubmitButton>
        }
      >
        <p className="text-ink">替{iceCreamName(serial)}換上選擇的杯子嗎？</p>
        <p>會用掉一個杯子，換了不能換回預設杯。</p>
      </ConfirmDialog>
      <FormMessage state={state} />
    </form>
  );
}

/** How many tokens the scrim room shows (the backend refuses more). */
const SHOWCASE_SLOTS = 3;

/**
 * 比賽室展示: one select per place (第 1～3 支), each offering the tokens the member holds, so the
 * order is the places' and it works without JavaScript. The backend checks the picks (a token that
 * left meanwhile, the same one twice) and its message shows here.
 */
export function IceShowcaseForm({
  candidates,
  showcase,
}: {
  candidates: { id: string; serial: number; cupName: string | null }[];
  showcase: string[];
}) {
  const [state, action, pending] = useActionState<MemberActionState, FormData>(saveIceShowcaseAction, {});
  const options = candidates.map((ice) => ({
    value: ice.id,
    label: `${iceCreamName(ice.serial)}・${ice.cupName ?? "預設杯"}`,
  }));
  return (
    <form action={action} aria-label="設定比賽室展示" className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: SHOWCASE_SLOTS }, (_, index) => (
          <SelectField
            key={`${index}-${showcase[index] ?? ""}`}
            id={`ice-showcase-${index + 1}`}
            name="showcase"
            label={`第 ${index + 1} 支`}
            placeholder="不展示"
            options={options}
            defaultValue={showcase[index] ?? ""}
          />
        ))}
      </div>
      {state.fields?.ids && <p className="text-caption text-destructive">{state.fields.ids}</p>}
      <div>
        <SubmitButton pending={pending} className="px-4 py-2">
          儲存展示
        </SubmitButton>
      </div>
      <FormMessage state={state.fields?.ids ? {} : state} />
    </form>
  );
}
