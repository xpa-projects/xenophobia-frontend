"use client";

import { useActionState, useEffect, useRef } from "react";
import { ConfirmDialog } from "@/components/brand/confirm-dialog";
import { ctaPrimaryClasses } from "@/components/brand/cta-link";
import { FormMessage, SubmitButton } from "@/components/member/form-controls";
import { secondaryButtonClasses } from "@/components/member/friend-forms";
import { ShelfStatus } from "@/components/shop/product-card";
import { isPopoverOpen } from "@/lib/popover";
import type { CosmeticKind, PurchasePreview } from "@/types/cosmetic";
import type { MemberActionState } from "@/types/member";

type BoundAction = (state: MemberActionState) => Promise<MemberActionState>;

/** Stands in for `equip` on cups, which cannot be equipped, so the hook order never changes. */
const noEquip: BoundAction = async (state) => state;

/** 「目前 50 點 → 購買後 20 點」, the arrow replaced by a comma for assistive tech. */
function BalanceLine({ purchase }: { purchase: PurchasePreview }) {
  return (
    <p>
      目前 {purchase.balance} 點<span aria-hidden="true"> → </span>
      <span className="sr-only">，</span>購買後 {purchase.balanceAfter} 點
    </p>
  );
}

/**
 * 購買 on a shop card (spec member-cosmetics, point-shop): the button opens a second confirmation
 * naming the price, and only 確認購買 there sends the purchase. It stays mounted when a purchase makes
 * a collectible 已擁有 (the action revalidates /shop, which re-renders the card with `owned`), so the
 * 「已購買「X」」 message survives the refresh instead of vanishing with the button. Works without
 * JavaScript (the dialog is a native popover); with it, the dialog closes once the answer arrives,
 * so the message under the card is in view.
 *
 * `purchase` is the member's points before and after from the backend, shown in the dialog; null when
 * they are too few, where the backend's refusal after 確認購買 explains it.
 * `equip` (collectibles only) puts a 裝備 button under a purchase that just went through. Without
 * JavaScript, equipping re-renders the page without the purchase's answer, so the equip answer shows
 * on its own.
 *
 * `buy` and `equip` are Server Actions bound on the server (item id and price; kind and id), like FriendActionButton's
 * action: binding the Server Action inside this client component made the no-JavaScript submission
 * hang while rendering its response in `next dev`.
 */
export function BuyCosmeticForm({
  buy,
  owned,
  itemId,
  idPrefix,
  name,
  price,
  kind,
  upgradeFromName,
  purchase,
  equip,
}: {
  buy: BoundAction;
  owned: boolean;
  itemId: string;
  /** Keeps the dialog id unique when the same item's card shows in two sections. */
  idPrefix?: string;
  name: string;
  price: number;
  kind: CosmeticKind;
  /** The level below, for an upgrade: the button says 升級 and the dialog names both levels. */
  upgradeFromName?: string;
  /** The member's points before and after; null when they are too few, missing from older backends (then the line is left out). */
  purchase?: PurchasePreview | null;
  /** Equips the item; left out for cups. */
  equip?: BoundAction;
}) {
  const [state, action, pending] = useActionState<MemberActionState>(buy, {});
  const [worn, equipAction, equipping] = useActionState<MemberActionState>(equip ?? noEquip, {});
  const dialogId = idPrefix ? `buy-cosmetic-${idPrefix}-${itemId}` : `buy-cosmetic-${itemId}`;
  const answered = useRef(state);
  useEffect(() => {
    if (answered.current === state) return;
    answered.current = state;
    const dialog = document.getElementById(dialogId);
    if (dialog && isPopoverOpen(dialog)) dialog.hidePopover();
  }, [state, dialogId]);

  if (owned) {
    const offerEquip = equip !== undefined && !worn.ok && (state.ok === true || worn.message !== undefined);
    return (
      <div className="flex flex-col items-start gap-2">
        <ShelfStatus kind="done">已擁有</ShelfStatus>
        <FormMessage state={state} />
        {offerEquip && (
          <form action={equipAction}>
            <button type="submit" disabled={equipping} className={secondaryButtonClasses}>
              {equipping ? "處理中…" : "裝備"}
            </button>
          </form>
        )}
        <FormMessage state={worn} />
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
        {upgradeFromName ? "升級" : "購買"}
      </button>
      <ConfirmDialog
        id={dialogId}
        title={upgradeFromName ? "確認升級" : "確認購買"}
        confirm={
          <form action={action}>
            <SubmitButton pending={pending} className="px-4 py-2">
              {upgradeFromName ? "確認升級" : "確認購買"}
            </SubmitButton>
          </form>
        }
      >
        {upgradeFromName ? (
          <>
            <p className="text-ink">
              要用 {price} 點把「{upgradeFromName}」升級成「{name}」嗎？
            </p>
            {purchase && <BalanceLine purchase={purchase} />}
            <p>購買後不能退點。升級後兩個外觀都保留，可以隨時換回原本的。</p>
          </>
        ) : (
          <>
            <p className="text-ink">
              要用 {price} 點購買「{name}」嗎？
            </p>
            {purchase && <BalanceLine purchase={purchase} />}
            <p>
              購買後不能退點。
              {kind === "cup" ? "每個冰炫風杯只能換到一支冰炫風上。" : "買到的外觀永久保留。"}
            </p>
          </>
        )}
      </ConfirmDialog>
      <FormMessage state={state} />
    </div>
  );
}
