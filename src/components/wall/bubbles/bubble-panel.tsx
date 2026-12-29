"use client";

import { type ReactNode, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";

const BESIDE = "(min-width: 1024px)";

function popoverIsOpen(): boolean {
  try {
    return document.querySelector(":popover-open") !== null;
  } catch {
    return false;
  }
}

/**
 * The open message beside its bubble (spec member-wall-bubbles 「聚焦一則留言」). Give it the message as `key`:
 * it takes the focus once when it opens. Closing (the link, Esc) replaces the address, so the browser's back
 * never opens it again.
 */
export function BubblePanel({
  labelledBy,
  closeHref,
  children,
}: {
  labelledBy: string;
  closeHref: string;
  children: ReactNode;
}) {
  const panel = useRef<HTMLElement>(null);
  const router = useRouter();

  useEffect(() => {
    const beside = window.matchMedia?.(BESIDE)?.matches ?? false;
    panel.current?.focus({ preventScroll: true });
    // Under the stage it would open out of sight.
    if (!beside) panel.current?.scrollIntoView?.({ block: "start" });
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // A dialog or menu that is open takes the Esc for itself.
      if (event.key !== "Escape" || event.defaultPrevented || event.isComposing || popoverIsOpen()) return;
      router.replace(closeHref, { scroll: false });
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [router, closeHref]);

  return (
    <section
      ref={panel}
      id="wall-focus"
      aria-labelledby={labelledBy}
      tabIndex={-1}
      data-bubble-panel
      className="bubble-panel"
    >
      <div className="flex justify-end">
        <Link
          href={closeHref}
          replace
          scroll={false}
          prefetch={false}
          className="inline-flex items-center gap-2 rounded-sm px-2 py-1 text-caption text-ink-secondary hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <X aria-hidden="true" className="size-4" />
          關閉
        </Link>
      </div>
      {children}
    </section>
  );
}
