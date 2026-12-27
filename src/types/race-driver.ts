import type { CosmeticLook } from "@/types/cosmetic";
import type { PlayerIdentityView } from "@/types/identity";

/**
 * What the backend sends with every Assetto Corsa row that stands for a driver (spec race-driver-display
 * 車手列的外觀來源): the equipped looks of an active member, only nulls for one wearing nothing, and
 * `member: false` (with nulls) for a driver who is no member. Older backends send none of it.
 */
export type DriverLooks = {
  member?: boolean;
  memberTitle?: CosmeticLook | null;
  frame?: CosmeticLook | null;
  helmet?: CosmeticLook | null;
  /** No longer shown (the face thumbnail wears the helmet); sent by the backend one more release. */
  helmetName?: string | null;
  /**
   * The driver's identity in the `ac` context (spec race-driver-display 車手列的臉部小圖): the face thumbnail
   * wears the equipped helmet. Older backends send none, and then the row shows the person outline.
   */
  identity?: PlayerIdentityView;
};
