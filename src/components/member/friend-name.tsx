import type { ReactNode } from "react";
import { PlayerIdentity } from "@/components/identity/player-identity";
import type { CosmeticLook } from "@/types/cosmetic";
import type { PlayerIdentityView } from "@/types/identity";
import { identityOrLegacy } from "@/utils/player-identity";

/** A friend's page on the member area. */
export const friendHref = (memberId: string) => `/member/friends/${encodeURIComponent(memberId)}`;

/**
 * A friend wherever the member's friends are listed, as an M identity (spec member-friends 好友的稱號):
 * the face, the nickname (linked to their page when `href` is given) over the equipped title, the whole
 * frame, then under it the viewer's own private note (announced as 備註) and anything in `below`.
 */
export function FriendIdentity({
  person,
  note,
  href,
  below,
  trailing,
}: {
  person: { nickname: string; memberTitle?: CosmeticLook | null; identity?: PlayerIdentityView };
  note?: string | null;
  href?: string;
  below?: ReactNode;
  trailing?: ReactNode;
}) {
  const memo = note ? (
    <span className="text-body break-all text-ink-secondary">
      <span className="sr-only">備註：</span>
      {note}
    </span>
  ) : null;
  return (
    <PlayerIdentity
      identity={identityOrLegacy(person, "member")}
      density="M"
      setting="community"
      href={href}
      className="min-w-0 text-lead text-ink"
      below={
        memo || below ? (
          <>
            {memo}
            {below}
          </>
        ) : undefined
      }
      trailing={trailing}
    />
  );
}
