import type { ReactNode } from "react";
import {
  acceptMatchInviteAction,
  answerFriendRequestAction,
  dismissMatchInviteAction,
  removeFriendAction,
} from "@/app/member/actions";
import { CONFIRM_TRIGGER_CLASSES, ConfirmDialog } from "@/components/brand/confirm-dialog";
import { MetaLabel } from "@/components/brand/meta-label";
import { TextLink } from "@/components/brand/text-link";
import { MATCH_STATUS_TEXT } from "@/components/match/match-status";
import { AddFriendForm, FriendActionButton } from "@/components/member/friend-forms";
import { FriendIdentity, friendHref } from "@/components/member/friend-name";
import type { FriendPerson, FriendsOverview, MatchInvite } from "@/types/friends";

/**
 * Everything of the friends feature in one column, for the friends sidebar: what waits for the
 * member first (scrim invites, requests received; left out when empty), then the friends, then the
 * member's own number with the add form, then the requests sent (left out when empty). Every action
 * is a form bound here, in a Server Component, so all of it works without JavaScript. Others are
 * only shown by nickname, member code and whether Steam is linked; a friend's nickname opens their
 * page, and the member's own note follows it.
 */
export function FriendsSidebarContent({ overview }: { overview: FriendsOverview }) {
  return (
    <div className="flex flex-col gap-8">
      {overview.matchInvites.length > 0 && (
        <FriendsSection id="friends-panel-match-invites" title="內戰場次邀請">
          {overview.matchInvites.map((invite) => (
            <MatchInviteRow key={invite.id} invite={invite} />
          ))}
        </FriendsSection>
      )}

      {overview.incoming.length > 0 && (
        <FriendsSection id="friends-panel-incoming" title="收到的好友邀請">
          {overview.incoming.map((request) => (
            <PersonRow key={request.id} person={request.member}>
              <FriendActionButton
                action={answerFriendRequestAction.bind(null, request.id, "accept")}
                label="接受"
                primary
              />
              <FriendActionButton action={answerFriendRequestAction.bind(null, request.id, "decline")} label="拒絕" />
            </PersonRow>
          ))}
        </FriendsSection>
      )}

      <FriendsSection
        id="friends-panel-list"
        title="好友清單"
        empty="目前沒有好友，在下方輸入朋友的會員編號就能送出邀請。"
      >
        {overview.friends.map((friend) => (
          <PersonRow key={friend.memberId} person={friend} href={friendHref(friend.memberId)} memo={friend.note}>
            <RemoveFriendButton memberId={friend.memberId} nickname={friend.nickname} />
          </PersonRow>
        ))}
      </FriendsSection>

      <section aria-labelledby="friends-panel-add" className="flex flex-col gap-4">
        <h3 id="friends-panel-add" className="font-heading text-h3 text-ink">
          加好友
        </h3>
        <dl className="flex flex-col gap-1">
          <dt>
            <MetaLabel>我的會員編號</MetaLabel>
          </dt>
          <dd className="font-mono text-h2 text-ink tabular-nums">{overview.memberCode ?? "—"}</dd>
        </dl>
        <p className="text-body text-ink-secondary">把會員編號告訴朋友，或輸入朋友的會員編號送出好友邀請。</p>
        <AddFriendForm />
      </section>

      {overview.outgoing.length > 0 && (
        <FriendsSection id="friends-panel-outgoing" title="送出的好友邀請">
          {overview.outgoing.map((request) => (
            <PersonRow key={request.id} person={request.member} note="等待對方回覆">
              <FriendActionButton action={answerFriendRequestAction.bind(null, request.id, "withdraw")} label="收回" />
            </PersonRow>
          ))}
        </FriendsSection>
      )}
    </div>
  );
}

/**
 * 刪除 on a friend's row: a second confirmation saying what goes with the friendship (the two are
 * no longer friends, pending scrim invites between them lapse, both notes are deleted). A native
 * popover opened from inside the sidebar, so the sidebar stays open behind it.
 */
function RemoveFriendButton({ memberId, nickname }: { memberId: string; nickname: string }) {
  const dialog = `remove-friend-${memberId}`;
  return (
    <>
      <button type="button" popoverTarget={dialog} className={CONFIRM_TRIGGER_CLASSES}>
        刪除
      </button>
      <ConfirmDialog
        id={dialog}
        title="刪除好友"
        confirm={<FriendActionButton action={removeFriendAction.bind(null, memberId)} label="確認刪除" primary />}
      >
        <p className="text-ink">要刪除好友「{nickname}」嗎？</p>
        <p>
          你們兩人都不再是好友，之後要重新送出邀請；你們之間還沒處理的內戰場次邀請一併失效，互相寫的好友備註也一併刪除。
        </p>
      </ConfirmDialog>
    </>
  );
}

/** A titled list with its count; an empty one says so in words (nobody there is a real state, not missing content). */
function FriendsSection({
  id,
  title,
  empty,
  children,
}: {
  id: string;
  title: string;
  empty?: string;
  children: ReactNode[];
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <h3 id={id} className="font-heading text-h3 text-ink">
        {title}
        {children.length > 0 && (
          <span className="ml-3 font-mono text-label text-ink-secondary tabular-nums">{children.length}</span>
        )}
      </h3>
      {children.length === 0 ? (
        <p className="text-body text-ink-secondary">{empty}</p>
      ) : (
        <ul aria-labelledby={id} className="border-t border-line">
          {children}
        </ul>
      )}
    </section>
  );
}

function PersonRow({
  person,
  note,
  href,
  memo,
  children,
}: {
  person: FriendPerson;
  /** A status line, e.g. 等待對方回覆. */
  note?: string;
  /** The friend's page (friends only). */
  href?: string;
  /** The member's own private note about this friend. */
  memo?: string | null;
  children: ReactNode;
}) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line py-2">
      <div className="min-w-0 flex-1">
        <FriendIdentity
          person={person}
          note={memo}
          href={href}
          below={
            <span className="flex flex-wrap gap-x-4 gap-y-1">
              <MetaLabel>{person.memberCode ?? "—"}</MetaLabel>
              {!person.hasSteam && <MetaLabel>尚未綁定 Steam</MetaLabel>}
              {note && <MetaLabel>{note}</MetaLabel>}
            </span>
          }
        />
      </div>
      <div className="flex flex-wrap items-start gap-3">{children}</div>
    </li>
  );
}

function MatchInviteRow({ invite }: { invite: MatchInvite }) {
  const { match } = invite;
  return (
    <li className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 border-b border-line py-4">
      <div className="flex min-w-0 flex-col gap-1">
        <TextLink href={`/matches/${match.id}`} className="text-lead text-ink">
          {match.title}
        </TextLink>
        <FriendIdentity
          person={invite.from}
          note={invite.from.note}
          below={
            <span className="text-body text-ink-secondary">
              {invite.kind === "group" ? "邀你加入小隊" : "邀你報名這一場"}
            </span>
          }
        />
        <MetaLabel>
          {MATCH_STATUS_TEXT[match.status]}・{match.playerCount} / {match.rosterSize} 人
        </MetaLabel>
      </div>
      <div className="flex flex-wrap items-start gap-3">
        {invite.kind === "group" ? (
          <FriendActionButton action={acceptMatchInviteAction.bind(null, invite.id)} label="加入小隊" primary />
        ) : (
          <TextLink href={`/matches/${match.id}`} className="py-2 text-body text-ink">
            前往報名
          </TextLink>
        )}
        <FriendActionButton action={dismissMatchInviteAction.bind(null, invite.id)} label="略過" />
      </div>
    </li>
  );
}
