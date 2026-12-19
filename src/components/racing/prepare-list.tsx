import { Car, Download, LogIn, Map as MapIcon, PackageCheck, Wrench, type LucideIcon } from "lucide-react";
import { TextLink } from "@/components/brand/text-link";
import { Heading } from "@/components/brand/typography";
import { GuideButton } from "@/components/guide/guide-button";
import type { Guide } from "@/types/guide";
import type { DownloadView, EventDownloads } from "@/types/race-event";

const SIGN_IN_TEXT = "登入會員後即可下載";
const STOCK_TEXT = "原廠內容";

/**
 * What one row offers, exactly as the backend decided (spec racing-content 下載連結只給會員): the link for an
 * active member, a sign-in link for anyone else, or 原廠內容 when there is nothing to download.
 */
export function DownloadAction({ download, label }: { download: DownloadView | null; label: string }) {
  if (!download) {
    return (
      <span className="inline-flex items-center gap-2 text-ink-secondary" data-download="stock">
        <PackageCheck aria-hidden="true" className="size-4 shrink-0" />
        {STOCK_TEXT}
      </span>
    );
  }
  if (download.url === null) {
    return (
      <span data-download="locked">
        <TextLink href="/member/login" icon={LogIn}>
          {SIGN_IN_TEXT}
        </TextLink>
      </span>
    );
  }
  return (
    <span data-download="link">
      <TextLink href={download.url} icon={Download}>
        下載{label}
      </TextLink>
    </span>
  );
}

function Row({
  icon: Icon,
  kind,
  name,
  download,
  note,
}: {
  icon: LucideIcon;
  kind: string;
  name: string;
  download: DownloadView | null;
  note?: string;
}) {
  return (
    <li className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-line-subtle py-3">
      <div className="min-w-0">
        <p className="flex items-center gap-2 text-body text-ink">
          <Icon aria-hidden="true" className="size-4 shrink-0 text-ink-muted" />
          <span className="text-ink-muted">{kind}</span>
          <span className="min-w-0 [overflow-wrap:anywhere]">{name}</span>
        </p>
        {note && <p className="mt-1 text-caption text-ink-secondary">{note}</p>}
      </div>
      <span className="text-body">
        <DownloadAction download={download} label={name} />
      </span>
    </li>
  );
}

/**
 * 準備清單 (spec race-events 賽事頁的準備清單): the installer (when there is one), the track, then each car in the
 * snapshot's order. Renders nothing once the event is over (the backend sends null then). `guide` is 參加賽車, shown
 * as 「怎麼參加？」 beside the heading (spec member-guides 功能旁的說明) while published.
 */
export function PrepareList({ downloads, guide = null }: { downloads: EventDownloads | null; guide?: Guide | null }) {
  if (!downloads) return null;
  return (
    <section aria-labelledby="event-prepare" className="mt-section-tight" data-prepare-list>
      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
        <Heading level={2} id="event-prepare">
          準備清單
        </Heading>
        <GuideButton guide={guide} label="怎麼參加？" />
      </div>
      <p className="mt-3 text-body text-ink-secondary">
        參加前先在自己的遊戲裝好下面的內容；標示「原廠內容」的不用另外下載。
      </p>
      <p className="mt-2 text-body text-ink-secondary" data-version-note>
        賽道與車種的版本要和伺服器相同，不同會在進場後被伺服器踢出。
      </p>
      <ul className="mt-4 border-t border-line-subtle">
        {downloads.install && (
          <Row
            icon={Wrench}
            kind="安裝檔"
            name="CSP、Pure 等"
            download={downloads.install}
            note="請用我們提供的版本。"
          />
        )}
        <Row icon={MapIcon} kind="賽道" name={downloads.track.name} download={downloads.track.download} />
        {downloads.cars.map((car) => (
          <Row key={car.carId} icon={Car} kind="車種" name={car.name} download={car.download} />
        ))}
      </ul>
    </section>
  );
}
