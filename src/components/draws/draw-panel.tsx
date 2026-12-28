"use client";

import { Check } from "lucide-react";
import { useActionState, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ConfirmDialog } from "@/components/brand/confirm-dialog";
import { ctaPrimaryClasses } from "@/components/brand/cta-link";
import { TextLink } from "@/components/brand/text-link";
import { DrawPartPicture } from "@/components/draws/draw-part-picture";
import { DrawResults } from "@/components/draws/draw-results";
import { RarityBadge } from "@/components/draws/rarity-badge";
import { SupplyReveal } from "@/components/draws/supply-reveal";
import { FormMessage, SubmitButton } from "@/components/member/form-controls";
import { onRevealSetting, playsReveal, revealMuted, setRevealMuted } from "@/lib/draw-reveal-setting";
import { isPopoverOpen } from "@/lib/popover";
import type { DrawActionState, DrawOffer, DrawPool } from "@/types/avatar-draw";
import { type DrawPageQuery, rarityOf, resultText } from "@/utils/avatar-draws";

type DrawAction = (state: DrawActionState, form: FormData) => Promise<DrawActionState>;

const DIALOG_ID = "draw-pick-dialog";
const PICK_ERROR_ID = "draw-pick-error";
const MISSING_ID = "draw-missing";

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
    <fieldset
      aria-describedby={error ? PICK_ERROR_ID : undefined}
      // Enter in a radio presses the form's first submit button: the hidden confirmation.
      onKeyDown={(event) => {
        if (event.key === "Enter") event.preventDefault();
      }}
      className="flex flex-col gap-3"
    >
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

/** The draws on offer, each a submit button with its whole price; the count goes along as the button's value. */
function OfferButtons({ offers, pending }: { offers: DrawOffer[]; pending: boolean }) {
  return offers.map(({ count, price, missing }, index) => (
    <button
      key={count}
      type="submit"
      name="count"
      value={count}
      disabled={pending || missing > 0}
      aria-describedby={missing > 0 ? MISSING_ID : undefined}
      className={
        index === 0
          ? ctaPrimaryClasses(
              "default",
              "flex-1 cursor-pointer justify-center px-2 text-center break-keep disabled:opacity-60",
            )
          : "inline-flex flex-1 cursor-pointer items-center justify-center rounded-sm border border-signal px-2 py-3 text-center text-body break-keep font-medium text-ink hover:shadow-glow focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-60"
      }
    >
      {pending ? "抽取中…" : `抽${count === 1 ? "一" : ` ${count} `}次（${price} 點）`}
    </button>
  ));
}

/** 不播放演出, remembered by this browser; only there once the page runs JavaScript. */
function RevealSwitch() {
  const muted = useSyncExternalStore<boolean | null>(onRevealSetting, revealMuted, () => null);
  if (muted === null) return null;
  return (
    <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-body text-ink-secondary">
      <input
        type="checkbox"
        checked={muted}
        onChange={(event) => setRevealMuted(event.target.checked)}
        className="size-4 accent-signal focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      />
      不播放演出
    </label>
  );
}

/**
 * Drawing on a pool's page (spec avatar-draws 抽獎頁, 連抽, 抽獎結果): the points, how far the pities are and
 * a button per offer with its price; at the 大保底 a choice of parts, sent only from its confirmation. The
 * form carries the price and the draw number shown, so a second click or a stale tab is refused. It stays
 * mounted across draws and page queries, so the results survive a refresh and trying things on. Below `lg`
 * the buttons are a bar above the bottom navigation (`[data-draw-bar]` in globals.css makes room). `draw`
 * is a Server Action bound in the page; everything but the reveal works without JavaScript.
 */
export function DrawPanel({ pool, draw, query }: { pool: DrawPool; draw: DrawAction; query: DrawPageQuery }) {
  const [state, action, pending] = useActionState<DrawActionState, FormData>(draw, {});
  // Only for the confirmation's words: the radios keep the choice, and React resets the form after an answer.
  const [picked, setPicked] = useState<string | null>(null);
  const [seen, setSeen] = useState(state);
  const [revealing, setRevealing] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  if (seen !== state) {
    // A new answer: the reveal covers the results from their first frame on.
    setSeen(state);
    setRevealing(Boolean(state.results?.length) && playsReveal());
  }
  useEffect(() => {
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
  const endReveal = () => {
    setRevealing(false);
    title.current?.focus();
  };
  const [first] = pool.actions;
  const big = member.method === "big" && !member.complete;
  const pickedPart = pool.parts.find((part) => part.id === picked && !part.owned);
  const short = pool.actions.find((offer) => offer.missing > 0);
  const { results } = state;
  return (
    <div className="flex flex-col gap-6">
      <p role="status" className="sr-only">
        {results && `抽到 ${results.length} 個部件：${results.map(resultText).join("、")}`}
      </p>
      {results && <DrawResults results={results} pool={pool} query={query} titleRef={title} />}
      {results && revealing && <SupplyReveal results={results} pool={pool} onDone={endReveal} />}
      {state.stopped && (
        <p role="alert" className="border-l-2 border-destructive pl-3 text-body text-destructive">
          完成 {results?.length} 次。{state.stopped}
        </p>
      )}
      {member.complete ? (
        <p className="text-lead text-ink">這個獎池你都抽齊了</p>
      ) : (
        first && (
          <form action={action} onReset={() => setPicked(null)} aria-label="抽獎" className="flex flex-col gap-5">
            <input type="hidden" name="price" value={pool.price} />
            <input type="hidden" name="number" value={member.number} />
            <Progress pool={pool} />
            {big && <PickFields pool={pool} onPick={setPicked} error={state.fields?.partId} />}
            <div data-draw-bar={short ? "note" : ""} className="draw-bar flex flex-col gap-2">
              {short && (
                <p id={MISSING_ID} className="text-caption text-ink">
                  {short.count > 1 && `抽 ${short.count} 次`}點數不足，還差 {short.missing} 點
                </p>
              )}
              <div className="flex gap-3">
                {big ? (
                  <button
                    type="button"
                    popoverTarget={DIALOG_ID}
                    disabled={first.missing > 0}
                    aria-describedby={first.missing > 0 ? MISSING_ID : undefined}
                    className={ctaPrimaryClasses(
                      "default",
                      "flex-1 cursor-pointer justify-center px-2 text-center break-keep disabled:opacity-60",
                    )}
                  >
                    選好了（{first.price} 點）
                  </button>
                ) : (
                  <OfferButtons offers={pool.actions} pending={pending} />
                )}
              </div>
            </div>
            {big && (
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
                <p>會扣 {first.price} 點，換了不能反悔，大保底重新累計。</p>
              </ConfirmDialog>
            )}
            <p className="text-caption text-ink-muted">
              抽到的部件永久擁有，不會抽到已有的；點數不退。
              {pool.actions.length > 1 && "連抽等同依序抽，單價相同，會停在大保底之前。"}
            </p>
            <RevealSwitch />
          </form>
        )
      )}
      <FormMessage state={state} />
    </div>
  );
}
