import Link from "next/link";
import { ArrowRight, Car, Users } from "lucide-react";
import { CardMedia } from "@/components/brand/card-media";
import { MetaLabel } from "@/components/brand/meta-label";
import { RaceEventStatusBadge } from "@/components/racing/race-event-status-badge";
import { raceKindText } from "@/components/racing/mock-race-badge";
import type { RaceEventSummary } from "@/types/race-event";
import { formatTaipeiDateTime } from "@/utils/datetime";

/** When the event runs: a timed event's opening hours, a race's start, else who opened it. */
function eventTime(event: RaceEventSummary): string {
  if (event.kind === "timed" && event.startsAt && event.endsAt) {
    return `${formatTaipeiDateTime(event.startsAt)} – ${formatTaipeiDateTime(event.endsAt)}`;
  }
  return event.startsAt ? formatTaipeiDateTime(event.startsAt) : `開場者：${event.hostName}`;
}

/**
 * A race event on a card wall (spec race-events 賽事卡片), on the Assetto Corsa page and a party's page: the track's
 * photo (or the brand wash with a car), status, code and title, kind and track, time, the race's head count, then
 * its party and championship round as plain text. The whole card is one link to the event, whose page links the
 * party and the championship. Render inside a CardGrid.
 */
export function RaceEventCard({ event }: { event: RaceEventSummary }) {
  const belongsTo = [
    event.party?.title,
    event.championship ? `${event.championship.title}・第 ${event.championship.round} 站` : null,
  ].filter(Boolean);
  return (
    <li className="h-full">
      <Link
        href={`/games/assetto-corsa/events/${event.id}`}
        className="link-card flex h-full flex-col overflow-clip rounded-sm border bg-surface focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <CardMedia src={event.trackImageUrl} icon={Car} />
        <div className="flex flex-1 flex-col gap-3 p-5">
          <RaceEventStatusBadge status={event.status} />
          <h3 className="font-heading text-h3 text-ink">
            <span className="font-mono text-ink-muted">{event.code}</span> {event.title}
          </h3>
          <div className="flex flex-col gap-1">
            <MetaLabel>
              {raceKindText(event)} / {event.trackName}
            </MetaLabel>
            <MetaLabel>{eventTime(event)}</MetaLabel>
          </div>
          {event.kind === "race" && (
            <span className="inline-flex items-center gap-1.5 font-mono text-label text-ink-secondary tabular-nums">
              <Users aria-hidden="true" className="size-3.5 shrink-0" />
              {event.entryCount}
              <span className="sr-only"> 人報名</span>
            </span>
          )}
          {belongsTo.length > 0 && <p className="text-caption text-ink-secondary">{belongsTo.join("・")}</p>}
          <ArrowRight aria-hidden="true" className="link-card-arrow mt-auto size-5 self-end" />
        </div>
      </Link>
    </li>
  );
}
