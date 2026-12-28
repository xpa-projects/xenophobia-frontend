"use client";

import { Check } from "lucide-react";
import { useActionState, useEffect, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/brand/confirm-dialog";
import { ctaPrimaryClasses } from "@/components/brand/cta-link";
import { TextLink } from "@/components/brand/text-link";
import { DrawPartPicture } from "@/components/draws/draw-part-picture";
import { RarityBadge } from "@/components/draws/rarity-badge";
import { FormMessage, SubmitButton } from "@/components/member/form-controls";
import { isPopoverOpen } from "@/lib/popover";
import type { AvatarCanvas } from "@/types/avatar";
import type { DrawActionState, DrawPool, DrawResult } from "@/types/avatar-draw";
import { DRAW_METHOD_LABELS, rarityOf, WAITING_PARTS_HREF } from "@/utils/avatar-draws";

type DrawAction = (state: DrawActionState, form: FormData) => Promise<DrawActionState>;

const DIALOG_ID = "draw-pick-dialog";
const PICK_ERROR_ID = "draw-pick-error";

/**
 * The part just drawn (spec avatar-draws 抽獎結果). All of its text is there at once; the only thing
 * that moves is a halo behind the picture (`.draw-halo`), and not with reduced motion.
 */
function DrawResultCard({ result, canvas }: { result: DrawResult; canvas: AvatarCanvas }) {
  const { part } = result;
  const { text } = rarityOf(part.rarity);
  return (
    <div data-draw-result className="flex items-center gap-5 rounded-sm border border-line-strong bg-surface p-4">
      <span className={`relative shrink-0 ${text}`}>
        <span key={part.id} aria-hidden="true" className="draw-halo absolute inset-0" />
        <DrawPartPicture part={part} canvas={canvas} className="size-28 md:size-36" />
      </span>
      <div className="flex min-w-0 flex-col items-start gap-2">
        <p className="text-caption text-ink-secondary">抽到了（{DRAW_METHOD_LABELS[result.method]}）</p>
        <p className="text-h3 text-ink [overflow-wrap:anywhere]">{part.name}</p>
        <p className="flex flex-wrap items-center gap-2 text-body text-ink-secondary">
          <RarityBadge rarity={part.rarity} />
          {part.slotLabel}
        </p>
        {result.needsBase ? (
          <p className="text-body text-ink-secondary">
            需要角色：{result.needsBase}（<TextLink href={WAITING_PARTS_HREF}>看等待角色的部件</TextLink>）
          </p>
        ) : (
          <TextLink href="/member?tab=avatar" className="text-body">
            到頭像分頁換上
          </TextLink>
        )}
      </div>
    </div>
  );
}

/** What the next draw is, and how far the pities are (spec avatar-draws 抽獎頁 的保底進度). */
function Progress({ pool }: { pool: DrawPool }) {
  const { member, topRarity } = pool;
  if (!member || member.complete) return null;
  const top = topRarity ? rarityOf(topRarity).label : "";
  if (member.method === "big") {
    return <p className="text-lead text-ink">這一抽是大保底：從你還沒有的部件任選一個。</p>;
  }
  return (
    <div className="flex flex-col gap-1">
      {member.method === "small" && <p className="text-lead text-ink">這一抽必得{top}（小保底）。</p>}
      <ul aria-label="保底進度" className="flex flex-col gap-1 text-body text-ink-secondary">
        {member.method !== "small" && member.smallLeft !== null && (
          <li>
            再 {member.smallLeft} 抽必得{top}
          </li>
        )}
        {member.bigLeft !== null && <li>再 {member.bigLeft} 抽可任選</li>}
      </ul>
    </div>
  );
}

/** The 大保底's parts: one picture per part the member lacks (sr-only radios), confirmed before sending. */
function PickFields({ pool, onPick, error }: { pool: DrawPool; onPick: (id: string) => void; error?: string }) {
  return (
    <fieldset aria-describedby={error ? PICK_ERROR_ID : undefined} className="flex flex-col gap-3">
      <legend className="mb-2 text-body text-ink">選擇一個部件</legend>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {pool.parts
          .filter((part) => !part.owned)
          .map((part) => (
            <label
              key={part.id}
              data-draw-option={part.id}
              className="relative flex cursor-pointer flex-col items-center gap-2 rounded-sm border border-line-strong bg-surface p-3 text-center has-checked:border-signal has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
            >
              <input
                type="radio"
                name="partId"
                value={part.id}
                onChange={() => onPick(part.id)}
                aria-label={`${part.name}，${rarityOf(part.rarity).label}，${part.slotLabel}`}
                className="peer sr-only"
              />
              <Check
                aria-hidden="true"
                className="absolute top-2 right-2 hidden size-4 text-signal peer-checked:block"
              />
              <DrawPartPicture part={part} canvas={pool.canvas} className="size-20" />
              <span aria-hidden="true" className="text-body text-ink [overflow-wrap:anywhere]">
                {part.name}
              </span>
              <RarityBadge rarity={part.rarity} />
            </label>
          ))}
      </div>
      {error && (
        <p id={PICK_ERROR_ID} className="text-caption text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}

/**
 * Drawing on a pool's page (spec avatar-draws 抽獎頁, 抽獎結果): the points, how far the pities are and
 * the button with its price; at the 大保底 a choice of parts, sent only from its confirmation. The form
 * carries the price and the draw number shown, so a second click or a stale tab is refused. It stays
 * mounted across draws, so the result survives the refresh. `draw` is a Server Action bound in the
 * page; everything works without JavaScript.
 */
export function DrawPanel({ pool, draw }: { pool: DrawPool; draw: DrawAction }) {
  const [state, action, pending] = useActionState<DrawActionState, FormData>(draw, {});
  // Only for the confirmation's words: the radios keep the choice, and React resets the form after an answer.
  const [picked, setPicked] = useState<string | null>(null);
  const answered = useRef(state);
  useEffect(() => {
    if (answered.current === state) return;
    answered.current = state;
    const dialog = document.getElementById(DIALOG_ID);
    if (dialog && isPopoverOpen(dialog)) dialog.hidePopover();
  }, [state]);

  const { member } = pool;
  if (!member) {
    return (
      <p className="text-lead">
        <TextLink href="/member/login">登入會員後即可抽獎</TextLink>
      </p>
    );
  }
  const big = member.method === "big" && !member.complete;
  const pickedPart = pool.parts.find((part) => part.id === picked && !part.owned);
  return (
    <div className="flex flex-col gap-6">
      <div role="status">{state.result && <DrawResultCard result={state.result} canvas={pool.canvas} />}</div>
      <p className="text-body text-ink-secondary">
        我的點數 <span className="font-mono text-lead text-ink tabular-nums">{member.balance}</span> 點
      </p>
      {member.complete ? (
        <p className="text-lead text-ink">這個獎池你都抽齊了</p>
      ) : (
        <form
          action={action}
          onReset={() => setPicked(null)}
          aria-label="抽獎"
          className="flex flex-col items-start gap-5"
        >
          <input type="hidden" name="price" value={pool.price} />
          <input type="hidden" name="number" value={member.number} />
          <Progress pool={pool} />
          {big ? (
            <>
              <PickFields pool={pool} onPick={setPicked} error={state.fields?.partId} />
              <button
                type="button"
                popoverTarget={DIALOG_ID}
                className={ctaPrimaryClasses("default", "cursor-pointer justify-center")}
              >
                選好了（{pool.price} 點）
              </button>
              <ConfirmDialog
                id={DIALOG_ID}
                title="確認選擇"
                confirm={
                  <SubmitButton pending={pending} className="px-4 py-2">
                    確認選這個
                  </SubmitButton>
                }
              >
                <p className="text-ink">
                  {pickedPart
                    ? `要用這次大保底換「${pickedPart.name}」嗎？`
                    : "要用這次大保底換你選的部件嗎？還沒選的話請先取消，選好再確認。"}
                </p>
                <p>會扣 {pool.price} 點，換了不能反悔，大保底重新累計。</p>
              </ConfirmDialog>
            </>
          ) : (
            <SubmitButton pending={pending}>抽一次（{pool.price} 點）</SubmitButton>
          )}
          <p className="text-caption text-ink-muted">抽到的部件永久擁有，不會抽到已有的；點數不退。</p>
        </form>
      )}
      <FormMessage state={state} />
    </div>
  );
}
