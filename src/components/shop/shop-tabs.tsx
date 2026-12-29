import { Coins, PackageOpen, Shirt, Store } from "lucide-react";
import Link from "next/link";
import { IceCreamIcon } from "@/components/brand/ice-cream-icon";
import { Container } from "@/components/brand/container";
import { cn } from "@/lib/utils";
import { type ShopView, shopViewHref } from "@/utils/shop-views";

const TABS = [
  { key: "home", label: "首頁", href: shopViewHref("home"), icon: Store },
  { key: "draws", label: "外觀補給", href: "/shop/draws", icon: PackageOpen },
  { key: "looks", label: "外觀", href: shopViewHref("looks"), icon: Shirt },
  { key: "ice-creams", label: "冰炫風", href: shopViewHref("ice-creams"), icon: IceCreamIcon },
  { key: "earn", label: "賺點數", href: shopViewHref("earn"), icon: Coins },
] as const;

/**
 * The shop's tabs (spec point-shop 商店分頁), on /shop and /shop/draws: links, so they work without
 * JavaScript. They stay at the top of the screen while the page scrolls (`.shop-tabs` in globals.css,
 * which also keeps anchors and focused elements clear of them), so put them straight inside <main>;
 * on phones the row scrolls sideways by itself.
 */
export function ShopTabs({ current }: { current: ShopView | "draws" }) {
  return (
    <div className="shop-tabs sticky top-0 z-30 border-b border-line bg-background">
      <Container>
        <nav aria-label="商店分頁" className="relative -mb-px overflow-x-auto">
          <ul className="flex min-w-max gap-x-6 sm:gap-x-8">
            {TABS.map(({ key, label, href, icon: Icon }) => (
              <li key={key}>
                <Link
                  href={href}
                  aria-current={key === current ? "page" : undefined}
                  className={cn(
                    "inline-flex h-12 items-center gap-2 border-b-2 text-body whitespace-nowrap",
                    "focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-inset",
                    key === current
                      ? "border-signal font-medium text-ink"
                      : "border-transparent text-ink-secondary hover:border-line-strong hover:text-ink",
                  )}
                >
                  <Icon aria-hidden="true" className="size-4 shrink-0 max-sm:hidden" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </Container>
    </div>
  );
}
