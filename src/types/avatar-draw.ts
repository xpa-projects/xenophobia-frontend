import type { AvatarCanvas } from "./avatar";
import type { MemberActionState } from "./member";

/** The rarities of draw parts, lowest first (the backend's codes; names in utils/avatar-draws.ts). */
export type AvatarRarity = "common" | "fine" | "rare" | "epic" | "legendary";

/** How a draw is decided: by the rates, the small pity (小保底) or the big one (大保底, the member picks). */
export type DrawMethod = "normal" | "small" | "big";

export type DrawPart = {
  id: string;
  name: string;
  slot: string;
  slotLabel: string;
  rarity: AvatarRarity;
  imageUrl: string;
  /** The base picture it is drawn over; null for none. */
  backdrop: string | null;
  /** The character it is drawn for; null = any. */
  baseName: string | null;
  featured: boolean;
};

/** An open pool on /shop/draws (spec avatar-draws). */
export type DrawPoolSummary = {
  id: string;
  title: string;
  kind: "all" | "base" | "slot" | "event";
  /** The character or slot it is about; null for the other kinds. */
  scopeName: string | null;
  price: number;
  endsAt: string | null;
  smallPity: number | null;
  bigPity: number | null;
  partCount: number;
  /** null for visitors. */
  ownedCount: number | null;
  highlights: DrawPart[];
};

/** GET /api/avatar-draws/:id. Every chance is percent, computed by the backend for this viewer's next draw. */
export type DrawPool = DrawPoolSummary & {
  canvas: AvatarCanvas;
  topRarity: AvatarRarity | null;
  /** The rarities in the pool, rarest first; a null chance = the next draw is the member's own pick. */
  tiers: { rarity: AvatarRarity; partCount: number; chance: number | null }[];
  parts: (DrawPart & { owned: boolean; chance: number | null })[];
  member: {
    balance: number;
    /** Which draw the next one is; sent back with it. */
    number: number;
    method: DrawMethod;
    smallLeft: number | null;
    bigLeft: number | null;
    complete: boolean;
  } | null;
};

export type DrawResult = {
  method: DrawMethod;
  part: DrawPart;
  /** The character it needs that the member cannot use yet. */
  needsBase: string | null;
};

/** One line of the member's own draws, with the names of then. */
export type DrawRecord = {
  id: string;
  poolTitle: string;
  number: number;
  partName: string;
  rarity: AvatarRarity;
  method: DrawMethod;
  price: number;
  createdAt: string;
};

export type DrawHistory = { items: DrawRecord[]; total: number; page: number; pageSize: number };

/** A draw's answer: the part, or the backend's refusal. */
export type DrawActionState = MemberActionState & { result?: DrawResult };
