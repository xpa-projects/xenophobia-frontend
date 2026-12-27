import { Car, ListChecks, PartyPopper, Trophy } from "lucide-react";
import type { ReactNode } from "react";
import { claimQuestAction } from "@/app/member/actions";
import { MetaLabel } from "@/components/brand/meta-label";
import { TextLink } from "@/components/brand/text-link";
import { Heading } from "@/components/brand/typography";
import { OpenFriendsButton } from "@/components/friends/open-friends-button";
import { MEDAL_PLACES, MEDALS } from "@/components/legends/medals";
import { PlayerCardPanel } from "@/components/identity/player-card";
import { PopCountdown } from "@/components/queue/queue-live";
import { cn } from "@/lib/utils";
import type { MemberLegendStanding } from "@/types/legends";
import type { MemberMatches } from "@/types/match";
import type { OwnedCosmetic } from "@/types/cosmetic";
import type { MemberPoints, MemberProfile } from "@/types/member";
import type { PlayerCard } from "@/types/player-card";
import type { Quest } from "@/types/quest";
import type { QueueStatus } from "@/types/queue";
import type { MemberRaceEntry } from "@/types/race-event";
import { formatTaipeiDateTime } from "@/utils/datetime";
import { legendTabHref, tabOf } from "@/utils/legend-tabs";
import { matchResultText } from "@/utils/match-result";
import { gapToTopText, overallText, placeText, upcomingItems, valueText } from "@/utils/member-overview";
import { memberTabHref } from "@/utils/member-tabs";
import { formatPartyTime, formatSubPartyRange } from "@/utils/party-time";
import { questIcon } from "@/utils/quests";
import { OWN_SKIN, RACE_EVENT_STATUS_TEXT } from "@/utils/race-event";
import { signedPoints } from "@/utils/rating";
import { CheckInPanel } from "./check-in-panel";
import { FriendActionButton } from "./friend-forms";
import { EquippedStrip } from "./member-cosmetics-panel";
import { CampaignCard } from "./member-points-panel";
import { QuestGoalLink } from "./quest-goal-link";

/** Everything the overview shows; null = that read failed (the block says so or is left out). */
export type OverviewData = {
  profile: MemberProfile;
  pending: { iceCreams: number; friends: number; newsUnread: number; queue: QueueStatus | null };
  points: MemberPoints | null;
  quests: Quest[] | null;
  raceEntries: MemberRaceEntry[] | null;
  matches: MemberMatches | null;
  legends: MemberLegendStanding | null;
  cosmetics: OwnedCosmetic[] | null;
  /** The member's own player card; null when the read failed or an older backend sent no handle. */
  playerCard: PlayerCard | null;
};

const UNAVAILABLE = "暫時無法載入，請稍後再試。";

/** One block: a titled section under a hairline. */
function Block({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} data-overview-block={id} className="flex flex-col gap-4 border-t border-line pt-8">
      <Heading level={2} size={3} id={id}>
        {title}
      </Heading>
      {children}
    </section>
  );
}

const Unavailable = () => <p className="text-body text-ink-secondary">{UNAVAILABLE}</p>;

const ROW = "flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-line py-3";

/** 待處理: only what waits, each written out; left out when nothing does. */
function PendingBlock({ pending }: { pending: OverviewData["pending"] }) {
  const { queue } = pending;
  const items: ReactNode[] = [];
  if (queue?.state === "pop") {
    items.push(
      <li key="pop" className={ROW}>
        <TextLink href="/games/cs2/queue">找到對戰了，快去接受</TextLink>
        <span className="text-body text-ink-secondary">
          剩下 <PopCountdown expiresAt={queue.expiresAt} />
        </span>
      </li>,
    );
  }
  if (queue?.state === "match") {
    items.push(
      <li key="match" className={ROW}>
        <TextLink href={`/matches/${queue.match.id}`}>對戰已成立：{queue.match.title}</TextLink>
      </li>,
    );
  }
  if (pending.iceCreams > 0) {
    items.push(
      <li key="ice" className={ROW}>
        <TextLink href={memberTabHref("ice-creams")}>冰炫風 {pending.iceCreams} 件</TextLink>
      </li>,
    );
  }
  if (pending.friends > 0) {
    items.push(
      <li key="friends" className={ROW}>
        <OpenFriendsButton className="link-underline text-left text-body text-ink">
          好友邀請 {pending.friends} 件
        </OpenFriendsButton>
      </li>,
    );
  }
  if (pending.newsUnread > 0) {
    items.push(
      <li key="news" className={ROW}>
        <TextLink href="/news">未讀消息 {pending.newsUnread} 則</TextLink>
      </li>,
    );
  }
  if (items.length === 0) return null;
  return (
    <Block id="overview-pending" title="待處理">
      <ul className="border-t border-line">{items}</ul>
    </Block>
  );
}

/** 今日簽到: the 點數 tab's check-in as it is, plus a way to the ledger. */
function CheckInBlock({ points }: { points: MemberPoints | null }) {
  return (
    <Block id="overview-checkin" title="今日簽到">
      {!points ? (
        <Unavailable />
      ) : (
        <CheckInPanel
          checkedInToday={points.checkedInToday}
          balance={
            <div className="flex flex-col gap-1">
              <MetaLabel>目前點數</MetaLabel>
              <p className="font-mono text-h2 text-ink">
                {points.balance}
                <span className="ml-2 font-sans text-lead text-ink-secondary">點</span>
              </p>
            </div>
          }
          campaign={
            points.campaign && (
              <CampaignCard
                campaign={points.campaign}
                checkedInToday={points.checkedInToday}
                ledgerPage={1}
                stampLook={points.stampLook}
              />
            )
          }
        />
      )}
      {points && (
        <p className="text-body">
          <TextLink href={memberTabHref("points")}>看點數紀錄</TextLink>
        </p>
      )}
    </Block>
  );
}

/** 新手任務: progress and the quests not yet claimed; left out once all are claimed or on failure. */
function QuestsBlock({ quests }: { quests: Quest[] | null }) {
  if (!quests || quests.every((quest) => quest.state === "claimed")) return null;
  const claimed = quests.filter((quest) => quest.state === "claimed").length;
  const open = quests.filter((quest) => quest.state !== "claimed");
  return (
    <Block id="overview-quests" title="新手任務">
      <p className="text-body text-ink-secondary">
        已領取 <span className="font-mono text-ink">{`${claimed} / ${quests.length}`}</span>
      </p>
      <ul className="border-t border-line">
        {open.map((quest) => {
          const Icon = questIcon(quest.code);
          return (
            <li key={quest.code} data-quest={quest.code} className={cn(ROW, "items-center")}>
              <span className="flex items-center gap-3 text-body text-ink">
                <Icon aria-hidden="true" className="size-5 shrink-0 text-ink-secondary" />
                {quest.title}
                <span className="font-mono text-ink-secondary">+{quest.points} 點</span>
              </span>
              {quest.state === "claimable" ? (
                <FriendActionButton action={claimQuestAction.bind(null, quest.code)} label="領取" primary />
              ) : (
                <QuestGoalLink code={quest.code} />
              )}
            </li>
          );
        })}
      </ul>
    </Block>
  );
}

/** 接下來: the member's parties not over yet and races, soonest first. */
function UpcomingBlock({ profile, raceEntries }: { profile: MemberProfile; raceEntries: MemberRaceEntry[] | null }) {
  const items = upcomingItems(profile.parties, raceEntries ?? []);
  return (
    <Block id="overview-upcoming" title="接下來">
      {items.length === 0 ? (
        <p className="text-body text-ink-secondary">
          接下來沒有報名的活動。<TextLink href="/party">看看派對</TextLink>・
          <TextLink href="/games/assetto-corsa">看看賽車賽事</TextLink>
        </p>
      ) : (
        <ol aria-label="接下來的活動" className="border-t border-line">
          {items.map((item) =>
            item.kind === "party" ? (
              <li key={`party-${item.party.id}`} className="flex flex-col gap-2 border-b border-line py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                  <span className="flex items-center gap-2">
                    <PartyPopper aria-hidden="true" className="size-4 shrink-0 text-ink-secondary" />
                    <TextLink href={`/party/${item.party.id}`} className="text-ink">
                      {item.party.title}
                    </TextLink>
                  </span>
                  <MetaLabel>{formatPartyTime(item.party)}</MetaLabel>
                </div>
                {item.party.subParties.length > 0 && (
                  <ul aria-label={`「${item.party.title}」報名的子派對`} className="flex flex-col gap-1 pl-6">
                    {item.party.subParties.map((sub) => (
                      <li
                        key={sub.id}
                        className="flex flex-wrap items-baseline justify-between gap-x-6 text-caption text-ink-secondary"
                      >
                        <span>{sub.title}</span>
                        <MetaLabel>{formatSubPartyRange(sub.startDateTime, sub.endDateTime)}</MetaLabel>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ) : (
              <li key={`race-${item.entry.eventId}`} className="flex flex-col gap-1 border-b border-line py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                  <span className="flex items-center gap-2">
                    <Car aria-hidden="true" className="size-4 shrink-0 text-ink-secondary" />
                    <TextLink href={`/games/assetto-corsa/events/${item.entry.eventId}`} className="text-ink">
                      {item.entry.code} {item.entry.title}
                    </TextLink>
                  </span>
                  <MetaLabel>{item.entry.startsAt ? formatTaipeiDateTime(item.entry.startsAt) : "時間待定"}</MetaLabel>
                </div>
                <p className="pl-6 text-caption text-ink-secondary">
                  {RACE_EVENT_STATUS_TEXT[item.entry.status] ?? item.entry.status}・{item.entry.trackName}・
                  {item.entry.car.name}・{item.entry.skinName ?? OWN_SKIN}
                </p>
              </li>
            ),
          )}
        </ol>
      )}
      {raceEntries === null && <p className="text-caption text-ink-secondary">賽車報名{UNAVAILABLE}</p>}
    </Block>
  );
}

/** 戰績: the rating and the latest match from the 內戰場次 tab's own data. */
function RecordBlock({ matches }: { matches: MemberMatches | null }) {
  const latest = matches?.items[0];
  return (
    <Block id="overview-record" title="戰績">
      {!matches ? (
        <Unavailable />
      ) : !matches.steamLinked ? (
        <p className="text-body text-ink-secondary">綁定 Steam 之後才有內戰評分，請在上方的「Steam 帳號」綁定。</p>
      ) : (
        <>
          <dl className="flex flex-col gap-1">
            <dt>
              <MetaLabel>我的評分</MetaLabel>
            </dt>
            <dd className="font-mono text-h2 text-ink tabular-nums">{matches.rating}</dd>
          </dl>
          {latest ? (
            <div className="flex flex-col gap-1 border-y border-line py-3">
              <MetaLabel>最近一場</MetaLabel>
              <TextLink href={`/matches/${latest.id}`} className="text-ink">
                {latest.title}
              </TextLink>
              <p className="text-caption text-ink-secondary">
                {[
                  latest.finalMap?.name,
                  latest.team && `${latest.team} 隊`,
                  latest.unscored ? "未記錄比分" : matchResultText(latest),
                  latest.ratingChange && `評分 ${signedPoints(latest.ratingChange.delta)}`,
                ]
                  .filter(Boolean)
                  .join("・")}
              </p>
            </div>
          ) : (
            <p className="text-body text-ink-secondary">
              還沒有參加過內戰。<TextLink href="/games/cs2/queue">去排隊</TextLink>
            </p>
          )}
          <p className="flex flex-wrap gap-x-6 text-body">
            <TextLink href={memberTabHref("matches")}>我的內戰場次</TextLink>
            <TextLink href="/games/cs2">排行與戰績</TextLink>
          </p>
        </>
      )}
    </Block>
  );
}

/** 我的傳奇榜: the overall place, then every board the member has a value on, in the admins' order. */
function LegendsBlock({ legends }: { legends: MemberLegendStanding | null }) {
  return (
    <Block id="overview-legends" title="我的傳奇榜">
      {!legends ? (
        <Unavailable />
      ) : !legends.inLegends || !legends.overall ? (
        <p className="text-body text-ink-secondary">你目前不在傳奇榜。</p>
      ) : (
        <>
          <p className="text-lead text-ink" data-overall>
            總排行 {overallText(legends.overall)}
          </p>
          {legends.boards.length > 0 && (
            <ul aria-label="我在各排行榜的名次" className="border-t border-line">
              {legends.boards.map((board) => {
                const gap = gapToTopText(board.gapToTop, board.unit);
                return (
                  <li key={board.code} data-board={board.code} className={ROW}>
                    <span className="flex items-center gap-2">
                      {board.rank <= MEDAL_PLACES && (
                        <Trophy aria-hidden="true" className={cn("size-4 shrink-0", MEDALS[board.rank].text)} />
                      )}
                      <TextLink href={legendTabHref(tabOf(board.code), board.code)} className="text-ink">
                        {board.title}
                      </TextLink>
                    </span>
                    <span className="text-body text-ink-secondary">
                      {placeText(board.rank)}・{valueText(board.value, board.unit)}
                      {gap && `・${gap}`}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
      <p className="text-body">
        <TextLink href="/legends" icon={ListChecks}>
          看傳奇榜
        </TextLink>
      </p>
    </Block>
  );
}

/** 我的玩家名片: what other members see on clicking the member's face (spec player-card). */
function PlayerCardBlock({ card }: { card: PlayerCard | null }) {
  return (
    <Block id="overview-player-card" title="我的玩家名片">
      <p className="text-caption text-ink-secondary">其他會員點你的頭像時，看到的就是這張名片。</p>
      {card ? <PlayerCardPanel card={card} /> : <Unavailable />}
    </Block>
  );
}

/**
 * The member page's 總覽 (spec member-overview): what waits, today's check-in, newbie quests, what is
 * next, the scrim record, the member's own Legends places and the looks worn now. Every state comes
 * from the backend; a block whose read failed says so and the rest still show.
 */
export function MemberOverviewPanel({ data }: { data: OverviewData }) {
  return (
    // No visible title: the tab row already says 總覽; the region keeps the name for assistive tech.
    <section aria-label="總覽" className="flex flex-col gap-10">
      <div className="grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-2">
        <PendingBlock pending={data.pending} />
        <CheckInBlock points={data.points} />
        <QuestsBlock quests={data.quests} />
        <UpcomingBlock profile={data.profile} raceEntries={data.raceEntries} />
        <RecordBlock matches={data.matches} />
        <LegendsBlock legends={data.legends} />
        <PlayerCardBlock card={data.playerCard} />
      </div>
      {data.cosmetics ? (
        <EquippedStrip owned={data.cosmetics} nickname={data.profile.nickname} headingLevel={2} />
      ) : (
        <Block id="collection-equipped" title="目前裝備">
          <Unavailable />
        </Block>
      )}
    </section>
  );
}
