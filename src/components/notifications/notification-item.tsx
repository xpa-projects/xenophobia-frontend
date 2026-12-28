import { Megaphone, Swords, UsersRound, type LucideIcon } from "lucide-react";
import { OpenFriendsButton } from "@/components/friends/open-friends-button";
import { InlineMention } from "@/components/identity/inline-mention";
import { Badge } from "@/components/ui/badge";
import { markNotificationReadAction, openNotificationAction } from "@/app/member/notifications/actions";
import type { NotificationItem as Item } from "@/types/notification";
import { formatTaipeiMonthDayTime } from "@/utils/datetime";
import { CATEGORY_LABELS } from "@/utils/notifications";

const CATEGORY_ICONS: Record<Item["category"], LucideIcon> = {
  match: Swords,
  social: UsersRound,
  news: Megaphone,
};

const FOCUS = "focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";
const SMALL_BUTTON = `inline-flex min-h-9 cursor-pointer items-center rounded-sm border border-line px-3 text-caption text-ink-secondary hover:border-line-strong hover:text-ink ${FOCUS}`;

/** Category, time, 重要 and the unread mark: text plus icons, never colour alone. */
function ItemMeta({ item }: { item: Item }) {
  const Icon = CATEGORY_ICONS[item.category] ?? Megaphone;
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-meta text-ink-muted">
      {item.unread && (
        <>
          <span aria-hidden="true" data-unread-dot className="size-2 shrink-0 rounded-full bg-cta" />
          <span className="sr-only">未讀，</span>
        </>
      )}
      <Icon aria-hidden="true" className="size-3.5 shrink-0" />
      <span>{CATEGORY_LABELS[item.category] ?? item.category}</span>
      <span aria-hidden="true">・</span>
      <time dateTime={item.createdAt}>{formatTaipeiMonthDayTime(item.createdAt)}</time>
      {item.important && <Badge className="bg-cta text-cta-ink">重要</Badge>}
    </span>
  );
}

/**
 * One notification (spec member-notifications), in the bell's panel and on the notification page.
 * With a page of its own the whole row is a submit button: openNotificationAction marks it read and
 * then goes there. Without one, 標記已讀 (while unread) and, for a friend request, a button opening
 * the friends sidebar. Every form works without JavaScript.
 */
export function NotificationItem({ item }: { item: Item }) {
  const text = (
    <span className={item.unread ? "text-body text-ink" : "text-body text-ink-secondary"}>
      {item.actor ? <InlineMention faceUrl={item.actor.faceUrl} text={item.text} /> : item.text}
    </span>
  );
  if (item.href) {
    return (
      <li data-notification={item.id} data-unread={item.unread || undefined}>
        <form action={openNotificationAction}>
          <input type="hidden" name="source" value={item.source} />
          <input type="hidden" name="id" value={item.id} />
          <input type="hidden" name="href" value={item.href} />
          <button
            type="submit"
            className={`flex w-full cursor-pointer flex-col items-start gap-1 rounded-sm px-2 py-3 text-left hover:bg-surface ${FOCUS}`}
          >
            <ItemMeta item={item} />
            {text}
          </button>
        </form>
      </li>
    );
  }
  return (
    <li data-notification={item.id} data-unread={item.unread || undefined} className="flex flex-col gap-2 px-2 py-3">
      <ItemMeta item={item} />
      {text}
      {(item.unread || item.kind === "friend.request") && (
        <div className="flex flex-wrap gap-2">
          {item.kind === "friend.request" && (
            <OpenFriendsButton className={SMALL_BUTTON}>打開好友側欄</OpenFriendsButton>
          )}
          {item.unread && (
            <form action={markNotificationReadAction.bind(null, item.source, item.id)}>
              <button type="submit" className={SMALL_BUTTON}>
                標記已讀
              </button>
            </form>
          )}
        </div>
      )}
    </li>
  );
}

export { SMALL_BUTTON as NOTIFICATION_SMALL_BUTTON };
