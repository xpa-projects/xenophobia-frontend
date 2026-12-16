import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/brand/page-header";
import { Section } from "@/components/brand/section";
import { TextLink } from "@/components/brand/text-link";
import { DriverList, DriverRow, type DriverColumn } from "@/components/racing/driver-row";
import { DownloadAction } from "@/components/racing/prepare-list";
import { pageMetadata } from "@/lib/page-metadata";
import { fetchRaceTrack } from "@/lib/public-content-client";
import { cn } from "@/lib/utils";
import type { LapBoard } from "@/types/race-leaderboard";
import { formatTaipeiDateTime } from "@/utils/datetime";
import { lapBoardHref, queryValue } from "@/utils/lap-board";
import { lapTime, SESSION_TEXT } from "@/utils/race-event";

type LapBoardProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Reads the board with the page's own filters, so the request cache serves both. */
export async function generateMetadata({ params, searchParams }: LapBoardProps): Promise<Metadata> {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const path = `/games/assetto-corsa/tracks/${id}`;
  const board = await fetchRaceTrack(id, queryValue(query.car), queryValue(query.driver));
  if (!board) {
    return pageMetadata({ title: "找不到賽道", description: "找不到這條賽道的計時排行。", path });
  }
  return pageMetadata({
    title: `${board.track.name} 計時排行`,
    description: `XenoPhobiA 的 Assetto Corsa 計時排行：${board.track.name} 每台車的最快有效圈。`,
    path,
  });
}

/** The board's driver-row columns (spec race-driver-display); narrow screens put them on a second line. */
const BOARD_COLUMNS: DriverColumn[] = [
  { key: "lap", label: "圈速", width: "6rem", numeric: true },
  { key: "car", label: "車種", width: "minmax(0,1fr)" },
  { key: "source", label: "來源", width: "minmax(0,1.4fr)" },
];

const filterLinkClasses = (active: boolean) =>
  cn(
    "rounded-sm border px-3 py-1 text-caption focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
    active ? "border-signal text-ink" : "border-line text-ink-secondary hover:border-line-strong hover:text-ink",
  );

/** The car filter as links (no JavaScript), keeping the driver filter. */
function CarFilter({ board, car, driver }: { board: LapBoard; car?: string; driver?: string }) {
  if (board.cars.length < 2 && !car) return null;
  return (
    <nav aria-label="車種篩選" className="mt-8 flex flex-wrap gap-2">
      <Link
        href={lapBoardHref(board.track.id, { driver })}
        aria-current={!car ? "page" : undefined}
        className={filterLinkClasses(!car)}
      >
        全部車種
      </Link>
      {board.cars.map((item) => {
        const active = car?.toLowerCase() === item.folder.toLowerCase();
        return (
          <Link
            key={item.folder}
            href={lapBoardHref(board.track.id, { car: item.folder, driver })}
            aria-current={active ? "page" : undefined}
            className={filterLinkClasses(active)}
          >
            {item.name}
          </Link>
        );
      })}
    </nav>
  );
}

/** One track's lap leaderboard (spec race-leaderboards「排行榜的列與名次」「篩選」): public. */
export default async function LapBoardPage({ params, searchParams }: LapBoardProps) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const car = queryValue(query.car);
  const driver = queryValue(query.driver);
  const board = await fetchRaceTrack(id, car, driver);
  if (!board) notFound();

  return (
    <main id="main">
      <Section spacing="tight" labelledBy="page-title">
        <TextLink href="/games/assetto-corsa/tracks" className="text-body text-ink-secondary hover:text-ink">
          <span aria-hidden="true">←</span> Assetto Corsa 計時排行
        </TextLink>
        <div className="mt-10">
          <PageHeader
            eyebrow="ASSETTO CORSA / LAP TIMES"
            title={board.track.name}
            description="每位會員每種車的最佳一圈；名次是全榜的名次，篩選不會改變。"
          />
        </div>
        {board.track.download && (
          <p className="mt-4 text-body" data-track-download>
            <span className="text-ink-muted">賽道下載：</span>
            <DownloadAction download={board.track.download} label={board.track.name} />
          </p>
        )}
        <CarFilter board={board} car={car} driver={driver} />
        {driver && (
          <p className="mt-4 text-body text-ink-secondary">
            只看 {driver}・<TextLink href={lapBoardHref(board.track.id, { car })}>清除車手篩選</TextLink>
          </p>
        )}

        {board.entries.length === 0 ? (
          <p className="mt-section-tight text-body text-ink-secondary">
            {board.filtered ? (
              <>
                沒有符合的成績。<TextLink href={lapBoardHref(board.track.id)}>清除篩選</TextLink>
              </>
            ) : (
              "這條賽道還沒有圈速。"
            )}
          </p>
        ) : (
          <DriverList label={`${board.track.name}計時排行`} columns={BOARD_COLUMNS} ranked className="mt-8">
            {board.entries.map((entry) => (
              <DriverRow
                key={`${entry.place}`}
                ranked
                place={entry.place}
                looks={entry}
                nickname={entry.nickname}
                name={
                  <Link
                    href={lapBoardHref(board.track.id, { car, driver: entry.nickname })}
                    className="underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    {entry.nickname}
                  </Link>
                }
                cells={[
                  {
                    column: BOARD_COLUMNS[0],
                    value: <span className="font-mono font-semibold">{lapTime(entry.lapMs)}</span>,
                  },
                  { column: BOARD_COLUMNS[1], value: entry.carName },
                  {
                    column: BOARD_COLUMNS[2],
                    value: (
                      <span className="text-caption text-ink-secondary">
                        {entry.event ? (
                          <TextLink href={`/games/assetto-corsa/events/${entry.event.id}`}>
                            {entry.event.code} {entry.event.title}
                          </TextLink>
                        ) : (
                          "已刪除的賽事"
                        )}
                        ・{SESSION_TEXT[entry.sessionType] ?? entry.sessionType}
                        {entry.lapAt ? `・${formatTaipeiDateTime(entry.lapAt)}` : ""}
                      </span>
                    ),
                  },
                ]}
              />
            ))}
          </DriverList>
        )}
      </Section>
    </main>
  );
}
