/** The shared canvas and the face square, in canvas pixels (decided by the backend, spec member-avatar). */
export type AvatarCanvas = {
  size: number;
  face: { x: number; y: number; size: number };
};

export type AvatarLayer = {
  slot: string;
  imageUrl: string;
};

/** A member's avatar: layers back to front on the canvas. */
export type AvatarView = {
  canvas: AvatarCanvas;
  layers: AvatarLayer[];
};

/** GET /api/member/badge: what the header shows. */
export type MemberBadge = {
  points: number;
  avatar: AvatarView;
};

export type AvatarPartOption = {
  id: string;
  name: string;
  imageUrl: string;
  /** Outfits and hair: the base part it is drawn for; null = every base (an older backend leaves it out). */
  baseId?: string | null;
  /** The slot's default (outfits and hair: its base's default). */
  isDefault?: boolean;
};

/** The slots whose parts are drawn for one base (spec member-avatar 衣服與髮型綁定基本角色). */
export const BASE_BOUND_SLOTS: readonly string[] = ["outfit", "hair"];

export type AvatarSlotOptions = {
  key: string;
  label: string;
  required: boolean;
  parts: AvatarPartOption[];
  /** The part the avatar shows in this slot now; null = none. */
  selected: string | null;
};

/** GET /api/member/avatar: the dress-up tab. */
export type MemberAvatarEditor = {
  canvas: AvatarCanvas;
  slots: AvatarSlotOptions[];
  avatar: AvatarView;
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
  /** Outfits: the base it is drawn for (the card draws it on that body); null or missing otherwise. */
  base?: { name: string; imageUrl: string } | null;
  /** null for visitors. */
  owned: boolean | null;
  /** Balance before and after; null for visitors, owned parts and too few points. */
  purchase: { balance: number; balanceAfter: number } | null;
};
