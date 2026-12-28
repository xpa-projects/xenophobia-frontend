"use client";

import { Hourglass, Swords, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useHydrated } from "@/hooks/use-hydrated";
import { cn } from "@/lib/utils";
import type { QueueStatus } from "@/types/queue";
import { formatTaipeiMonthDayTime } from "@/utils/datetime";
import { alertPop } from "./pop-alert";

/** How often the notice asks for the member's queue state. */
export const INDICATOR_REFRESH_MS = 5000;
export const QUEUE_PATH = "/games/cs2/queue";
const STATUS_URL = "/games/cs2/queue/status";

/**
 * Pops already announced in this page session: the layout re-renders the notice after an action
 * (remounting it), and the same pop must not beep twice.
 */
const announced = new Set<string>();

/** Test hook: forget the pops announced so far. */
export function resetAnnouncedPops(): void {
  announced.clear();
}

/**
 * The floating queue notice on every page but the queue page (spec scrim-matchmaking 排隊狀態提示):
 * queued with the time waited, a pop with the seconds left, or the queue match. The layout renders
 * it from the backend's state, so it shows without JavaScript; after hydration it asks the
 * same-site status route every few seconds (a visible tab only, unless a pop waits) and beeps,
 * notifies and flashes the title once per pop. Idle = nothing at all.
 */
export function QueueIndicator({ initial }: { initial: QueueStatus }) {
  const pathname = usePathname();
  const [status, setStatus] = useState<QueueStatus>(initial);
  // The layout re-renders after an action (joining or leaving the pool): take the new state then.
  const [seenInitial, setSeenInitial] = useState(initial);
  if (seenInitial !== initial) {
    setSeenInitial(initial);
    setStatus(initial);
  }
  const state = status.state;
  const popKey = status.state === "pop" && !status.accepted ? status.expiresAt : null;

  useEffect(() => {
    if (state === "idle") return;
    let stopped = false;
    const timer = window.setInterval(async () => {
      if (state !== "pop" && document.visibilityState !== "visible") return;
      try {
        const response = await fetch(STATUS_URL, { cache: "no-store" });
        if (stopped) return;
        if (response.status === 401) setStatus({ state: "idle" });
        else if (response.ok) setStatus((await response.json()) as QueueStatus);
      } catch {
        // Offline for a moment: keep what is shown and ask again next time.
      }
    }, INDICATOR_REFRESH_MS);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [state]);

  useEffect(() => {
    if (!popKey || announced.has(popKey)) return;
    announced.add(popKey);
    return alertPop();
  }, [popKey]);

  if (status.state === "idle" || pathname === QUEUE_PATH) return null;
  const pop = status.state === "pop";
  return (
    <aside
      aria-label="排隊狀態"
      className="fixed bottom-[calc(var(--tab-bar-space)+var(--draw-bar-space)+1rem)] left-gutter z-40 max-w-[calc(100vw-2*var(--container-gutter)-3.5rem)] md:bottom-[calc(var(--draw-bar-space)+1.5rem)]"
    >
      <Link
        href={status.state === "match" ? `/matches/${status.match.id}` : QUEUE_PATH}
        className={cn(
          "flex items-center gap-3 rounded-sm border px-4 py-2 text-body transition-[border-color,box-shadow] duration-200 hover:shadow-glow focus-visible:shadow-glow focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
          pop
            ? "border-cta bg-cta text-cta-ink"
            : "border-line-strong bg-surface-elevated text-ink hover:border-signal focus-visible:border-signal",
        )}
        data-queue-state={status.state}
      >
        <Body status={status} />
      </Link>
    </aside>
  );
}

function Body({ status }: { status: Exclude<QueueStatus, { state: "idle" }> }) {
  switch (status.state) {
    case "queued":
      return (
        <>
          <Hourglass aria-hidden="true" className="size-4 shrink-0 motion-safe:animate-pulse" />
          <span className="min-w-0 truncate">
            {status.waitingForServer ? "排隊中・等待伺服器" : "排隊中"}
            <Waited since={status.queuedAt} />
          </span>
        </>
      );
    case "pop":
      return (
        <>
          <Swords aria-hidden="true" className="size-4 shrink-0" />
          <span className="min-w-0 truncate">
            {status.accepted ? "找到對戰了・已接受，等其他人" : "找到對戰了・前往接受"}
            <SecondsLeft until={status.expiresAt} />
          </span>
        </>
      );
    case "match":
      return (
        <>
          <Users aria-hidden="true" className="size-4 shrink-0" />
          <span className="min-w-0 truncate">{`對戰已成立：${status.match.title}`}</span>
        </>
      );
  }
}

/** Ticks once a second after hydration; the server HTML shows a fixed time instead. */
function useNow(): number | null {
  const hydrated = useHydrated();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return hydrated ? now : null;
}

function Waited({ since }: { since: string }) {
  const now = useNow();
  if (now === null) return <span className="ml-2 text-ink-secondary">{`${formatTaipeiMonthDayTime(since)} 起`}</span>;
  const seconds = Math.max(0, Math.floor((now - new Date(since).getTime()) / 1000));
  const text = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  return (
    <span className="ml-2 font-mono text-ink-secondary tabular-nums">
      <span className="sr-only">已排 </span>
      {text}
    </span>
  );
}

function SecondsLeft({ until }: { until: string }) {
  const now = useNow();
  if (now === null) return <span className="ml-2">{`${formatTaipeiMonthDayTime(until)} 前`}</span>;
  const left = Math.max(0, Math.ceil((new Date(until).getTime() - now) / 1000));
  return <span className="ml-2 font-mono tabular-nums">{`${left} 秒`}</span>;
}
