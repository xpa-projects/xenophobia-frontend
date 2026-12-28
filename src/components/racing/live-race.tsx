"use client";

import { CircleAlert, Flag, Hourglass, Pause, Play, Timer, Unplug } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Heading } from "@/components/brand/typography";
import { DriverList, DriverRow, type DriverColumn } from "@/components/racing/driver-row";
import type { RaceLiveLine, RaceLiveView } from "@/types/race-event";
import { useHydrated } from "@/hooks/use-hydrated";
import { announceChanges } from "@/utils/live-announce";
import { lapTime } from "@/utils/race-event";

/** Race sessions: the order on track (spec race-live-timing 正賽節的即時排行). */
const RACE_COLUMNS: DriverColumn[] = [
  { key: "car", label: "車種・車漆", width: "minmax(0,1.2fr)" },
  { key: "laps", label: "圈數", width: "3.5rem", numeric: true },
  { key: "gap", label: "差距", width: "4.5rem", numeric: true },
  { key: "last", label: "上一圈", width: "6rem", numeric: true },
  { key: "best", label: "最快圈", width: "6rem", numeric: true },
  { key: "status", label: "狀態", width: "5.5rem" },
];

/** Practice and qualifying: by the best clean lap (spec race-live-timing 練習與排位節的即時排行). */
const BEST_LAP_COLUMNS: DriverColumn[] = [
  { key: "car", label: "車種・車漆", width: "minmax(0,1.2fr)" },
  { key: "best", label: "最快圈", width: "6rem", numeric: true },
  { key: "gap", label: "差距", width: "5rem", numeric: true },
  { key: "laps", label: "圈數", width: "3.5rem", numeric: true },
  { key: "last", label: "上一圈", width: "6rem", numeric: true },
];

const mono = (text: string) => <span className="font-mono">{text}</span>;

/** The time, with its note (全場最快, 切彎) under it so the column stays narrow; inline on a narrow row. */
const LAP_CELL = "inline-flex items-center gap-1 @2xl:flex-col @2xl:items-end @2xl:gap-0";

function BestLap({ line }: { line: RaceLiveLine }) {
  return (
    <span className={LAP_CELL}>
      {mono(lapTime(line.bestLapMs))}
      {line.fastest && (
        <span className="inline-flex items-center gap-0.5 text-caption text-gold" data-fastest>
          <Timer aria-hidden className="size-3.5" />
          全場最快
        </span>
      )}
    </span>
  );
}

function LastLap({ line }: { line: RaceLiveLine }) {
  return (
    <span className={LAP_CELL}>
      {mono(lapTime(line.lastLapMs))}
      {line.lastLapCut && <span className="text-caption text-warning">切彎</span>}
    </span>
  );
}

const STATUS = {
  running: { text: "比賽中", Icon: null },
  finished: { text: "已完賽", Icon: Flag },
  disconnected: { text: "斷線", Icon: Unplug },
} as const;

function Status({ status }: { status: RaceLiveLine["status"] }) {
  const { text, Icon } = STATUS[status];
  return (
    <span
      className={`inline-flex items-center gap-1 ${status === "disconnected" ? "text-warning" : "text-ink-secondary"}`}
      data-live-status={status}
    >
      {Icon && <Icon aria-hidden className="size-3.5" />}
      {text}
    </span>
  );
}

const carText = (line: RaceLiveLine) => (line.skinName ? `${line.carName}・${line.skinName}` : line.carName);

function LiveStandings({ lines, race }: { lines: RaceLiveLine[]; race: boolean }) {
  const columns = race ? RACE_COLUMNS : BEST_LAP_COLUMNS;
  return (
    <DriverList label="即時排行" columns={columns} ranked className="mt-6">
      {lines.map((line) => (
        <DriverRow
          // Stable, so a driver who moves keeps their row (face, focus, an open card); an older backend sends none.
          key={line.lineKey ?? `${line.position}-${line.name}-${line.carName}`}
          lineKey={line.lineKey}
          ranked
          place={line.position}
          looks={line}
          nickname={line.name}
          cells={
            race
              ? [
                  { column: columns[0], value: carText(line) },
                  { column: columns[1], value: mono(String(line.laps)) },
                  { column: columns[2], value: mono(line.gap) },
                  { column: columns[3], value: <LastLap line={line} /> },
                  { column: columns[4], value: <BestLap line={line} /> },
                  { column: columns[5], value: <Status status={line.status} /> },
                ]
              : [
                  { column: columns[0], value: carText(line) },
                  { column: columns[1], value: <BestLap line={line} /> },
                  { column: columns[2], value: mono(line.gap) },
                  { column: columns[3], value: mono(String(line.laps)) },
                  { column: columns[4], value: <LastLap line={line} /> },
                ]
          }
        />
      ))}
    </DriverList>
  );
}

/**
 * The track drawn from its recorded outline with a numbered dot per connected car (spec race-live-timing
 * 賽事頁的即時賽況). Hidden from assistive tech: the standings say the same. The backend placed everything in the
 * drawing's frame; nothing is computed here.
 */
export function LiveTrackMap({ map }: { map: NonNullable<RaceLiveView["map"]> }) {
  if (!map.outline) {
    return (
      <p className="mt-6 border border-dashed border-line px-4 py-6 text-caption text-ink-muted" data-live-no-map>
        這條賽道還沒有地圖，有人跑完一圈沒切彎的圈後就會出現
      </p>
    );
  }
  const [width, height] = map.viewBox;
  const points = map.outline.map(([x, y]) => `${x},${y}`).join(" ");
  return (
    <svg viewBox={`0 0 ${width} ${height}`} aria-hidden className="mt-6 block max-h-[32rem] w-full" data-live-map>
      <polygon points={points} className="fill-none stroke-line" strokeWidth={22} strokeLinejoin="round" />
      <polygon points={points} className="fill-none stroke-line-strong" strokeWidth={4} strokeLinejoin="round" />
      {map.cars.map((car, index) => (
        <g key={`${car.position ?? "x"}-${index}`} transform={`translate(${car.x} ${car.y})`} data-live-car>
          {/* Bigger on a narrow screen, where the drawing is scaled down to a third. */}
          <circle r={18} className="fill-signal stroke-background max-md:[r:40px]" strokeWidth={3} />
          {car.position !== null && (
            <text
              textAnchor="middle"
              dominantBaseline="central"
              className="fill-ink font-mono text-[18px] font-bold max-md:text-[40px]"
            >
              {car.position}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

/** "20:15:42" in Taiwan time. */
function clock(iso: string): string {
  return new Intl.DateTimeFormat("zh-TW", {
    timeZone: "Asia/Taipei",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date(iso));
}

/** What the screen reader last heard; `flip` adds an invisible mark so the same sentence twice is still read. */
interface Heard {
  view: RaceLiveView;
  message: string;
  flip: boolean;
  /** The next change is a resume: show it, say nothing. */
  skip: boolean;
}

/**
 * 即時賽況 (spec race-live-timing 賽事頁的即時賽況, 即時排行的穩定身分與朗讀): the session, the map above and, for
 * races, the live standings below. It follows the page's own refresh every 3 s; without JavaScript a reload shows
 * the latest and the server HTML is the same, minus the pause button.
 *
 * With JavaScript a viewer may pause it (the rest of the page goes on), and it also holds while a player card in it
 * is open, so the refresh never closes the card. A resume shows the latest at once. Rows are keyed by `lineKey`, so
 * a driver who moves keeps their row; if moving the row blurred it, focus goes back to the same driver. Important
 * changes are said in one sentence through a polite status line; the table itself is never a live region.
 */
export function LiveRaceSection({ live }: { live: RaceLiveView }) {
  const hydrated = useHydrated();
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const [snapshot, setSnapshot] = useState(live);
  const frozen = paused || held;
  const shown = frozen ? snapshot : live;

  const [heard, setHeard] = useState<Heard>({ view: shown, message: "", flip: false, skip: false });
  if (heard.view !== shown) {
    const text = heard.skip
      ? null
      : announceChanges(heard.view.standings, shown.standings, heard.view.session?.type, shown.session?.type);
    setHeard({
      view: shown,
      message: text ?? heard.message,
      flip: text ? !heard.flip : heard.flip,
      skip: false,
    });
  }

  const latest = useRef(live);
  useEffect(() => {
    latest.current = live;
  }, [live]);

  const freeze = () => setSnapshot(latest.current);
  const unfreeze = () => setHeard((current) => ({ ...current, skip: current.view !== latest.current }));

  const togglePause = () => {
    if (paused) {
      setPaused(false);
      if (!held) unfreeze();
    } else {
      if (!held) freeze();
      setPaused(true);
    }
  };

  // A player card in the standings: hold while it is open (toggle events do not bubble, so listen while capturing).
  const container = useRef<HTMLElement>(null);
  const pausedRef = useRef(paused);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);
  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const onToggle = (event: Event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement) || !target.hasAttribute("data-player-card")) return;
      const open = (event as ToggleEvent).newState === "open";
      if (open) {
        if (!pausedRef.current) setSnapshot(latest.current);
        setHeld(true);
      } else {
        setHeld(false);
        if (!pausedRef.current) setHeard((current) => ({ ...current, skip: current.view !== latest.current }));
      }
    };
    element.addEventListener("toggle", onToggle, true);
    return () => element.removeEventListener("toggle", onToggle, true);
  }, []);

  // Remember which driver has focus; if moving their row dropped it, give it back.
  const focusedKey = useRef<string | null>(null);
  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const onFocusIn = (event: FocusEvent) => {
      const row = (event.target as Element | null)?.closest("[data-line-key]");
      focusedKey.current = row?.getAttribute("data-line-key") ?? null;
    };
    const onFocusOut = (event: FocusEvent) => {
      // Leaving for somewhere else on the page; a row React moved blurs with nowhere to go (relatedTarget null).
      if (event.relatedTarget instanceof Node && !element.contains(event.relatedTarget)) focusedKey.current = null;
    };
    element.addEventListener("focusin", onFocusIn);
    element.addEventListener("focusout", onFocusOut);
    return () => {
      element.removeEventListener("focusin", onFocusIn);
      element.removeEventListener("focusout", onFocusOut);
    };
  }, []);
  useLayoutEffect(() => {
    const key = focusedKey.current;
    const element = container.current;
    if (!key || !element) return;
    if (document.activeElement && document.activeElement !== document.body) return;
    const target = [...element.querySelectorAll<HTMLElement>("[data-line-key]")]
      .find((row) => row.getAttribute("data-line-key") === key)
      ?.querySelector<HTMLElement>("button, a");
    target?.focus();
  }, [shown]);

  return (
    <section ref={container} aria-labelledby="event-live" className="mt-section-tight" data-live-race>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <Heading level={2} id="event-live">
          即時賽況
        </Heading>
        {shown.session && <p className="text-lead text-ink-secondary">{shown.session.label}</p>}
      </div>
      {(shown.updatedAt || hydrated) && (
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-caption text-ink-secondary">
          {shown.updatedAt && <p data-live-updated>{`最後更新 ${clock(shown.updatedAt)}`}</p>}
          {frozen && (
            <p className="text-warning" data-live-paused>
              {held && !paused ? "名片開著，暫停更新" : "已暫停更新"}
            </p>
          )}
          {hydrated && (
            <button
              type="button"
              aria-pressed={paused}
              onClick={togglePause}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-sm border border-line px-3 text-ink hover:border-signal focus-visible:border-signal focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
              data-live-pause
            >
              {paused ? <Play aria-hidden className="size-4" /> : <Pause aria-hidden className="size-4" />}
              {paused ? "恢復更新" : "暫停更新"}
            </button>
          )}
        </div>
      )}
      <p role="status" aria-live="polite" className="sr-only" data-live-announce>
        {heard.message}
        {heard.flip ? "\u200b" : ""}
      </p>
      {shown.waiting && (
        <p className="mt-4 inline-flex items-center gap-2 text-ink-secondary" role="status">
          <Hourglass aria-hidden className="size-4" />
          等待伺服器的即時資料
        </p>
      )}
      {shown.stale && (
        <p className="mt-4 inline-flex items-center gap-2 text-warning" role="status" data-live-stale>
          <CircleAlert aria-hidden className="size-4" />
          即時資料中斷，下面是最後收到的內容
        </p>
      )}
      {shown.map && <LiveTrackMap map={shown.map} />}
      {shown.standings && shown.standings.length > 0 && (
        <LiveStandings lines={shown.standings} race={shown.session?.type === "RACE"} />
      )}
    </section>
  );
}
