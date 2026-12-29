import { CalendarCheck, Check, Gift } from "lucide-react";
import { TextLink } from "@/components/brand/text-link";
import { Heading } from "@/components/brand/typography";
import { signIn } from "@/components/shop/sign-in-link";
import type { ShopEarn } from "@/types/ice-cream";
import { shopViewHref, TASKS_SHELF_ID } from "@/utils/shop-views";

/**
 * The home page's 賺點數 strip (spec point-shop 首頁的賺點數窄列): where points come from, and for a
 * member whether they checked in today and how much is ready to claim, both from the backend.
 */
export function EarnStrip({ earn, signedIn }: { earn: ShopEarn | undefined; signedIn: boolean }) {
  const claimable = earn?.claimable ?? 0;
  return (
    <section
      aria-labelledby={TASKS_SHELF_ID}
      className="flex flex-wrap items-center gap-x-8 gap-y-3 rounded-sm border border-line bg-surface px-5 py-4 text-body text-ink-secondary"
    >
      <div className="flex min-w-0 flex-col gap-1">
        <Heading level={2} id={TASKS_SHELF_ID} className="text-lead">
          賺點數
        </Heading>
        <p className="text-caption">每天簽到、完成任務都能拿點數。</p>
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 sm:ml-auto">
        {!signedIn && signIn("登入會員開始賺點數")}
        {signedIn && earn?.checkedInToday === true && (
          <span className="inline-flex items-center gap-2">
            <Check aria-hidden="true" className="size-4 text-signal" />
            今天已簽到
          </span>
        )}
        {signedIn && earn?.checkedInToday === false && (
          <TextLink href="/member?tab=points" icon={CalendarCheck} className="text-ink">
            前往簽到
          </TextLink>
        )}
        {claimable > 0 && (
          <TextLink href={shopViewHref("earn")} icon={Gift} className="text-ink">
            {claimable} 項可以領取
          </TextLink>
        )}
        <TextLink href={shopViewHref("earn")}>看賺點數的方法</TextLink>
      </div>
    </section>
  );
}
