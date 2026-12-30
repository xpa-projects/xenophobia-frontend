import type { CosmeticParams } from "@/types/cosmetic";

/** The shared canvas and the face square, in canvas pixels (decided by the backend, spec member-avatar). */
export type AvatarCanvas = {
  size: number;
  face: { x: number; y: number; size: number };
  /** The square of a face thumbnail with a worn helmet (older backends: missing). */
  helmetFace?: { x: number; y: number; size: number };
};

/** One picture of an avatar; hair has up to three (spec member-avatar 髮型的三張圖). */
export type AvatarLayer = {
  slot: string;
  /** Which picture it is: the slot's code, or hair-back / hair-shadow; missing = the slot's only one. */
  layer?: string;
  /** Its place back to front, from the backend; needed only where parts are put together here. */
  order?: number;
  imageUrl: string;
};

/**
 * The equipped helmet (spec member-avatar 頭像的頭盔層): its template, its params (palette merged),
 * the visor and where it is, drawn just before the foreground layer. Worn on the head the backend
 * leaves the hat out; held at the chest, the foreground.
 */
export type AvatarHelmetLayer = {
  template: string;
  params: CosmeticParams;
  visor: "down" | "up";
  /** An older backend leaves it out: then it is on the head. */
  placement?: "head" | "chest";
};

/** Where a worn helmet sits over a base (spec member-avatar 頭盔位置依基本角色調整); scale in percent. */
export type HelmetFit = { x: number; y: number; scale: number };

/** A member's avatar: layers back to front on the canvas, then the helmet. */
export type AvatarView = {
  canvas: AvatarCanvas;
  layers: AvatarLayer[];
  /** null = none; an older backend leaves it out. */
  helmet?: AvatarHelmetLayer | null;
  /** Its base's helmet position; an older backend leaves it out (= the default). */
  helmetFit?: HelmetFit;
};

/** GET /api/member/badge: what the header shows. */
export type MemberBadge = {
  points: number;
  /** The layers, plus the composed face thumbnail (older backends: missing; null = nothing to draw). */
  avatar: AvatarView & { faceUrl?: string | null };
};

export type AvatarPartOption = {
  id: string;
  name: string;
  imageUrl: string;
  /** Its own pictures (an older backend leaves them out). */
  layers?: AvatarLayer[];
  /** Bound slots: the base part it is drawn for; null = every base (an older backend leaves it out). */
  baseId?: string | null;
  /** The slot's default (bound slots: its base's, or every base's). */
  isDefault?: boolean;
  /** Base parts: where a worn helmet sits, for the live preview. */
  helmetFit?: HelmetFit;
};

/**
 * The slots whose parts may be drawn for one base and which each base remembers on its own (spec
 * member-avatar 部件綁定基本角色, 每個角色的衣櫃); mirrors the backend's BASE_BOUND_SLOTS.
 */
export const BASE_BOUND_SLOTS: readonly string[] = [
  "outfit",
  "blush",
  "nose",
  "mouth",
  "eyes",
  "hair",
  "glasses",
  "headwear",
];

/** One base's remembered choice of the bound slots: a part id or null (none). */
export type AvatarLookView = {
  baseId: string;
  parts: Record<string, string | null>;
};

export type AvatarSlotOptions = {
  key: string;
  label: string;
  required: boolean;
  parts: AvatarPartOption[];
  /** The part the avatar shows in this slot now; null = none. */
  selected: string | null;
};

/** The dress-up tab's helmet switches (spec member-avatar 換裝頁的頭盔開關). */
export type AvatarHelmetEditor = {
  on: boolean;
  /** With `on`: held at the chest; an older backend leaves it out. */
  held?: boolean;
  visorUp: boolean;
  /** Whether the switch may be turned on now; when false, `message` says why. */
  allowed: boolean;
  reason: "no-helmet" | "no-art" | null;
  message: string | null;
  /** The equipped helmet (palette merged), for the live preview; null = none equipped. */
  look: { template: string; params: CosmeticParams } | null;
};

/** A part the member owns whose character they cannot use yet (spec member-avatar 等待角色的部件). */
export type WaitingPart = {
  id: string;
  name: string;
  slot: string;
  slotLabel: string;
  imageUrl: string;
  /** The part drawn over its character, back to front (an older backend leaves it out). */
  picture?: AvatarLayer[];
  base: {
    id: string;
    name: string;
    imageUrl: string;
    /** How the character can be had now; `pools` only for `draw`. */
    source: { way: "shop" | "draw" | "reward" | "none"; pools: { id: string; title: string }[] };
  };
};

/** GET /api/member/avatar: the dress-up tab. */
export type MemberAvatarEditor = {
  canvas: AvatarCanvas;
  slots: AvatarSlotOptions[];
  /** An older backend leaves it out. */
  waiting?: WaitingPart[];
  /** The member's wardrobe per base worn before; an older backend leaves it out. */
  looks?: AvatarLookView[];
  avatar: AvatarView;
  /** An older backend leaves it out: then there are no helmet switches. */
  helmet?: AvatarHelmetEditor;
  /** The shop sells parts the member does not own yet; an older backend leaves it out. */
  moreInShop?: boolean;
};

/** Slots whose parts sit on the face: pictures of them show only the face square. */
export const FACE_SLOTS: ReadonlySet<string> = new Set(["blush", "nose", "mouth", "eyes", "glasses"]);

/** A part on the shop's 頭像部件 shelf (spec point-shop 頭像部件貨架). */
export type ShopAvatarPart = {
  id: string;
  slot: string;
  slotLabel: string;
  name: string;
  imageUrl: string;
  price: number;
  /** Bound slots: the base it is drawn for (the card draws it on that body); null or missing otherwise. */
  base?: { id?: string; name: string; imageUrl: string } | null;
  /** The part drawn over its base, back to front (spec member-avatar 部件圖示的襯底); missing from an older backend. */
  picture?: AvatarLayer[];
  /** The base picture, only read when there is no `picture`. */
  backdrop?: string | null;
  /** The shopper's avatar wearing it, a visitor's default avatar (spec point-shop 購買頭像部件前預覽). */
  preview?: AvatarView;
  /** null for visitors. */
  owned: boolean | null;
  /** Balance before and after; null for visitors, owned parts and too few points. */
  purchase: { balance: number; balanceAfter: number } | null;
  /** The shared shop zones it is in (spec member-avatar 頭像部件的專區與販售限制); missing from an older backend. */
  categoryIds?: string[];
  /** The slot's place in drawing order, for the 頭像 tab's sections. */
  slotOrder?: number;
  /** null = unlimited. */
  stockLimit?: number | null;
  remaining?: number | null;
  soldOut?: boolean;
  saleEndsOn?: string | null;
  saleStartsAt?: string | null;
  /** A teaser before its start: listed without a purchase. */
  upcoming?: boolean;
};
