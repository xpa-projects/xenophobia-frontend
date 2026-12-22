"use client";

import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CSSProperties, MouseEvent, ReactNode } from "react";
import { PendingCount } from "@/components/brand/pending-count";
import { cn } from "@/lib/utils";
import { NAV_ITEMS, type NavCount, type NavLink } from "./nav-items";
import { isNavLinkCurrent } from "./nav-links";

const TAB_CLASSES =
  "tab-bar-item relative flex min-h-14 w-full flex-col items-center justify-center gap-1 px-1 text-caption text-ink-secondary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none data-current:text-ink";

const COUNT_UNIT: Record<NavCount, string> = { iceCreams: "件待處理", news: "則未讀" };

function TabFace({ icon: Icon, label, after }: { icon: LucideIcon; label: string; after?: ReactNode }) {
  return (
    <>
      <span className="relative inline-flex">
        <Icon aria-hidden="true" className="size-5" />
        {after && <span className="absolute -top-2 left-3.5">{after}</span>}
      </span>
      <span lang="en">{label}</span>
    </>
  );
}

/**
 * The phone's bottom navigation (spec visual-design-system 手機底部導覽列): NAV_ITEMS as they are (Games, Party,
 * Community, Shop, Member, the header's order) fixed at the bottom below 768px; home is the header's brand. Each
 * group opens its links in a native popover above its own tab (no JavaScript needed; two `auto` popovers close each
 * other). Space for the bar comes from `--tab-bar-space` in globals.css, which the body and the other floating
 * controls add.
 */
export function MobileTabBar({
  memberIceCreams = 0,
  newsUnread = 0,
}: {
  memberIceCreams?: number;
  newsUnread?: number;
}) {
  const pathname = usePathname() ?? "/";
  const counts: Record<NavCount, number> = { iceCreams: memberIceCreams, news: newsUnread };
  const countOf = (item: NavLink) => (item.count ? counts[item.count] : 0);
  // Choosing a link navigates without a reload, so the popover is closed by hand.
  const closeOnLink = (event: MouseEvent<HTMLUListElement>) => {
    if ((event.target as HTMLElement).closest("a")) event.currentTarget.hidePopover?.();
  };

  return (
    <nav aria-label="快捷導覽" className="tab-bar fixed inset-x-0 bottom-0 z-40 md:hidden">
      <ul className="grid grid-cols-5">
        {NAV_ITEMS.map((item) => {
          if (item.kind === "link") {
            const current = isNavLinkCurrent(pathname, item);
            const count = countOf(item);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={current ? "page" : undefined}
                  data-current={current || undefined}
                  className={TAB_CLASSES}
                >
                  <TabFace
                    icon={item.icon}
                    label={item.label}
                    after={item.count ? <PendingCount count={count} unit={COUNT_UNIT[item.count]} /> : undefined}
                  />
                </Link>
              </li>
            );
          }
          const menuId = `tab-bar-${item.id}-menu`;
          const current = item.items.some((link) => isNavLinkCurrent(pathname, link));
          const counted = item.items.find((link) => link.count);
          const total = item.items.reduce((sum, link) => sum + countOf(link), 0);
          return (
            <li key={item.id}>
              <button
                type="button"
                popoverTarget={menuId}
                style={{ anchorName: `--tab-bar-${item.id}` } as CSSProperties}
                data-current={current || undefined}
                className={cn(TAB_CLASSES, "cursor-pointer")}
              >
                <TabFace
                  icon={item.icon}
                  label={item.label}
                  after={counted?.count ? <PendingCount count={total} unit={COUNT_UNIT[counted.count]} /> : undefined}
                />
              </button>
              <ul
                id={menuId}
                popover="auto"
                className="tab-bar-menu"
                style={{ positionAnchor: `--tab-bar-${item.id}` } as CSSProperties}
                onClick={closeOnLink}
              >
                {item.items.map((link) => {
                  const linkCurrent = isNavLinkCurrent(pathname, link);
                  return (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        aria-current={linkCurrent ? "page" : undefined}
                        className="flex min-h-11 items-center gap-3 text-body text-ink-secondary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none aria-[current=page]:text-ink"
                      >
                        <link.icon aria-hidden="true" className="size-5 shrink-0" />
                        <span lang="en">{link.label}</span>
                        {link.count && <PendingCount count={countOf(link)} unit={COUNT_UNIT[link.count]} />}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
