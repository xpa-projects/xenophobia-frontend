import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-metadata";
import { CtaLink } from "@/components/brand/cta-link";
import { PageHeader } from "@/components/brand/page-header";
import { Section } from "@/components/brand/section";
import { Heading } from "@/components/brand/typography";
import { GameTabs } from "@/components/games/game-tabs";
import { ActionButton } from "@/components/match/match-forms";
import { QueueInviteForm } from "@/components/queue/queue-invite-form";
import { LiveMatches, QueueLobbyHero, RecentMatches } from "@/components/queue/queue-lobby";
import { NotificationOptIn, PopCountdown, QueueLive } from "@/components/queue/queue-live";
import { fetchMemberQueue } from "@/lib/member-session";
import { fetchCsMaps, fetchLiveScrims, fetchPublicQueue, fetchRecentScrims } from "@/lib/public-content-client";
import type { QueueView } from "@/types/queue";
import { formatTaipeiDateTime } from "@/utils/datetime";
import { GAME_PAGES } from "@/utils/game-pages";
import {
  acceptPopAction,
  acceptQueueInviteAction,
  createQueuePartyAction,
  declinePopAction,
  declineQueueInviteAction,
  dequeueAction,
  enqueueAction,
  inviteToQueuePartyAction,
  kickQueueMemberAction,
  leaveQueuePartyAction,
  withdrawQueueInviteAction,
} from "./actions";

export const metadata: Metadata = pageMetadata({
  title: "排隊",
  description: "XenoPhobiA 的 CS2 內戰排隊：單人或和好友組隊排隊，湊滿十人、全員接受後自動開場。",
  path: "/games/cs2/queue",
});

const DESCRIPTION =
  "單人或和好友組成小隊（最多 5 人）進排隊池，湊滿十人、分得成 5 對 5 就成局；所有人在 60 秒內按「接受」後，系統自動分隊、Ban 圖並開伺服器。";

const ACCESS_TEXT: Record<Exclude<QueueView["access"], "allowed">, string> = {
  paused: "排隊目前暫停，請稍後再來。",
  denied: "目前的角色不能排隊內戰。",
  "no-steam": "排隊前要先在會員專區綁定 Steam。",
};

/** The pop the member must answer: everyone in it, who accepted, the time left, accept and decline. */
function PopPanel({ pop }: { pop: NonNullable<QueueView["pop"]> }) {
  const accepted = pop.seats.filter((s) => s.accepted).length;
  return (
    <section aria-labelledby="pop-title" className="flex flex-col gap-6 border border-signal p-6" data-pop>
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <Heading level={2} id="pop-title">
          找到對戰了
        </Heading>
        <p className="flex items-baseline gap-2 text-body text-ink-secondary">
          剩下 <PopCountdown expiresAt={pop.expiresAt} />
        </p>
      </div>
      <p className="text-body text-ink-secondary">
        {accepted} / {pop.seats.length}{" "}
        人已接受。所有人都接受後就會建立場次；有人拒絕或時間到，沒接受的人所在的小隊會離開排隊。
      </p>
      {pop.accepted ? (
        <p className="text-lead text-ink">你已接受，等其他人接受。</p>
      ) : (
        <div className="flex flex-wrap items-start gap-4">
          <ActionButton action={acceptPopAction} label="接受" />
          <ActionButton action={declinePopAction} label="拒絕" secondary />
        </div>
      )}
      <ul aria-label="這次對戰的玩家" className="grid grid-cols-2 gap-x-6 border-t border-line sm:grid-cols-5">
        {pop.seats.map((seat, i) => (
          <li
            key={`${seat.nickname}-${i}`}
            className="flex items-center justify-between gap-2 border-b border-line py-2"
          >
            <span className="truncate text-body text-ink">{seat.nickname}</span>
            <span className="text-caption text-ink-secondary">{seat.accepted ? "已接受" : "等待中"}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The member's own party: members, invitations, queueing and leaving. */
/** The queued party's status line: repairs come before a plain wait for a free server. */
function queuedStatus(queue: QueueView): string {
  if (queue.serversDown) return "排隊中・伺服器維修中";
  return queue.waitingForServer ? "排隊中・等待伺服器" : "排隊中";
}

function PartyPanel({ queue }: { queue: QueueView }) {
  const party = queue.party!;
  const queued = party.queuedAt !== null;
  return (
    <section aria-labelledby="party-title" className="flex flex-col gap-6">
      <Heading level={2} id="party-title">
        我的小隊
      </Heading>
      <ul aria-label="小隊成員" className="border-t border-line">
        {party.members.map((member) => (
          <li
            key={member.memberId}
            className="flex flex-wrap items-center justify-between gap-4 border-b border-line py-3"
          >
            <span className="text-body text-ink">
              {member.nickname}
              {member.isLeader && <span className="ml-2 text-caption text-signal">隊長</span>}
            </span>
            {party.isLeader && !member.isLeader && !queued && (
              <ActionButton action={kickQueueMemberAction.bind(null, member.memberId)} label="移出" secondary />
            )}
          </li>
        ))}
      </ul>

      {queued ? (
        <div className="flex flex-col gap-2" role="status">
          <p className="text-lead text-ink">{queuedStatus(queue)}</p>
          <p className="text-caption text-ink-secondary">
            {formatTaipeiDateTime(party.queuedAt!)} 開始排隊・池中 {queue.pool.players} 人
            {queue.serversDown
              ? "：內戰伺服器維修中，修好後才會成局。"
              : queue.waitingForServer && "：目前沒有空的內戰伺服器，伺服器空出來就會成局。"}
          </p>
        </div>
      ) : (
        <p className="text-body text-ink-secondary">小隊目前沒有在排隊。</p>
      )}

      {party.isLeader ? (
        <div className="flex flex-wrap items-start gap-4">
          {queued ? (
            <ActionButton action={dequeueAction} label="離開排隊" secondary />
          ) : (
            <ActionButton action={enqueueAction} label="開始排隊" />
          )}
          <ActionButton action={leaveQueuePartyAction} label="離開小隊" secondary />
        </div>
      ) : (
        <div className="flex flex-col items-start gap-2">
          <p className="text-caption text-ink-secondary">由隊長決定開始或離開排隊；你離開小隊的話，小隊會離開排隊。</p>
          <ActionButton action={leaveQueuePartyAction} label="離開小隊" secondary />
        </div>
      )}

      {party.isLeader && !queued && (
        <div className="flex flex-col gap-4">
          {party.members.length < 5 &&
            (queue.friends.length > 0 ? (
              <QueueInviteForm invite={inviteToQueuePartyAction} friends={queue.friends} />
            ) : (
              <p className="text-caption text-ink-secondary">沒有可以邀請的好友（要已綁定 Steam、沒在其他小隊）。</p>
            ))}
          {party.invites.length > 0 && (
            <ul aria-label="送出的邀請" className="border-t border-line">
              {party.invites.map((invite) => (
                <li
                  key={invite.id}
                  className="flex flex-wrap items-center justify-between gap-4 border-b border-line py-3"
                >
                  <span className="text-body text-ink">已邀請 {invite.to.nickname}</span>
                  <ActionButton action={withdrawQueueInviteAction.bind(null, invite.id)} label="收回" secondary />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

/** Invitations into other parties. */
function ReceivedInvites({ invites }: { invites: QueueView["invites"] }) {
  if (invites.length === 0) return null;
  return (
    <section aria-labelledby="queue-invites-title" className="flex flex-col gap-4">
      <Heading level={2} id="queue-invites-title">
        收到的小隊邀請
      </Heading>
      <ul className="border-t border-line">
        {invites.map((invite) => (
          <li key={invite.id} className="flex flex-wrap items-center justify-between gap-4 border-b border-line py-3">
            <span className="text-body text-ink">
              {invite.from.nickname} 的小隊（{invite.size} 人）
            </span>
            <span className="flex flex-wrap gap-3">
              <ActionButton action={acceptQueueInviteAction.bind(null, invite.id)} label="加入" />
              <ActionButton action={declineQueueInviteAction.bind(null, invite.id)} label="婉拒" secondary />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The signed-in member's queue: their match, a pop, their party, or how to start. */
function MemberQueue({ queue }: { queue: QueueView }) {
  if (queue.match) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p className="text-lead text-ink">你的排隊對戰已經開場：{queue.match.title}</p>
        <CtaLink href={`/matches/${queue.match.id}`} label="前往比賽室" />
      </div>
    );
  }
  if (queue.access !== "allowed" && !queue.party) {
    return <p className="text-lead text-ink">{ACCESS_TEXT[queue.access]}</p>;
  }
  return (
    <div className="flex flex-col gap-12">
      {queue.serversDown && queue.access === "allowed" && (
        <p role="note" className="border-l-2 border-signal pl-4 text-body text-ink">
          內戰伺服器維修中，修好後才會成局。現在仍可以排隊，修好就會開始配對。
        </p>
      )}
      {queue.pop && <PopPanel pop={queue.pop} />}
      {queue.party ? (
        <PartyPanel queue={queue} />
      ) : (
        <div className="flex flex-col items-start gap-3">
          <p className="text-body text-ink-secondary">先建立小隊：單人排隊就是只有你的小隊，之後也能邀請好友加入。</p>
          <ActionButton action={createQueuePartyAction} label="建立排隊小隊" />
        </div>
      )}
      <ReceivedInvites invites={queue.invites} />
      <NotificationOptIn />
    </div>
  );
}

/** The lobby's main button: sign in for visitors, link Steam for members without it, else none. */
function lobbyAction(queue: QueueView | null) {
  if (!queue) return <CtaLink href="/member/login" label="登入會員後排隊" />;
  if (queue.access === "no-steam") return <CtaLink href="/member" label="前往綁定 Steam" />;
  return undefined;
}

/** The CS2 排隊 tab, the CS2 lobby (spec scrim-matchmaking 排隊頁). */
export default async function QueuePage() {
  // The lobby's reads run together; live and recent results failing only empty their own block.
  const [queue, maps, liveMatches, recent] = await Promise.all([
    fetchMemberQueue(),
    fetchCsMaps(),
    fetchLiveScrims().catch(() => null),
    fetchRecentScrims().catch(() => null),
  ]);
  const pool = queue
    ? { enabled: queue.enabled, players: queue.pool.players, needed: queue.needed, servers: queue.servers }
    : await fetchPublicQueue();
  const live = queue !== null && (queue.party?.queuedAt != null || queue.pop !== null);

  return (
    <main id="main">
      <Section spacing="tight" labelledBy="page-title">
        <PageHeader eyebrow="QUEUE / CS2" title="排隊" description={DESCRIPTION} />
        <GameTabs game={GAME_PAGES.cs2} current="/games/cs2/queue" />
      </Section>

      <Section spacing="none" className="pb-section">
        <div className="flex flex-col gap-16">
          <QueueLobbyHero
            maps={maps}
            enabled={pool.enabled}
            players={pool.players}
            needed={pool.needed}
            servers={pool.servers}
            action={lobbyAction(queue)}
          />
          {queue ? (
            <div className="flex flex-col gap-10">
              <QueueLive
                active={live}
                popId={queue.pop?.id ?? null}
                matchHref={queue.match ? `/matches/${queue.match.id}` : null}
              />
              <MemberQueue queue={queue} />
            </div>
          ) : (
            <p className="text-body text-ink-secondary">
              排隊只開放已綁定 Steam 的會員；以 Steam 登入的訪客仍可報名一般場次。
            </p>
          )}
          <LiveMatches matches={liveMatches} />
          <RecentMatches matches={recent} />
        </div>
      </Section>
    </main>
  );
}
