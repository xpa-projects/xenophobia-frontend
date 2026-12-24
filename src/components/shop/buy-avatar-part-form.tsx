"use client";

import { useActionState, useEffect, useRef } from "react";
import { AvatarImage } from "@/components/avatar/avatar-image";
import { ConfirmDialog } from "@/components/brand/confirm-dialog";
import { ctaPrimaryClasses } from "@/components/brand/cta-link";
import { TextLink } from "@/components/brand/text-link";
import { FormMessage, SubmitButton } from "@/components/member/form-controls";
import { ShelfStatus } from "@/components/shop/product-card";
import { isPopoverOpen } from "@/lib/popover";
import type { ShopAvatarPart } from "@/types/avatar";
import type { MemberActionState } from "@/types/member";

type BoundAction = (state: MemberActionState) => Promise<MemberActionState>;

/**
 * 購買 on a 頭像部件 card on the 外觀 shelf (spec point-shop 外觀貨架的頭像部件卡片): like BuyCosmeticForm, the button opens a
 * confirmation with the points before and after, and only 確認購買 sends it. Once owned the card says
 * 已擁有 with a link to the 頭像 tab. The confirmation also shows the backend's `preview`, the member's
 * avatar wearing the part (spec point-shop 購買頭像部件前預覽); the form stays mounted so 「已購買「X」」 survives the refresh.
 * `buy` is a Server Action bound on the server. Works without JavaScript (native popover).
 */
export function BuyAvatarPartForm({
  buy,
  part,
  idPrefix,
}: {
  buy: BoundAction;
  part: ShopAvatarPart;
  /** The shelf section's key, so a part shown in two sections keeps unique ids. */
  idPrefix?: string;
}) {
  const [state, action, pending] = useActionState<MemberActionState>(buy, {});
  const dialogId = idPrefix ? `buy-avatar-part-${idPrefix}-${part.id}` : `buy-avatar-part-${part.id}`;
  const answered = useRef(state);
  useEffect(() => {
    if (answered.current === state) return;
    answered.current = state;
    const dialog = document.getElementById(dialogId);
    if (dialog && isPopoverOpen(dialog)) dialog.hidePopover();
  }, [state, dialogId]);

  if (part.owned) {
    return (
      <div className="flex flex-col items-start gap-2">
        <ShelfStatus kind="done">已擁有</ShelfStatus>
        <FormMessage state={state} />
        <TextLink href="/member?tab=avatar">到頭像分頁換上</TextLink>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-stretch gap-2">
      <button
        type="button"
        popoverTarget={dialogId}
        className={ctaPrimaryClasses("default", "w-full cursor-pointer justify-center")}
      >
        購買
      </button>
      <ConfirmDialog
        id={dialogId}
        title="確認購買"
        confirm={
          <form action={action}>
            <SubmitButton pending={pending} className="px-4 py-2">
              確認購買
            </SubmitButton>
          </form>
        }
      >
        {part.preview && part.preview.layers.length > 0 && (
          <figure className="flex flex-col items-center gap-2" data-avatar-wearing>
            <AvatarImage avatar={part.preview} className="size-48 bg-surface-elevated" />
            <figcaption className="text-caption text-ink-secondary">裝備後的樣子</figcaption>
          </figure>
        )}
        <p className="text-ink">
          要用 {part.price} 點購買頭像部件「{part.name}」嗎？
        </p>
        {part.purchase && (
          <p>
            目前 {part.purchase.balance} 點<span aria-hidden="true"> → </span>
            <span className="sr-only">，</span>購買後 {part.purchase.balanceAfter} 點
          </p>
        )}
        <p>購買後不能退點，部件永久保留。</p>
      </ConfirmDialog>
      <FormMessage state={state} />
    </div>
  );
}
