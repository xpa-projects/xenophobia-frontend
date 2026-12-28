import { Trophy } from "lucide-react";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import { frameRow } from "@/components/cosmetics/frame";
import { MemberTitleTag } from "@/components/cosmetics/member-title-tag";
import { FaceThumb } from "@/components/identity/face-thumb";
import { PlayerCardTrigger } from "@/components/identity/player-card";
import { MEDALS } from "@/components/legends/medals";
import { cn } from "@/lib/utils";
import type { DriverLooks } from "@/types/race-driver";
import { hasPlayerCard } from "@/utils/player-card";

/**
 * Driver rows (spec race-driver-display): every Assetto Corsa list with one driver a line (sign-ups,
 * session results, 未出賽, lap boards, championship standings). One list item per driver: place (in
 * ranked lists), the face thumbnail (spec 車手列的臉部小圖: the `ac` identity's face, wearing the
 * equipped helmet; the person outline for a non-member or an older backend), nickname and title, then the
 * page's own values. A member's frame wraps the whole row (frameRow(), as in the scrim room).
 *
 * The layout follows the list's own width (a container query, so results folded into a narrow column
 * lay out right): from 42rem one line under one aria-hidden header row (none for a list without
 * values); narrower, two lines, the values on the second from the nickname's left edge, split by 「・」.
 * Every value carries its column's name: sr-only on the wide layout, visible before numbers on the
 * narrow one (no header there), so a row read on its own says what each number is.
 *
 * Host actions (spec race-events「指定與代報名的操作畫面」): with `withActions` on the list and `actions` on a
 * row, the frame wraps only the row's content and the buttons sit outside it, a column of their own from 42rem
 * (header, list and rows share it through subgrid, so frames stay even and the header still lines up with the
 * content), under the frame on narrower lists. The 16px gap clears the 12px ring and flame frames reach out.
 */

export type DriverColumn = {
  key: string;
  /** The header text, also each value's sr-only name. */
  label: string;
  /** A CSS grid track for the wide layout, e.g. "6rem" or "minmax(0,1fr)". */
  width: string;
  /** Right-aligned values (times, laps, points). */
  numeric?: boolean;
};

const PLACE_TRACK = "3.5rem";
const FACE_TRACK = "1.75rem";
const NAME_TRACK = "minmax(0,1.6fr)";

function listStyle(columns: DriverColumn[], ranked: boolean): CSSProperties {
  const lead = ranked ? [PLACE_TRACK, FACE_TRACK, NAME_TRACK] : [FACE_TRACK, NAME_TRACK];
  return {
    "--driver-cols": [...lead, ...columns.map((column) => column.width)].join(" "),
    "--driver-cols-narrow": (ranked ? ["auto", FACE_TRACK, "minmax(0,1fr)"] : [FACE_TRACK, "minmax(0,1fr)"]).join(" "),
  } as CSSProperties;
}

/** The row grid: two lines narrow, the list's own tracks from 42rem. */
const ROW_GRID = "grid grid-cols-(--driver-cols-narrow) items-center gap-x-3 gap-y-1 @2xl:grid-cols-(--driver-cols)";

/** With actions, from 42rem: the content (frame) and the buttons, shared by header, list and rows. */
const ACTIONS_GRID = "@2xl:grid @2xl:grid-cols-[minmax(0,1fr)_auto] @2xl:gap-x-4";
const ACTIONS_SUBGRID = "@2xl:col-span-2 @2xl:grid @2xl:grid-cols-subgrid";

/**
 * A list of driver rows: `<ol>` when `ranked` (places), else `<ul>`. `label` names the list for
 * assistive tech; the header row above it is only for sighted readers. `withActions` makes room for
 * each row's `actions` outside its frame.
 */
export function DriverList({
  label,
  columns,
  ranked,
  withActions = false,
  children,
  className,
}: {
  label: string;
  columns: DriverColumn[];
  ranked: boolean;
  withActions?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const List = ranked ? "ol" : "ul";
  const headerCells = (
    <>
      {ranked && <span>名次</span>}
      <span />
      <span>車手</span>
      {columns.map((column) => (
        <span key={column.key} className={cn(column.numeric && "text-right")}>
          {column.label}
        </span>
      ))}
    </>
  );
  const list = (
    <List aria-label={label} className={withActions ? ACTIONS_SUBGRID : undefined}>
      {children}
    </List>
  );
  return (
    <div className={cn("@container", className)} style={listStyle(columns, ranked)} data-driver-list>
      {withActions ? (
        <div className={ACTIONS_GRID}>
          {columns.length > 0 && (
            <div
              aria-hidden="true"
              data-driver-header
              className={cn("hidden border-b border-line pb-2 text-caption text-ink-muted", ACTIONS_SUBGRID)}
            >
              <div className={cn(ROW_GRID, "px-2")}>{headerCells}</div>
              <span data-driver-header-actions />
            </div>
          )}
          {list}
        </div>
      ) : (
        <>
          {columns.length > 0 && (
            <div
              aria-hidden="true"
              data-driver-header
              className={cn(ROW_GRID, "hidden border-b border-line px-2 pb-2 text-caption text-ink-muted @2xl:grid")}
            >
              {headerCells}
            </div>
          )}
          {list}
        </>
      )}
    </div>
  );
}

export type DriverCell = { column: DriverColumn; value: ReactNode };

/**
 * One driver. `place` is shown in ranked lists (null = no place, e.g. a timed line with only cut laps;
 * `placeText` replaces it, e.g. DSQ). `name` is the nickname (text or a link); `under` sits below it
 * (penalties). `nickname` is the same name as plain text. A member's face opens their player card (spec
 * player-card); a non-member's is decoration only.
 */
export function DriverRow({
  looks,
  nickname,
  name = nickname,
  cells,
  ranked = false,
  place = null,
  placeText,
  under,
  actions,
  lineKey,
}: {
  looks: DriverLooks;
  nickname: string;
  /** Set when the name is more than the nickname's text, e.g. a link. */
  name?: ReactNode;
  cells: DriverCell[];
  ranked?: boolean;
  place?: number | null;
  placeText?: string;
  under?: ReactNode;
  /** The host's buttons, outside the frame; the list needs `withActions`. */
  actions?: ReactNode;
  /** A live line's stable handle (spec race-live-timing), marked on the row so focus can find the driver again. */
  lineKey?: string;
}) {
  const medal = place !== null ? MEDALS[place] : undefined;
  const content = (
    <>
      {ranked && (
        <span data-driver-place className="inline-flex items-center gap-1.5 font-mono tabular-nums">
          {medal && !placeText && <Trophy aria-hidden="true" className={cn("size-4 shrink-0", medal.text)} />}
          <span className="sr-only">名次 </span>
          {placeText ?? (place !== null ? place : "—")}
        </span>
      )}
      <span data-driver-face className="flex size-7 items-center justify-center">
        {hasPlayerCard(looks.identity) ? (
          <PlayerCardTrigger identity={looks.identity}>
            <FaceThumb src={looks.identity.faceUrl} size={28} className="size-6 md:size-7" />
          </PlayerCardTrigger>
        ) : (
          <FaceThumb src={looks.identity.faceUrl} size={28} className="size-6 md:size-7" />
        )}
      </span>
      <span className="flex min-w-0 flex-col gap-1">
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <span className="min-w-0 [overflow-wrap:anywhere]">{name}</span>
          {looks.identity.memberTitle && <MemberTitleTag look={looks.identity.memberTitle} />}
        </span>
        {under}
      </span>
      {cells.length > 0 && (
        <span
          data-driver-values
          className={cn(
            "flex flex-wrap items-baseline gap-x-1 text-caption text-ink-secondary @2xl:contents @2xl:text-body @2xl:text-ink",
            ranked ? "col-start-3 col-end-[-1]" : "col-start-2 col-end-[-1]",
          )}
        >
          {cells.map(({ column, value }, index) => (
            <Fragment key={column.key}>
              {index > 0 && (
                <span aria-hidden="true" className="text-ink-muted @2xl:hidden">
                  ・
                </span>
              )}
              <span data-driver-value={column.key} className={cn(column.numeric && "tabular-nums @2xl:text-right")}>
                {/* Numbers need their name on the narrow layout, where the header row is hidden. */}
                <span className={column.numeric ? "mr-1 text-ink-muted @2xl:sr-only" : "sr-only"}>{column.label} </span>
                {value}
              </span>
            </Fragment>
          ))}
        </span>
      )}
    </>
  );
  if (actions === undefined) {
    return (
      <li
        {...frameRow(looks.identity.frame, cn(ROW_GRID, "border-b border-line-subtle px-2 py-3 text-body"))}
        data-line-key={lineKey}
      >
        {content}
      </li>
    );
  }
  return (
    <li
      data-driver-row-actions
      data-line-key={lineKey}
      className={cn(
        "flex flex-col gap-4 border-b border-line-subtle pb-3 @2xl:items-center @2xl:pb-0",
        ACTIONS_SUBGRID,
      )}
    >
      <div {...frameRow(looks.identity.frame, cn(ROW_GRID, "px-2 py-3 text-body"))}>{content}</div>
      <div data-driver-actions className="flex flex-wrap items-start justify-end gap-2">
        {actions}
      </div>
    </li>
  );
}
