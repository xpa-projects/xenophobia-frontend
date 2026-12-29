"use client";

import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { Pause, Play, Shuffle } from "lucide-react";
import { useHydrated } from "@/hooks/use-hydrated";
import { driftPaused, onDriftSetting, setDriftPaused } from "@/lib/wall-drift-setting";
import { cn } from "@/lib/utils";
import { Bathtub } from "./bathtub";
import { BubbleController } from "./bubble-controller";
import { BUBBLES_PER_GROUP, type BubbleSize, groupCount } from "./bubble-layout";

export type StageBubble = {
  id: string;
  size: BubbleSize;
  /** How it is lit: how new a message is, or what became of a wish. */
  tone: "new" | "recent" | "older" | "adopted" | "done";
  /** The link, rendered on the server. */
  content: ReactNode;
};

const REDUCED = "(prefers-reduced-motion: reduce)";
const NARROW = "(max-width: 767.98px)";

function onReducedMotion(listener: () => void): () => void {
  const query = window.matchMedia?.(REDUCED);
  query?.addEventListener("change", listener);
  return () => query?.removeEventListener("change", listener);
}

const reducedNow = () => window.matchMedia?.(REDUCED)?.matches ?? false;

/**
 * The floating bubbles (spec member-wall-bubbles). The list is complete in the server HTML, in rows and in the
 * backend's order; after hydration `BubbleController` moves it. `children` is the panel of the message that is
 * open (`focusId`), beside the stage on wide screens and under it otherwise.
 */
export function BubbleStage({
  label,
  bubbles,
  units,
  page,
  pages,
  nextHref,
  focusId,
  children,
}: {
  label: string;
  bubbles: StageBubble[];
  /** From `bubbleUnits()`. */
  units: Record<string, string>;
  page: number;
  pages: number;
  /** The next page, or the first after the last. */
  nextHref: string;
  focusId: string | null;
  children?: ReactNode;
}) {
  const list = useRef<HTMLUListElement>(null);
  const controller = useRef<BubbleController | null>(null);
  const hydrated = useHydrated();
  const reduced = useSyncExternalStore(onReducedMotion, reducedNow, () => false);
  const paused = useSyncExternalStore(onDriftSetting, driftPaused, () => false);
  /** The device could not keep up; pressing 繼續漂浮 tries again. */
  const [tired, setTired] = useState(false);
  const floating = !reduced && !paused && !tired;

  const groups = groupCount(bubbles.length);
  const [shown, setShown] = useState({ page, group: 0 });
  const group = shown.page === page ? Math.min(shown.group, groups - 1) : 0;

  useLayoutEffect(() => {
    if (!list.current) return;
    const created = new BubbleController(list.current, () => setTired(true));
    controller.current = created;
    return () => {
      created.destroy();
      controller.current = null;
    };
  }, []);

  // After every render from the server and every other ten: the rows may have changed.
  useLayoutEffect(() => controller.current?.measure(), [bubbles, group]);

  useLayoutEffect(() => {
    controller.current?.setMotion({ drift: floating, glide: !reduced, focusId });
  }, [floating, reduced, focusId]);

  useReturnFocus(list, focusId);

  const toggle = () => {
    setTired(false);
    setDriftPaused(floating);
  };

  const nextGroup = (event: React.MouseEvent) => {
    if (!window.matchMedia?.(NARROW)?.matches) return;
    if (group + 1 < groups) {
      event.preventDefault();
      setShown({ page, group: group + 1 });
    } else if (pages === 1) {
      event.preventDefault();
      setShown({ page, group: 0 });
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="bubble-area relative" style={units as CSSProperties} data-focused={focusId ? "" : undefined}>
        <div className={cn("bubble-stage", bubbles.length <= BUBBLES_PER_GROUP && "bubble-stage-low")}>
          <Bathtub />
          <ul ref={list} aria-label={label} tabIndex={-1} data-group={group} className="bubble-list outline-none">
            {bubbles.map(({ id, size, tone, content }, index) => (
              <li
                key={id}
                data-bubble={id}
                data-size={size}
                data-tone={tone}
                data-in-group={Math.floor(index / BUBBLES_PER_GROUP)}
                data-open={id === focusId ? "" : undefined}
                className="bubble"
              >
                {content}
              </li>
            ))}
          </ul>
        </div>
        {children}
      </div>
      {/* Without JavaScript nothing can hide the other groups or keep the crowd in: rows, as high as they get. */}
      <noscript>
        <style>{NO_SCRIPT_STYLE}</style>
      </noscript>
      <div className="flex min-h-10 flex-wrap items-center gap-x-6 gap-y-3">
        {(pages > 1 || groups > 1) && (
          <Link
            href={nextHref}
            scroll={false}
            prefetch={false}
            onClick={nextGroup}
            className={cn(CONTROL, pages === 1 && "bubble-next-group")}
          >
            <Shuffle aria-hidden="true" className="size-4" />
            換一批
          </Link>
        )}
        {hydrated && !reduced && (
          <button type="button" onClick={toggle} className={CONTROL}>
            {floating ? (
              <Pause aria-hidden="true" className="size-4" />
            ) : (
              <Play aria-hidden="true" className="size-4" />
            )}
            {floating ? "暫停漂浮" : "繼續漂浮"}
          </button>
        )}
        <p role="status" className="sr-only">
          {group > 0 ? `這一頁的第 ${group + 1} 批` : ""}
        </p>
      </div>
    </div>
  );
}

const CONTROL =
  "inline-flex cursor-pointer items-center gap-2 rounded-sm border border-line-strong px-4 py-2 text-body text-ink-secondary transition-colors hover:border-signal hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";

const NO_SCRIPT_STYLE = `
.bubble-stage { height: auto; container-type: inline-size; overflow: visible; }
.bubble-list { height: auto; padding-block: 1rem; }
.bubble-list > .bubble { display: block !important; }
.bubble-next-group { display: none; }
`;

/** Closing the panel gives the keyboard back to the bubble it came from, or to the wall when it is not there. */
function useReturnFocus(list: React.RefObject<HTMLUListElement | null>, focusId: string | null) {
  const last = useRef(focusId);
  useEffect(() => {
    const closed = last.current;
    last.current = focusId;
    if (!closed || focusId) return;
    const link = list.current?.querySelector<HTMLElement>(`[data-bubble="${CSS.escape(closed)}"] a`);
    link?.focus();
    if (document.activeElement !== link) list.current?.focus();
  }, [focusId, list]);
}
