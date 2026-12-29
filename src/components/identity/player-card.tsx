"use client";

import { UserPlus, X } from "lucide-react";
import { type ReactNode, useActionState, useEffect, useId, useState } from "react";
import { AvatarImage } from "@/components/avatar/avatar-image";
import { IceCreamIcon } from "@/components/brand/ice-cream-icon";
import { TextLink } from "@/components/brand/text-link";
import { frameRow } from "@/components/cosmetics/frame";
import { MemberTitleTag } from "@/components/cosmetics/member-title-tag";
import { OpenFriendsButton } from "@/components/friends/open-friends-button";
import { FaceThumb } from "@/components/identity/face-thumb";
import { type CardFriendAction, useCardFriendAction } from "@/components/identity/player-card-actions";
import { FormMessage, SubmitButton } from "@/components/member/form-controls";
import { cn } from "@/lib/utils";
import type { PlayerIdentityView } from "@/types/identity";
import type { MemberActionState } from "@/types/member";
import type { PlayerCard } from "@/types/player-card";
import { iceCreamName } from "@/utils/ice-cream-events";

/** The secondary button look of the friend forms (not imported: that module loads Server Actions). */
const secondaryButtonClasses = cn(
  "inline-flex items-center justify-center gap-2 rounded-sm border border-line-strong px-4 py-2 text-body text-ink",
  "hover:border-signal focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
);

type Load = { state: "idle" | "loading" | "failed" } | { state: "loaded"; card: PlayerCard };

/**
 * The face (or the podium's whole avatar) as the button that opens the member's player card (spec
 * player-card 打開玩家名片), with the card as a native popover beside it: it opens and closes without
 * JavaScript, and the browser gives focus back to the face. The card first shows what the row already
 * has; on its first opening it reads the whole card through the site's relay. Anyone else's picture
 * stays as it is (`hasPlayerCard()`), so callers wrap only members.
 */
export function PlayerCardTrigger({
  identity,
  children,
  className,
}: {
  identity: PlayerIdentityView & { cardRef: string };
  /** The picture, aria-hidden: the button's name says whose card it opens. */
  children: ReactNode;
  className?: string;
}) {
  const id = `player-card-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [load, setLoad] = useState<Load>({ state: "idle" });

  const fetchCard = async () => {
    setLoad((current) => (current.state === "loaded" ? current : { state: "loading" }));
    try {
      const answer = await fetch(`/player-cards/${encodeURIComponent(identity.cardRef)}`, { cache: "no-store" });
      if (!answer.ok) throw new Error(String(answer.status));
      setLoad({ state: "loaded", card: (await answer.json()) as PlayerCard });
    } catch {
      setLoad((current) => (current.state === "loaded" ? current : { state: "failed" }));
    }
  };

  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        aria-label={`查看 ${identity.nickname} 的玩家名片`}
        data-player-card-trigger
        className={cn(
          "relative z-10 inline-flex shrink-0 cursor-pointer rounded-xs",
          "hover:ring-2 hover:ring-signal focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none",
          className,
        )}
      >
        {children}
      </button>
      <div
        id={id}
        popover="auto"
        role="dialog"
        aria-labelledby={`${id}-title`}
        className="player-card"
        data-player-card
        onToggle={(event) => {
          if ((event as unknown as ToggleEvent).newState === "open" && load.state !== "loaded") void fetchCard();
        }}
      >
        <header className="flex items-center justify-between gap-4 border-b border-line-subtle px-5 py-3">
          <h2 id={`${id}-title`} className="text-lead text-ink">
            玩家名片
          </h2>
          <button
            type="button"
            popoverTarget={id}
            popoverTargetAction="hide"
            aria-label="關閉"
            className="legal-dialog-close -mr-2 inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-transparent text-ink-secondary hover:border-signal hover:text-ink focus-visible:border-signal"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </header>
        <div className="player-card-body">
          <PlayerCardBody identity={identity} load={load} onChanged={() => void fetchCard()} />
        </div>
      </div>
    </>
  );
}

/**
 * The whole card already read on the server, laid on a page instead of in a dialog (spec player-card
 * 會員頁與好友頁的名片): the member's own on the overview and a friend's on the friend page. It has no
 * actions, since those pages are where the card's actions would lead.
 */
export function PlayerCardPanel({ card, className }: { card: PlayerCard; className?: string }) {
  const identity = { ...card.identity, cardRef: card.identity.cardRef ?? "" };
  return (
    <div className={cn("max-w-md", className)} data-player-card-panel>
      <PlayerCardBody identity={identity} load={{ state: "loaded", card }} onChanged={() => {}} inline />
    </div>
  );
}

/** The card's content: the row's basics until the whole card is read, then the whole card. */
export function PlayerCardBody({
  identity,
  load,
  onChanged,
  inline = false,
}: {
  identity: PlayerIdentityView & { cardRef: string };
  load: Load;
  onChanged: () => void;
  /** On a page, already read: no JavaScript note and no actions. */
  inline?: boolean;
}) {
  const card = load.state === "loaded" ? load.card : null;
  const shown = card?.identity ?? identity;
  const framed = frameRow(shown.frame, "flex flex-col items-center gap-3 rounded-sm px-4 py-5 text-center");
  return (
    <div className="flex flex-col gap-5">
      <div {...framed} className={cn(framed.className, !shown.frame && "border border-line")} data-player-card-head>
        {card ? (
          <AvatarImage avatar={card.avatar} className="size-40 rounded-xs" />
        ) : (
          <FaceThumb src={identity.faceUrl} size={96} eager className="size-24" />
        )}
        <span className="text-h3 text-ink [overflow-wrap:anywhere]">{shown.nickname}</span>
        {shown.memberTitle && <MemberTitleTag look={shown.memberTitle} />}
      </div>

      {!inline && (
        <noscript>
          <p className="text-caption text-ink-muted">完整名片（頭像、數據與冰炫風展示）需要 JavaScript。</p>
        </noscript>
      )}
      {load.state === "loading" && (
        <p role="status" className="text-caption text-ink-muted">
          讀取中…
        </p>
      )}
      {load.state === "failed" && (
        <p role="status" className="text-caption text-ink-muted">
          名片暫時無法載入，請稍後再試。
        </p>
      )}

      {card && (
        <>
          <CardStats card={card} />
          {card.iceShowcase.length > 0 && (
            <section aria-label="冰炫風展示" className="flex flex-col gap-2" data-player-card-ice>
              <h3 className="text-caption text-ink-muted">冰炫風展示</h3>
              <ul className="grid grid-cols-3 gap-3">
                {card.iceShowcase.map((ice) => (
                  <li key={ice.id} className="flex flex-col items-center gap-1 text-center">
                    <IceCreamIcon className="size-12 text-ink-secondary" look={ice.cup} />
                    <span className="font-mono text-caption text-ink tabular-nums">{iceCreamName(ice.serial)}</span>
                    <span className="text-meta text-ink-muted [overflow-wrap:anywhere]">{ice.issuerName} 發行</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {!inline && <CardActions card={card} cardRef={identity.cardRef} onChanged={onChanged} />}
        </>
      )}
    </div>
  );
}

function CardStats({ card: { stats, wallAdoptions } }: { card: PlayerCard }) {
  const rows: { label: string; value: string }[] = [];
  if (stats.cs2) {
    rows.push({ label: "CS2 評分", value: String(stats.cs2.rating) });
    rows.push({ label: "CS2 場次", value: `${stats.cs2.matches} 場・勝 ${stats.cs2.wins}` });
  }
  if (stats.ac) rows.push({ label: "賽車出賽", value: `${stats.ac.starts} 次・分站冠軍 ${stats.ac.wins}` });
  if (stats.legends) rows.push({ label: "傳奇榜", value: `第 ${stats.legends.place} 名・${stats.legends.points} 分` });
  if (wallAdoptions) rows.push({ label: "塗鴉牆", value: `許願被採納 ${wallAdoptions} 次` });
  if (rows.length === 0) return null;
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-y border-line-subtle py-3" data-player-card-stats>
      {rows.map((row) => (
        <div key={row.label} className="contents">
          <dt className="text-caption text-ink-muted">{row.label}</dt>
          <dd className="text-right font-mono text-body text-ink tabular-nums">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** What the viewer can do here (spec player-card 名片的版面與操作); the backend decides the relation. */
function CardActions({ card, cardRef, onChanged }: { card: PlayerCard; cardRef: string; onChanged: () => void }) {
  const viewer = card.viewer;
  const line = "text-body";
  if (!viewer) {
    return (
      <p className={line}>
        <TextLink href="/member/login">登入會員後可以加好友</TextLink>
      </p>
    );
  }
  switch (viewer.relation) {
    case "self":
      return (
        <p className={line}>
          <TextLink href="/member">前往會員頁</TextLink>
        </p>
      );
    case "friend":
      return viewer.friendHref ? (
        <p className={line}>
          <TextLink href={viewer.friendHref}>查看好友頁</TextLink>
        </p>
      ) : null;
    case "sent":
      return <p className="text-body text-ink-secondary">已送出好友邀請，等待對方回覆。</p>;
    case "received":
      return <OpenFriendsButton className={secondaryButtonClasses}>打開好友側欄回覆</OpenFriendsButton>;
    default:
      return <AddFriendFromCard cardRef={cardRef} onChanged={onChanged} />;
  }
}

function AddFriendFromCard({ cardRef, onChanged }: { cardRef: string; onChanged: () => void }) {
  const requestFriend = useCardFriendAction();
  return requestFriend ? <AddFriendForm request={requestFriend} cardRef={cardRef} onChanged={onChanged} /> : null;
}

function AddFriendForm({
  request,
  cardRef,
  onChanged,
}: {
  request: CardFriendAction;
  cardRef: string;
  onChanged: () => void;
}) {
  const [state, action, pending] = useActionState<MemberActionState, FormData>(request, {});
  useEffect(() => {
    if (state.ok) onChanged();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per answer
  }, [state]);
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="cardRef" value={cardRef} />
      <SubmitButton pending={pending} className="self-start">
        <UserPlus aria-hidden="true" className="size-4" />
        加好友
      </SubmitButton>
      <FormMessage state={state.fields?.cardRef ? { ok: false, message: state.fields.cardRef } : state} />
    </form>
  );
}
