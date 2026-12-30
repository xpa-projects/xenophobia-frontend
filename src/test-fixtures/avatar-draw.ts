import type { DrawPart, DrawPool, DrawPreview } from "@/types/avatar-draw";

export const DRAW_CANVAS = { size: 1024, face: { x: 256, y: 192, size: 448 } };

export function drawPart(id: string, over: Partial<DrawPart> = {}): DrawPart {
  return {
    id,
    name: id,
    slot: "hair",
    slotLabel: "髮型",
    rarity: "common",
    imageUrl: `/media/images/${id}.png`,
    backdrop: "/media/images/face.png",
    baseName: null,
    featured: false,
    ...over,
  };
}

const WINGS = drawPart("wings", { name: "金色翅膀", rarity: "legendary", featured: true });
const CAP = drawPart("cap", { name: "鴨舌帽", rarity: "rare", slot: "headwear", slotLabel: "帽子" });
const SHADES = drawPart("shades", { name: "墨鏡", slot: "glasses", slotLabel: "臉部飾品", baseName: "小美" });

/** An event pool after four draws without its top rarity: 墨鏡 is owned. */
export function drawPool(over: Partial<DrawPool> = {}, member: Partial<DrawPool["member"]> = {}): DrawPool {
  return {
    id: "xmas",
    title: "耶誕抽獎",
    kind: "event",
    scopeName: null,
    status: "open",
    theme: "festive",
    keyVisualUrl: null,
    price: 2,
    startsAt: null,
    endsAt: "2026-12-31T15:59:00.000Z",
    smallPity: 10,
    bigPity: 30,
    partCount: 3,
    ownedCount: 1,
    highlights: [WINGS, CAP, SHADES],
    canvas: DRAW_CANVAS,
    topRarity: "legendary",
    looks: [
      { name: "聖誕小美", baseName: "小美" },
      { name: "雪地小明", baseName: "小明" },
    ],
    actions: [{ count: 1, price: 2, balanceAfter: 10, missing: 0 }],
    tiers: [
      { rarity: "legendary", partCount: 1, chance: 11.765, baseChance: 2 },
      { rarity: "rare", partCount: 1, chance: 88.235, baseChance: 15 },
      { rarity: "common", partCount: 1, chance: 0, baseChance: 83 },
    ],
    parts: [
      { ...WINGS, owned: false, chance: 11.765, baseChance: 2 },
      { ...CAP, owned: false, chance: 88.235, baseChance: 15 },
      { ...SHADES, owned: true, chance: null, baseChance: 83 },
    ],
    member: { balance: 12, number: 5, method: "normal", smallLeft: 6, bigLeft: 26, complete: false, ...member },
    ...over,
  };
}

/** The same pool as a visitor sees it. */
export const visitorPool = (): DrawPool => {
  const pool = drawPool();
  const chances = [2, 15, 83];
  return {
    ...pool,
    ownedCount: null,
    actions: [],
    member: null,
    tiers: pool.tiers.map((tier, i) => ({ ...tier, chance: chances[i] })),
    parts: pool.parts.map((part, i) => ({ ...part, owned: false, chance: chances[i] })),
  };
};

/** The first outfit of the pool above, on a one-layer character. */
export function drawPreview(over: Partial<DrawPreview> = {}): DrawPreview {
  return {
    wearer: "look",
    look: 0,
    name: "聖誕小美",
    baseName: "小美",
    tried: null,
    avatar: {
      canvas: DRAW_CANVAS,
      layers: [
        { slot: "base", imageUrl: "/media/images/face.png" },
        { slot: "headwear", imageUrl: "/media/images/cap.png" },
      ],
      helmet: null,
    },
    outside: [],
    ...over,
  };
}
