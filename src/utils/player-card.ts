import type { PlayerIdentityView } from "@/types/identity";

/**
 * Who has a player card (spec player-card 打開玩家名片): an active member the backend gave a card
 * reference. A plain module, since server components (PlayerIdentity, the scoreboard) decide with it too.
 */
export function hasPlayerCard(
  identity: PlayerIdentityView | null | undefined,
): identity is PlayerIdentityView & { cardRef: string } {
  return identity?.kind === "member" && Boolean(identity.cardRef);
}
