import type { PlayerIdentityView } from "@/types/identity";
import type { AvatarView } from "./avatar";
import type { CosmeticLook } from "./cosmetic";

/** One place on a board: only the place, the member's nickname and the number are public. */
export type LegendEntry = {
  rank: number;
  nickname: string;
  /** The equipped title (spec member-cosmetics); null or missing when none. */
  memberTitle?: CosmeticLook | null;
  /** The person as every list shows them (spec player-identity-display); missing from an older backend. */
  identity?: PlayerIdentityView;
  value: number;
};

export type LegendBoard = {
  /** Backend board code, e.g. "scrim-rating"; new codes may appear without a frontend change. */
  code: string;
  /** The admins' (or default) catchy title, e.g. 「戰力天梯」. */
  title: string;
  /** What is counted, e.g. 「CS 內戰分數」; never changes. */
  metric: string;
  unit: string;
  countsTowardOverall: boolean;
  entries: LegendEntry[];
};

/** GET /api/legends: the overall ranking (points) and the boards in the admins' order. */
export type Legends = {
  overall: {
    title: string;
    entries: Array<{
      rank: number;
      nickname: string;
      memberTitle?: CosmeticLook | null;
      identity?: PlayerIdentityView;
      /** Only overall places 1–3: the whole avatar for the podium (no helmet); missing from an older backend. */
      avatar?: AvatarView;
      points: number;
    }>;
  };
  boards: LegendBoard[];
};

/** GET /api/member/legends: the member's own places, never anyone else's. */
export type MemberLegendStanding = {
  /** false when an admin took the member off the boards (then overall is null and boards empty). */
  inLegends: boolean;
  overall: { title: string; rank: number | null; points: number; gapToPrevious: number | null } | null;
  /** Boards where the member has a value, in the admins' order, counting toward the overall or not. */
  boards: {
    code: string;
    title: string;
    metric: string;
    unit: string;
    countsTowardOverall: boolean;
    /** The full place, not cut at 10th. */
    rank: number;
    value: number;
    /** How much more reaches the first 10 places; null when already there. */
    gapToTop: number | null;
  }[];
};
