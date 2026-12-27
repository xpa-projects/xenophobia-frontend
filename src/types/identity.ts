import type { CosmeticLook } from "@/types/cosmetic";

/** Who a listed person is (the backend's PlayerIdentityView, spec player-identity-display 玩家身分資料). */
export type IdentityKind = "member" | "guest" | "nonmember" | "deleted";

/** One listed person as every list shows them; never an id, member number or SteamID. */
export type PlayerIdentityView = {
  kind: IdentityKind;
  nickname: string;
  /** The composed face thumbnail (a backend path); null for anyone but members. */
  faceUrl: string | null;
  memberTitle: CosmeticLook | null;
  frame: CosmeticLook | null;
  /** The player card's handle (members only). */
  cardRef: string | null;
};
