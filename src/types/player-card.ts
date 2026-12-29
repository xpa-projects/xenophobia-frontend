import type { AvatarView } from "@/types/avatar";
import type { IceShowcaseItem } from "@/types/ice-cream";
import type { PlayerIdentityView } from "@/types/identity";

/** How the signed-in viewer stands with the card's member (spec player-card 名片上的好友關係). */
export type CardRelation = "self" | "friend" | "sent" | "received" | "none";

/** A member's public card (the backend's PlayerCardView); never an id, number or SteamID. */
export type PlayerCard = {
  identity: PlayerIdentityView;
  avatar: AvatarView;
  iceShowcase: IceShowcaseItem[];
  stats: {
    cs2: { rating: number; matches: number; wins: number } | null;
    ac: { starts: number; wins: number } | null;
    legends: { place: number; points: number } | null;
  };
  /** Wishes on the members wall adopted under their name; only for members, null when none. */
  wallAdoptions?: number | null;
  /** null for visitors and Steam guests. */
  viewer: { relation: CardRelation; friendHref: string | null } | null;
};
