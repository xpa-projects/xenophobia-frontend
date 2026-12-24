/** Template parameters as the backend validated them (colours are #rrggbb). */
export type CosmeticParams = Record<string, string | boolean | null>;

/** How one cosmetic looks: the template code and its params; stamps add their image URL (a backend path). */
export type CosmeticLook = { template: string; params: CosmeticParams; imageUrl: string | null };

/** The cup on an ice cream token. */
export type CupView = { name: string; template: string; params: CosmeticParams };

export type CosmeticKind = "title" | "frame" | "stamp" | "helmet" | "cup";

/** A shop card: `owned` for collectibles and `stock` for cups, null for visitors. */
export type ShopCosmetic = {
  id: string;
  kind: CosmeticKind;
  name: string;
  price: number;
  look: CosmeticLook;
  owned: boolean | null;
  stock: number | null;
  /** Copies sold at most site-wide; null = unlimited (older backends send nothing). */
  stockLimit?: number | null;
  /** Copies left to sell; null = unlimited (older backends send nothing). */
  remaining?: number | null;
  /** Last Taiwan day on sale (YYYY-MM-DD); null = no end. */
  saleEndsOn?: string | null;
  /** Every copy is sold: no buy button. */
  soldOut?: boolean;
  /** When it goes on sale (an instant); null = on sale already (older backends send nothing). */
  saleStartsAt?: string | null;
  /** A teaser before its start: shown with the start time, never with a buy button. */
  upcoming?: boolean;
  /** The admins' shop zones, in their order; [] (or missing from older backends) = none. */
  categoryIds?: string[];
  /** The level below it in its upgrade chain; null (or missing from older backends) = a base. */
  upgradeFromId?: string | null;
  /** The level below it that this member still lacks; null = nothing missing (always for visitors). */
  requires?: { id: string; name: string } | null;
  /** Its palettes on sale, for the preview (bought in the collection); [] (or missing from older backends) = none. */
  palettes?: ShopPalette[];
  /** The member's points before and after buying it; null for visitors, owned ones and too few points (older backends send nothing). */
  purchase?: PurchasePreview | null;
  /** A helmet with avatar art: the card offers 戴在頭像上 (spec point-shop 頭盔卡片的頭像預覽); missing from an older backend. */
  onAvatar?: boolean;
};

/** What buying an item does to the member's points, worked out by the backend. */
export type PurchasePreview = { balance: number; balanceAfter: number };

/** A palette on sale as the shop previews it: the item's look in those colours. */
export type ShopPalette = { id: string; name: string; price: number; look: CosmeticLook };

/** One palette of an owned item: owned ones may be switched to, unowned ones (on sale) bought. */
export type OwnedPalette = ShopPalette & { onSale: boolean; owned: boolean; current: boolean };

/** One of the admins' shop zones (a tab before the kinds), in display order. */
export type ShopCosmeticCategory = { id: string; name: string };

export type OwnedCosmetic = {
  id: string;
  kind: Exclude<CosmeticKind, "cup">;
  name: string;
  look: CosmeticLook;
  onSale: boolean;
  equipped: boolean;
  /** The item in its own colours (原色); missing from older backends. */
  originalLook?: CosmeticLook;
  /** The chosen palette; null = 原色. */
  paletteId?: string | null;
  /** Owned palettes plus unowned ones on sale; [] (or missing) = none. */
  palettes?: OwnedPalette[];
};

export type CupStock = { item: { id: string } & CupView; count: number };

/** GET /api/member/cosmetics. */
export type CosmeticCollection = { owned: OwnedCosmetic[]; cups: CupStock[] };
