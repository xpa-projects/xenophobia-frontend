import { Crown } from "lucide-react";
import type { ReactNode } from "react";
import { PlayerIdentity } from "@/components/identity/player-identity";
import { IceShowcaseStrip } from "@/components/ice-cream/ice-showcase-strip";
import type { CosmeticLook } from "@/types/cosmetic";
import type { IceShowcaseItem } from "@/types/ice-cream";
import type { PlayerIdentityView } from "@/types/identity";
import { identityOrLegacy } from "@/utils/player-identity";

/**
 * One player in the scrim room (roster, team columns, candidates) as an M identity (spec
 * player-identity-display 社群名單的身分單元): the face, the nickname over the equipped title and the
 * whole player frame; the captain mark and anything passed as `below` (stats, rating change) under the
 * name, the shown ice creams beside it, the rating at the end. The frame is the unit's own, so rows do
 * not frame themselves; every unit keeps the same room around it, worn or not.
 */
export function PlayerLineItems({
  player,
  rating,
  below,
}: {
  player: {
    name: string;
    isCaptain?: boolean;
    memberTitle?: CosmeticLook | null;
    frame?: CosmeticLook | null;
    iceShowcase?: IceShowcaseItem[];
    identity?: PlayerIdentityView;
  };
  /** Left out for visitors. */
  rating?: number;
  below?: ReactNode;
}) {
  const captain = player.isCaptain ? (
    <span className="inline-flex items-center gap-1 text-caption text-ink-secondary">
      <Crown aria-hidden="true" className="size-4 shrink-0 text-signal" />
      隊長
    </span>
  ) : null;
  return (
    <PlayerIdentity
      identity={identityOrLegacy(player, "member")}
      density="M"
      setting="community"
      className="text-body text-ink"
      showcase={<IceShowcaseStrip items={player.iceShowcase} />}
      below={
        captain || below ? (
          <>
            {captain}
            {below}
          </>
        ) : undefined
      }
      trailing={
        rating !== undefined ? (
          <span className="font-mono text-label whitespace-nowrap text-ink-secondary tabular-nums">{rating}</span>
        ) : undefined
      }
    />
  );
}
