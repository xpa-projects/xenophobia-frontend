import { Server, ServerCog, ServerOff, Wrench, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { CardGrid } from "@/components/brand/card-grid";
import { MetaLabel } from "@/components/brand/meta-label";
import { TextLink } from "@/components/brand/text-link";
import { Heading } from "@/components/brand/typography";
import { MatchCard } from "@/components/match/match-card";
import { cn } from "@/lib/utils";
import type { CompletedMatch, MatchSummary, PublicCsMap } from "@/types/match";
import type { LobbyServers } from "@/types/queue";
import { mediaUrl } from "@/utils/media";
import { LOBBY_SEATS, neededText, seatsFilled, serverStatusText } from "@/utils/queue-lobby";

/** Map pictures shown behind the lobby at most. */
const MAX_PICTURES = 7;

/** How many recent results the lobby lists. */
export const LOBBY_RECENT = 5;

const SERVER_ICONS: Record<LobbyServers["state"], LucideIcon> = {
  available: Server,
  busy: ServerCog,
  down: Wrench,
  none: ServerOff,
};

/** The ten seats: decoration under the text that says the same, so hidden from assistive technology. */
function SeatBar({ needed }: { needed: number }) {
  const filled = seatsFilled(needed);
  return (
    <ol aria-hidden="true" data-seat-bar className="grid grid-cols-10 gap-1.5">
      {Array.from({ length: LOBBY_SEATS }, (_, i) => (
        <li
          key={i}
          data-seat={i < filled ? "taken" : "open"}
          className={cn("h-3 rounded-sm border", i < filled ? "border-signal bg-signal" : "border-line-strong")}
        />
      ))}
    </ol>
  );
}

/**
 * The top of the CS2 queue page (spec scrim-matchmaking 排隊頁): the map pool's pictures as decoration
 * behind the servers' state, the players queued and the seats the next match still needs. Every number
 * and state comes from the backend; an older backend without them only shows the count. `action` is the
 * one thing to do first (sign in, link Steam), decided by the page; left out for those who may queue.
 */
export function QueueLobbyHero({
  maps,
  enabled,
  players,
  needed,
  servers,
  action,
}: {
  maps: PublicCsMap[];
  enabled: boolean;
  players: number;
  needed?: number;
  servers?: LobbyServers;
  action?: ReactNode;
}) {
  const pictures = maps.flatMap((map) => (map.imageUrl ? [map.imageUrl] : [])).slice(0, MAX_PICTURES);
  const Icon = servers ? SERVER_ICONS[servers.state] : Server;
  return (
    <section
      aria-labelledby="lobby-title"
      data-queue-lobby
      className="relative isolate overflow-clip rounded-sm border border-line-subtle"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        {pictures.length > 0 ? (
          <div data-lobby-maps className="flex size-full">
            {pictures.map((src) => (
              // eslint-disable-next-line @next/next/no-img-element -- original upload on the backend origin
              <img
                key={src}
                src={mediaUrl(src)}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full min-w-0 flex-1 object-cover"
              />
            ))}
          </div>
        ) : (
          <div className="card-fallback size-full" />
        )}
        <div className="cover-scrim absolute inset-0" />
      </div>

      <div className="flex flex-col gap-6 p-6 md:p-10">
        <div className="flex flex-col gap-2">
          <MetaLabel>CS2 Lobby</MetaLabel>
          <Heading level={2} id="lobby-title">
            內戰大廳
          </Heading>
        </div>
        {servers && (
          <p data-server-state={servers.state} className="inline-flex items-center gap-2 text-lead text-ink">
            <Icon
              aria-hidden="true"
              className={cn("size-5 shrink-0", servers.state === "available" && "text-signal")}
            />
            {serverStatusText(servers)}
          </p>
        )}
        <div className="flex max-w-xl flex-col gap-3">
          <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <span className="text-body text-ink">
              排隊中 <span className="font-mono text-h3 tabular-nums">{players}</span> 人
            </span>
            {needed !== undefined && <span className="text-body text-ink-secondary">{neededText(needed)}</span>}
            {!enabled && <span className="text-caption text-ink-secondary">排隊目前暫停</span>}
          </p>
          {needed !== undefined && <SeatBar needed={needed} />}
        </div>
        {action && <div>{action}</div>}
      </div>
    </section>
  );
}

/** 進行中: the backend's live matches as cards; nothing when none (or when the read failed). */
export function LiveMatches({ matches }: { matches: MatchSummary[] | null }) {
  if (!matches || matches.length === 0) return null;
  return (
    <section aria-labelledby="live-title" className="flex flex-col gap-6">
      <Heading level={2} id="live-title">
        進行中
      </Heading>
      <CardGrid aria-label="進行中的場次">
        {matches.map((match) => (
          <MatchCard key={match.id} match={match} />
        ))}
      </CardGrid>
    </section>
  );
}

/** One result: map, both names and the score, or 未記錄比分. */
function resultText(match: CompletedMatch): string {
  return match.scoreA === null || match.scoreB === null
    ? `${match.teams.A} vs ${match.teams.B}・未記錄比分`
    : `${match.teams.A} ${match.scoreA} : ${match.scoreB} ${match.teams.B}`;
}

/** 近期比賽: the newest finished matches (the backend's order), each linking to its scoreboard. */
export function RecentMatches({ matches }: { matches: CompletedMatch[] | null }) {
  return (
    <section aria-labelledby="recent-title" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <Heading level={2} id="recent-title">
          近期比賽
        </Heading>
        <TextLink href="/games/cs2">查看全部</TextLink>
      </div>
      {matches === null ? (
        <p className="text-body text-ink-secondary">暫時無法載入，請稍後再試。</p>
      ) : matches.length === 0 ? (
        <p className="text-body text-ink-secondary">還沒有完成的比賽。</p>
      ) : (
        <ol aria-label="近期比賽" className="border-t border-line">
          {matches.slice(0, LOBBY_RECENT).map((match) => (
            <li
              key={match.id}
              className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-line py-3"
            >
              <span className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <MetaLabel>{match.mapName ?? "地圖未定"}</MetaLabel>
                <span className="text-body text-ink tabular-nums">{resultText(match)}</span>
              </span>
              <TextLink
                href={`/matches/${match.id}#scoreboard-title`}
                after={<span className="sr-only">：{match.title}</span>}
              >
                查看數據
              </TextLink>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
