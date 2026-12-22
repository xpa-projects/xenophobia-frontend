import { CircleAlert, Flag, Hourglass, Timer, Unplug } from "lucide-react";
import { Heading } from "@/components/brand/typography";
import { DriverList, DriverRow, type DriverColumn } from "@/components/racing/driver-row";
import type { RaceLiveLine, RaceLiveView } from "@/types/race-event";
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
          key={`${line.position}-${line.name}-${line.carName}`}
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

/**
 * 即時賽況 (spec race-live-timing 賽事頁的即時賽況): the session, the map above and, for races, the live standings
 * below. It follows the page's own refresh every 3 s; without JavaScript a reload shows the latest.
 */
export function LiveRaceSection({ live }: { live: RaceLiveView }) {
  return (
    <section aria-labelledby="event-live" className="mt-section-tight" data-live-race>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <Heading level={2} id="event-live">
          即時賽況
        </Heading>
        {live.session && <p className="text-lead text-ink-secondary">{live.session.label}</p>}
      </div>
      {live.waiting && (
        <p className="mt-4 inline-flex items-center gap-2 text-ink-secondary" role="status">
          <Hourglass aria-hidden className="size-4" />
          等待伺服器的即時資料
        </p>
      )}
      {live.stale && (
        <p className="mt-4 inline-flex items-center gap-2 text-warning" role="status" data-live-stale>
          <CircleAlert aria-hidden className="size-4" />
          即時資料中斷，下面是最後收到的內容
        </p>
      )}
      {live.map && <LiveTrackMap map={live.map} />}
      {live.standings && live.standings.length > 0 && (
        <LiveStandings lines={live.standings} race={live.session?.type === "RACE"} />
      )}
    </section>
  );
}
