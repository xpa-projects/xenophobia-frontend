"use client";

import { type CSSProperties, useEffect, useRef } from "react";
import { DrawPartPicture } from "@/components/draws/draw-part-picture";
import { SupplyCrate } from "@/components/draws/supply-crate";
import { cn } from "@/lib/utils";
import type { DrawPool, DrawResult } from "@/types/avatar-draw";
import { RARITY_ORDER, rarityOf } from "@/utils/avatar-draws";
import { themeOf } from "@/utils/draw-themes";

/** The whole reveal, waiting included (spec avatar-draws 抽取演出: at most 2 s, 4 s for several). */
export const REVEAL_MS = { single: 1800, multi: 3500 } as const;

/**
 * The container of the pool's theme opening on what was drawn (spec avatar-draws 抽取演出): a picture of a
 * result that already stands, over the page while it plays. A timer ends it, not the animation; the
 * button and Esc end it at once. The panel mounts it only when motion is welcome.
 */
export function SupplyReveal({ results, pool, onDone }: { results: DrawResult[]; pool: DrawPool; onDone: () => void }) {
  const skip = useRef<HTMLButtonElement>(null);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  const several = results.length > 1;
  useEffect(() => {
    skip.current?.focus();
    const timer = window.setTimeout(() => done.current(), several ? REVEAL_MS.multi : REVEAL_MS.single);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") done.current();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("keydown", onKey);
    };
  }, [several]);

  const best = results
    .map(({ part }) => part.rarity)
    .reduce((top, rarity) => (RARITY_ORDER.indexOf(rarity) > RARITY_ORDER.indexOf(top) ? rarity : top));
  return (
    <div
      data-supply-reveal={themeOf(pool.theme)}
      className="supply-reveal fixed inset-0 z-50 flex flex-col items-center justify-center gap-8 bg-background px-gutter"
    >
      <div aria-hidden="true" className={cn("relative size-72 md:size-96", rarityOf(best).text)}>
        <span className="supply-light absolute inset-0" />
        <SupplyCrate theme={pool.theme} className="absolute inset-0 m-auto size-3/4" />
        <div className={cn("absolute inset-0 grid place-items-center gap-1", several && "grid-cols-4 content-center")}>
          {results.map(({ part }, index) => (
            <span
              key={part.id}
              className={cn("supply-part relative", rarityOf(part.rarity).text)}
              style={{ "--reveal-order": index } as CSSProperties}
            >
              <DrawPartPicture
                part={part}
                canvas={pool.canvas}
                className={cn(
                  "rounded-sm border bg-surface",
                  rarityOf(part.rarity).border,
                  several ? "size-16 md:size-20" : "size-48",
                )}
              />
            </span>
          ))}
        </div>
      </div>
      <button
        ref={skip}
        type="button"
        onClick={onDone}
        className="inline-flex min-h-11 cursor-pointer items-center rounded-sm border border-line-strong bg-surface px-5 py-2 text-body text-ink hover:border-signal focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        跳過
      </button>
    </div>
  );
}
