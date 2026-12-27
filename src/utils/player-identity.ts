import type { CosmeticLook } from "@/types/cosmetic";
import type { IdentityKind, PlayerIdentityView } from "@/types/identity";

/**
 * How much a player identity shows (spec player-identity-display 身分單元的四級密度). The density is the
 * room a list gives, never a quality grade of the cosmetics: L a card, M a roster row, S a dense table
 * row, XS a mention inside text. Display rules only; who someone is and what they wear is the backend's.
 */
export type IdentityDensity = "L" | "M" | "S" | "XS";

/**
 * Where the identity sits: `community` (cards and roster rows, the scrim room included), `ac-dense`
 * (Assetto Corsa result and lap rows), `cs2-table` (the CS2 scoreboard), `inline` (a mention in text).
 */
export type IdentitySetting = "community" | "ac-dense" | "cs2-table" | "inline";

export type IdentityParts = {
  /** The whole avatar (L) or the face thumbnail. */
  avatar: "full" | "face";
  title: boolean;
  /** The player frame, drawn whole with its template and animation, or not at all. */
  frame: boolean;
  /** The ice cream showcase (the scrim room's M rows and L cards). */
  showcase: boolean;
};

/** The avatar's side in pixels, narrow screens first (spec player-identity-display). */
export const IDENTITY_AVATAR_SIZE: Record<IdentityDensity, { narrow: number; wide: number }> = {
  L: { narrow: 96, wide: 112 },
  M: { narrow: 40, wide: 44 },
  S: { narrow: 24, wide: 28 },
  XS: { narrow: 20, wide: 20 },
};

/** What an identity shows at a density in a setting: the spec's table, cell by cell. */
export function identityParts(density: IdentityDensity, setting: IdentitySetting): IdentityParts {
  const dressed = density !== "XS" && setting !== "cs2-table" && setting !== "inline";
  return {
    avatar: density === "L" ? "full" : "face",
    title: dressed,
    frame: dressed,
    showcase: density === "L" || (density === "M" && setting === "community"),
  };
}

/**
 * The backend's identity for a listed row, or (an older backend during a deploy) one put together from
 * the row's old fields: no face, the title and frame it sent, `member` when it carried looks or the list
 * only holds members. Display only; who someone is stays the backend's decision.
 */
export function identityOrLegacy(
  row: {
    identity?: PlayerIdentityView | null;
    nickname?: string;
    name?: string;
    memberTitle?: CosmeticLook | null;
    frame?: CosmeticLook | null;
  },
  fallbackKind: IdentityKind,
): PlayerIdentityView {
  if (row.identity) return row.identity;
  const memberTitle = row.memberTitle ?? null;
  const frame = row.frame ?? null;
  return {
    kind: memberTitle || frame ? "member" : fallbackKind,
    nickname: row.nickname ?? row.name ?? "",
    faceUrl: null,
    memberTitle,
    frame,
    cardRef: null,
  };
}
