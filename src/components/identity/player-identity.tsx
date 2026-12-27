import type { ReactNode } from "react";
import { AvatarImage } from "@/components/avatar/avatar-image";
import { TextLink } from "@/components/brand/text-link";
import { frameRow } from "@/components/cosmetics/frame";
import { MemberTitleTag } from "@/components/cosmetics/member-title-tag";
import { FaceThumb } from "@/components/identity/face-thumb";
import { PlayerCardTrigger } from "@/components/identity/player-card";
import { cn } from "@/lib/utils";
import type { AvatarView } from "@/types/avatar";
import type { PlayerIdentityView } from "@/types/identity";
import {
  IDENTITY_AVATAR_SIZE,
  type IdentityDensity,
  type IdentitySetting,
  identityParts,
} from "@/utils/player-identity";
import { hasPlayerCard } from "@/utils/player-card";

/** The avatar's box per density: 2px corners, a step smaller on narrow screens. */
const AVATAR_BOX: Record<IdentityDensity, string> = {
  L: "size-24 md:size-28",
  M: "size-10 md:size-11",
  S: "size-6 md:size-7",
  XS: "size-5",
};

/** The words naming who someone is when they are not a member (spec player-identity-display 特殊身分的呈現). */
const KIND_LABEL: Partial<Record<PlayerIdentityView["kind"], string>> = { guest: "訪客", nonmember: "非會員車手" };

/**
 * One listed person (spec player-identity-display): the avatar, the nickname as text, and by density and
 * setting the title, the player frame and the ice cream showcase (`identityParts()`). A frame is drawn
 * whole through `frameRow()` or not at all, never a stand-in; every row of a list that may show frames
 * keeps the same 12px around it, worn or not, so nothing overlaps or jumps. Slots: `trailing` (ratings,
 * values, actions) at the end, `below` (captain and other states) under the name, `showcase` (ice creams).
 * The slots sit above the frame, which never takes a click.
 */
export function PlayerIdentity({
  identity,
  density,
  setting,
  avatar,
  trailing,
  below,
  showcase,
  href,
  kindLabel,
  avatarClassName,
  layout = "row",
  className,
}: {
  identity: PlayerIdentityView;
  density: IdentityDensity;
  setting: IdentitySetting;
  /** The whole avatar, for an L card (no thumbnail is big enough there). */
  avatar?: AvatarView | null;
  trailing?: ReactNode;
  below?: ReactNode;
  showcase?: ReactNode;
  /** Links the nickname (a friend's page); the slots keep their own links and buttons. */
  href?: string;
  /** The words naming a non-member here (default 訪客／非會員車手; a party list says 非會員). */
  kindLabel?: string;
  /** Overrides the avatar box (the podium's smaller 2nd and 3rd places). */
  avatarClassName?: string;
  /** `stack`: the avatar over the name and title, all centred (the podium); `row` everywhere else. */
  layout?: "row" | "stack";
  className?: string;
}) {
  const parts = identityParts(density, setting);
  const label =
    identity.kind === "member" || identity.kind === "deleted" ? null : (kindLabel ?? KIND_LABEL[identity.kind]);
  const kindNote = label && label !== identity.nickname ? label : null;
  const image =
    parts.avatar === "full" ? (
      <AvatarImage avatar={avatar} className={cn(AVATAR_BOX.L, "rounded-xs", avatarClassName)} />
    ) : (
      <FaceThumb
        src={identity.faceUrl}
        size={IDENTITY_AVATAR_SIZE[density].wide}
        className={cn(AVATAR_BOX[density], avatarClassName)}
      />
    );
  // A member's picture opens their player card (spec player-card 打開玩家名片); anyone else's is decoration.
  const picture = hasPlayerCard(identity) ? <PlayerCardTrigger identity={identity}>{image}</PlayerCardTrigger> : image;
  const name = href ? (
    <TextLink href={href} className="truncate text-ink">
      {identity.nickname}
    </TextLink>
  ) : (
    <span className="truncate">{identity.nickname}</span>
  );

  if (density === "XS") {
    return (
      <span
        data-identity="XS"
        className={cn("inline-flex items-center gap-1 align-middle whitespace-nowrap", className)}
      >
        {picture}
        {href ? <TextLink href={href}>{identity.nickname}</TextLink> : <span>{identity.nickname}</span>}
        {kindNote && <span className="text-caption text-ink-muted">（{kindNote}）</span>}
      </span>
    );
  }

  const title = parts.title ? <MemberTitleTag look={identity.memberTitle} /> : null;
  const note = kindNote ? (
    <span data-identity-kind className={cn("text-ink-muted", density === "S" ? "text-meta" : "text-caption")}>
      {kindNote}
    </span>
  ) : null;
  const stacked = layout === "stack";
  const unit = cn(
    "flex items-center rounded-sm px-2 py-1",
    stacked && "flex-col text-center",
    density === "L" ? "gap-4" : density === "M" ? "gap-3" : "gap-2",
    className,
  );
  // Every row that may show frames gets the widest frame's 12px, whatever this one wears.
  const framed = parts.frame ? frameRow(identity.frame, unit) : { className: unit };
  return (
    <div data-identity={density} {...framed} className={cn(framed.className, parts.frame && "my-3")}>
      {picture}
      <div
        className={cn(
          "relative z-10 flex min-w-0",
          density === "S"
            ? "flex-wrap items-center gap-x-2"
            : cn("max-w-full flex-col justify-center", stacked ? "items-center" : "items-start"),
        )}
      >
        <span className={cn("flex max-w-full min-w-0 flex-wrap items-center gap-x-2", stacked && "justify-center")}>
          {name}
          {density === "S" && title}
          {note}
        </span>
        {density !== "S" && title}
        {below}
      </div>
      {parts.showcase && showcase}
      {trailing && <div className="relative z-10 ml-auto flex shrink-0 items-center gap-2">{trailing}</div>}
    </div>
  );
}
