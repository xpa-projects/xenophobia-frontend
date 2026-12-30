import type { AvatarCanvas, AvatarLayer, AvatarView } from "./avatar";
import type { MemberActionState } from "./member";

/** The rarities of draw parts, lowest first (the backend's codes; names in utils/avatar-draws.ts). */
export type AvatarRarity = "common" | "fine" | "rare" | "epic" | "legendary";

/** What a pool's pages look like; the rules are the same for all. */
export type DrawTheme = "standard" | "tactical" | "racing" | "festive";

/** Where a pool stands: only an open one can be drawn from. */
export type DrawPoolStatus = "upcoming" | "open" | "ended";

/** How a draw is decided: by the rates, the small pity (小保底) or the big one (大保底, the member picks). */
export type DrawMethod = "normal" | "small" | "big";

export type DrawPart = {
  id: string;
  name: string;
  slot: string;
  slotLabel: string;
  rarity: AvatarRarity;
  imageUrl: string;
  /** The part drawn over its base, back to front (an older backend leaves it out). */
  picture?: AvatarLayer[];
  /** The base picture, only read when there is no `picture`; null for none. */
  backdrop: string | null;
  /** The character it is drawn for; null = any. */
  baseName: string | null;
  featured: boolean;
};

/** A pool on /shop/draws (spec avatar-draws). */
export type DrawPoolSummary = {
  id: string;
  title: string;
  kind: "all" | "base" | "slot" | "event";
  /** The character or slot it is about; null for the other kinds. */
  scopeName: string | null;
  status: DrawPoolStatus;
  /** A DrawTheme; a code added later looks like the standard one. */
  theme: string;
  /** null = the theme's own art. */
  keyVisualUrl: string | null;
  price: number;
  startsAt: string | null;
  endsAt: string | null;
  smallPity: number | null;
  bigPity: number | null;
  partCount: number;
  /** null for visitors. */
  ownedCount: number | null;
  highlights: DrawPart[];
};

/** The character on a pool's page (spec avatar-draws 完整角色展示, 試穿), dressed by the backend. */
export type DrawPreview = {
  /** look: one of the pool's outfits; me: the member's own avatar. */
  wearer: "look" | "me";
  look: number | null;
  name: string | null;
  baseName: string | null;
  tried: { id: string; name: string; slotLabel: string; rarity: string; owned: boolean } | null;
  avatar: AvatarView;
  /** Worn but not in this pool. */
  outside: { slotLabel: string; name: string }[];
};

/** GET /api/avatar-draws. */
export type DrawPools = {
  /** The open ones, ending soonest first. */
  pools: DrawPoolSummary[];
  /** Announced ones, then those that are over. */
  others: DrawPoolSummary[];
  /** The open pool shown first, in its first outfit. */
  spotlight: { poolId: string; look: DrawPreview | null } | null;
  /** Over all pools, a part in several counted once; ownedCount null for visitors. */
  collection: { partCount: number; ownedCount: number | null };
  /** null for visitors. */
  balance: number | null;
  canvas: AvatarCanvas;
};

/** One way to draw now, as the backend offers it. */
export type DrawOffer = {
  count: number;
  /** For all of them together. */
  price: number;
  balanceAfter: number | null;
  /** The points still missing; 0 when there are enough. */
  missing: number;
};

/** GET /api/avatar-draws/:id. Every chance is percent, computed by the backend for this viewer's next draw. */
export type DrawPool = DrawPoolSummary & {
  canvas: AvatarCanvas;
  topRarity: AvatarRarity | null;
  /** The rarities in the pool, rarest first; a null chance = the member's own pick, or a pool that is not open. */
  tiers: { rarity: AvatarRarity; partCount: number; chance: number | null; baseChance: number }[];
  looks: { name: string; baseName: string }[];
  /** A single draw, then the multi-draw when there is one; empty when nothing can be drawn. */
  actions: DrawOffer[];
  /** `baseChance`, here and in tiers: for someone who owns none of the pool, whatever its state. */
  parts: (DrawPart & { owned: boolean; chance: number | null; baseChance: number })[];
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

/** A draw's answer: the parts in the order drawn, or the backend's refusal. */
export type DrawActionState = MemberActionState & {
  results?: DrawResult[];
  /** Why a multi-draw stopped before all were drawn. */
  stopped?: string | null;
};
