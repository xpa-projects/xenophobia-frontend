import { CalendarClock, Check, CircleSlash } from "lucide-react";
import type { ReactNode } from "react";
import { IceCreamIcon } from "@/components/brand/ice-cream-icon";
import { MetaLabel } from "@/components/brand/meta-label";
import { Heading } from "@/components/brand/typography";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type ProductCardProps = {
  /** Id of the product name, which names the card. */
  id: string;
  name: string;
  /** 「免費」, 「3 點」… */
  price: string;
  /** Conditions under the price (each limit or date). */
  terms: string[];
  /** Claim button, 「已兌換」, a sign-in or a go-and-create link. */
  action: ReactNode;
  /** The product picture (an aria-hidden icon); the ice cream icon when left out. */
  picture?: ReactNode;
  /** A coloured label on the picture, such as 「期間限定」 or 「限量 20 份」 (text, never colour alone). */
  tag?: string;
  /** A limited item's copies: what is left of the limit, shown as a meter under the price. */
  stock?: { remaining: number; limit: number };
  /** Every copy is sold: the picture dims and carries 已售完. */
  soldOut?: boolean;
  /** Under the terms, such as a cosmetic's 「N 種配色」 line. */
  extra?: ReactNode;
  /**
   * Over the picture's bottom-right corner (above a stock meter), such as a cosmetic's palette
   * swatches. The picture area becomes a `.pick-scope`, so swatch radios here can switch panels in
   * `picture`.
   */
  pictureOverlay?: ReactNode;
  /**
   * On phones (below `sm`) one compact row instead of a picture card: icon, then tag, name, terms and
   * action, with the price on the right. Put it in a `dense` ProductGrid. From `sm` up nothing changes.
   */
  dense?: boolean;
  /** Claimed: marks the card so the 賺點數 view can fold it away (`.task-shelf`). */
  done?: boolean;
  /** An upgrade level's name (RESTRICTED…), written above the name on phones, where the tabs say I, II, III. */
  levelLabel?: string;
};

/**
 * 「剩 3 / 20 份」 in large figures with a thin bar of what is left. The text is what assistive tech
 * reads; the bar is decoration (aria-hidden), so colour is never the only signal.
 */
function StockMeter({ remaining, limit }: { remaining: number; limit: number }) {
  const left = Math.max(0, Math.min(remaining, limit));
  const percent = limit > 0 ? Math.round((left / limit) * 100) : 0;
  return (
    <div className="flex flex-col gap-1.5" data-stock-meter>
      <p className="flex items-baseline justify-between gap-3 text-caption text-ink-secondary">
        <span>剩餘</span>
        <span className="font-mono tabular-nums">
          <span className={cn("text-lead", left === 0 ? "text-ink-muted" : "text-ink")}>{left}</span> / {limit} 份
        </span>
      </p>
      <span aria-hidden="true" className="block h-1 w-full overflow-hidden rounded-sm bg-line">
        <span className="block h-full bg-signal" style={{ width: `${percent}%` }} />
      </span>
    </div>
  );
}

/**
 * One product on the shop shelf: the product picture (and an optional coloured tag such as 期間限定
 * or 限量, and for limited items a stock meter along its bottom edge) on top, then name, price, terms
 * and the action. A sold-out item keeps its place with a dimmed picture and 已售完 in place of its
 * action. Cards sit on the grid's rows through subgrid (see ProductGrid), so the line under the
 * picture and the line above the action are at the same height on every card of a row. Every width uses
 * the same markup, rearranged by CSS only, so there is one form, one id and one reading order.
 */
export function ProductCard(props: ProductCardProps) {
  return (
    <li
      aria-labelledby={props.id}
      data-sold-out={props.soldOut || undefined}
      data-done={props.done || undefined}
      className={cn(PRODUCT_CARD_CLASSES, props.dense && DENSE_CARD_CLASSES)}
    >
      <ProductCardBody {...props} />
    </li>
  );
}

/**
 * The card frame, shared by ProductCard and the upgrade card: four rows of ProductGrid's subgrid
 * (upgrade tabs, picture, text, action; a plain card's picture takes the first two).
 */
export const PRODUCT_CARD_CLASSES =
  "row-span-4 mb-4 grid max-sm:grid-cols-1 grid-rows-subgrid gap-0 overflow-hidden rounded-sm border border-line bg-surface transition-colors hover:border-line-strong";

/** A dense card on phones: an icon column and a text column, on rows of its own (tag, text, action). */
const DENSE_CARD_CLASSES =
  "max-sm:row-span-1 max-sm:mb-2 max-sm:grid-cols-[auto_minmax(0,1fr)] max-sm:grid-rows-[auto_auto_auto] max-sm:gap-x-4 max-sm:p-4";

/**
 * A card's picture, name, price, terms and action (one level of an upgrade card, or a whole card),
 * as three rows of the card's subgrid. `underTabs` (an upgrade card's level) leaves the first row to
 * the level tabs; otherwise the picture takes it too.
 */
export function ProductCardBody({
  id,
  name,
  price,
  terms,
  action,
  picture,
  tag,
  stock,
  soldOut = false,
  extra,
  pictureOverlay,
  dense = false,
  levelLabel,
  underTabs = false,
}: ProductCardProps & { underTabs?: boolean }) {
  return (
    <>
      <div
        className={cn(
          // min-w-0: a grid item, which would otherwise grow to its content's width and take the swatches
          // anchored to its right edge out of the card (a long title with palettes).
          "relative flex min-h-44 min-w-0 items-center justify-center border-b border-line-subtle bg-surface-elevated px-4 py-8 text-ink-secondary",
          !underTabs && "row-span-2",
          stock && "pb-16",
          pictureOverlay !== undefined && "pick-scope px-14",
          dense
            ? // The icon and the tag become items of the card's own two-column grid.
              "max-sm:contents"
            : "max-sm:min-h-32 max-sm:flex-col max-sm:gap-4 max-sm:px-2 max-sm:py-6",
          !dense && stock && "max-sm:pb-16",
          // Clear of the tag: two cards a row leave no room beside it.
          !dense && tag && "max-sm:pt-12",
        )}
      >
        <div
          className={cn(
            "flex max-w-full min-w-0 scale-110 items-center justify-center",
            soldOut && "opacity-40 grayscale",
            dense
              ? "max-sm:col-start-1 max-sm:row-span-3 max-sm:row-start-1 max-sm:scale-100 max-sm:self-start max-sm:text-ink-secondary max-sm:[&_svg]:size-8"
              : // A title's own text wraps rather than being cut, at every width: here it is the product.
                "max-sm:scale-100 [&_[data-member-title]]:leading-tight [&_[data-member-title]_.truncate]:whitespace-normal max-[374px]:[&_[data-frame-label=on]]:min-w-28",
          )}
        >
          {picture ?? <IceCreamIcon className="size-14" />}
        </div>
        {tag && (
          <Badge
            className={cn(
              "absolute top-3 left-3",
              dense && "max-sm:static max-sm:col-start-2 max-sm:row-start-1 max-sm:mb-1.5 max-sm:justify-self-start",
            )}
          >
            {tag}
          </Badge>
        )}
        {pictureOverlay !== undefined && (
          <div
            className={cn(
              "absolute right-3 bottom-3 flex flex-col items-end gap-2 max-sm:static max-sm:items-center",
              stock && "bottom-16",
            )}
          >
            {pictureOverlay}
          </div>
        )}
        {stock && (
          <div className="absolute inset-x-4 bottom-3">
            <StockMeter {...stock} />
          </div>
        )}
      </div>
      <div
        className={cn(
          "flex flex-col gap-1 p-4 pb-3",
          dense ? "max-sm:col-start-2 max-sm:row-start-2 max-sm:p-0" : "max-sm:p-3",
        )}
      >
        {levelLabel && (
          <span lang="en" className="font-mono text-meta tracking-wide text-ink-muted sm:hidden">
            {levelLabel}
          </span>
        )}
        <div
          className={cn(
            "flex items-baseline justify-between gap-3",
            !dense && "max-sm:flex-col max-sm:items-start max-sm:gap-0.5",
          )}
        >
          <span id={id} className="text-lead text-ink">
            {name}
          </span>
          <span className={cn("shrink-0 font-mono text-lead tabular-nums", soldOut ? "text-ink-muted" : "text-signal")}>
            {price}
          </span>
        </div>
        <MetaLabel>{terms.join("・")}</MetaLabel>
        {extra}
      </div>
      <div
        className={cn(
          "mx-4 mb-4 border-t border-line-subtle pt-3",
          dense
            ? "max-sm:col-start-2 max-sm:row-start-3 max-sm:mx-0 max-sm:mt-2 max-sm:mb-0 max-sm:border-t-0 max-sm:pt-0"
            : // One size down for links and settled states, so 「登入會員後即可購買」 fits half a phone's width.
              "max-sm:mx-3 max-sm:mb-3 max-sm:[&>a]:text-caption max-sm:[&>span]:text-caption",
        )}
      >
        {action}
      </div>
    </>
  );
}

/**
 * A card's settled state in place of its button: done (已擁有, 已兌換, 已領取) with a check, or
 * 已售完 with a slashed circle. The word carries the meaning; the icon is decoration.
 */
export function ShelfStatus({ kind, children }: { kind: "done" | "soldOut" | "upcoming"; children: ReactNode }) {
  const Icon = kind === "done" ? Check : kind === "upcoming" ? CalendarClock : CircleSlash;
  return (
    <span className="inline-flex items-center gap-2 text-body text-ink-secondary">
      <Icon aria-hidden="true" className={cn("size-4", kind === "done" ? "text-signal" : "text-ink-muted")} />
      {children}
    </span>
  );
}

/**
 * A grid of product cards named by a heading: two cards per row on phones (one when `dense`, for
 * dense cards), up to four side by side on wide screens. Each card spans four rows and lays its parts on them with subgrid, so cards in a
 * row share the rows' heights; the space between card rows is the cards' bottom margin, since a
 * row gap would also open inside every card.
 */
export function ProductGrid({
  labelledBy,
  dense = false,
  children,
}: {
  labelledBy: string;
  dense?: boolean;
  children: ReactNode;
}) {
  return (
    <ul
      aria-labelledby={labelledBy}
      className={cn(
        "mt-6 grid gap-x-3 gap-y-0 sm:grid-cols-2 sm:gap-x-4 lg:grid-cols-3 xl:grid-cols-4",
        dense ? "grid-cols-1" : "grid-cols-2",
      )}
    >
      {children}
    </ul>
  );
}

/**
 * One shelf of the shop under its own heading, which names the list. With `grid={false}` the shelf
 * holds its own content (the cosmetics' tabs and sections) instead of one grid of cards; `dense` is
 * the grid's (one compact row per item on phones).
 */
export function ProductShelf({
  id,
  title,
  grid = true,
  dense,
  children,
}: {
  id: string;
  title: string;
  grid?: boolean;
  dense?: boolean;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col">
      <Heading level={2} id={id}>
        {title}
      </Heading>
      {grid ? (
        <ProductGrid labelledBy={id} dense={dense}>
          {children}
        </ProductGrid>
      ) : (
        children
      )}
    </section>
  );
}
