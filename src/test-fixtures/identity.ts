import type { CosmeticLook } from "@/types/cosmetic";
import type { IdentityKind, PlayerIdentityView } from "@/types/identity";

/** A listed person as the backend sends them, for tests: no face and nothing equipped unless given. */
export function identity(
  nickname: string,
  extra: Partial<Omit<PlayerIdentityView, "nickname">> & { kind?: IdentityKind } = {},
): PlayerIdentityView {
  return { kind: "member", nickname, faceUrl: null, memberTitle: null, frame: null, cardRef: null, ...extra };
}

/** A member wearing this title (and optionally a frame). */
export function titled(nickname: string, memberTitle: CosmeticLook, frame: CosmeticLook | null = null) {
  return identity(nickname, { memberTitle, frame });
}
