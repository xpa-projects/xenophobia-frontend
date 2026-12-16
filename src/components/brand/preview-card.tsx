"use client";

import { useId, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { isPopoverOpen } from "@/lib/popover";
import { cn } from "@/lib/utils";

/** Fine pointers (a mouse) also open a card on hover; touch and keyboards use the button. */
const HOVER_QUERY = "(hover: hover) and (pointer: fine)";

function subscribeHover(onChange: () => void) {
  const query = window.matchMedia?.(HOVER_QUERY);
  query?.addEventListener?.("change", onChange);
  return () => query?.removeEventListener?.("change", onChange);
}
const hoverNow = () => window.matchMedia?.(HOVER_QUERY)?.matches ?? false;
const hoverOnServer = () => false;

/**
 * A small picture that opens a card with a closer look (the scrim room's ice creams, Assetto Corsa
 * helmets): a button over a native popover (`.preview-card`, anchored above it). Clicking, tapping
 * or Enter opens it without JavaScript and Esc closes it; after hydration a mouse also opens it on
 * hover and closes it on leaving. `label` names both the button and the card. Ids come from useId(),
 * so the same thing may appear any number of times on a page.
 */
export function PreviewCard({
  label,
  trigger,
  children,
  className,
}: {
  label: string;
  /** The small picture inside the button; decorative, the label names it. */
  trigger: ReactNode;
  children: ReactNode;
  /** Size and colours of the button. */
  className?: string;
}) {
  const id = `preview-${useId()}`;
  const anchor = `--${id}`;
  const hover = useSyncExternalStore(subscribeHover, hoverNow, hoverOnServer);

  function toggle(show: boolean) {
    const card = document.getElementById(id);
    if (!card) return;
    const open = isPopoverOpen(card);
    if (show && !open) card.showPopover();
    if (!show && open) card.hidePopover();
  }

  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        aria-label={label}
        style={{ anchorName: anchor } as CSSProperties}
        onPointerEnter={hover ? () => toggle(true) : undefined}
        onPointerLeave={hover ? () => toggle(false) : undefined}
        className={cn(
          "inline-flex cursor-pointer items-center justify-center rounded-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
          className,
        )}
      >
        {trigger}
      </button>
      <div
        id={id}
        popover="auto"
        role="dialog"
        aria-label={label}
        style={{ positionAnchor: anchor } as CSSProperties}
        className="preview-card"
      >
        {children}
      </div>
    </>
  );
}
