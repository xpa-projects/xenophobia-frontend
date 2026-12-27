import { IDENTITY_AVATAR_SIZE, identityParts } from "@/utils/player-identity";

describe("identityParts (spec player-identity-display 身分單元的四級密度)", () => {
  it("shows the whole avatar, title, frame and showcase on an L card", () => {
    expect(identityParts("L", "community")).toEqual({ avatar: "full", title: true, frame: true, showcase: true });
  });

  it("keeps the title, frame and ice creams on M roster rows", () => {
    expect(identityParts("M", "community")).toEqual({ avatar: "face", title: true, frame: true, showcase: true });
  });

  it("keeps the title and frame on Assetto Corsa S rows, without ice creams", () => {
    expect(identityParts("S", "ac-dense")).toEqual({ avatar: "face", title: true, frame: true, showcase: false });
  });

  it("shows only the face and nickname on the CS2 scoreboard", () => {
    expect(identityParts("S", "cs2-table")).toEqual({ avatar: "face", title: false, frame: false, showcase: false });
  });

  it("shows only the face and nickname in an XS mention", () => {
    expect(identityParts("XS", "inline")).toEqual({ avatar: "face", title: false, frame: false, showcase: false });
    expect(identityParts("XS", "community")).toMatchObject({ title: false, frame: false, showcase: false });
  });

  it("never shows ice creams outside community rows and cards", () => {
    expect(identityParts("M", "ac-dense").showcase).toBe(false);
  });

  it("sizes the avatar per density", () => {
    expect(IDENTITY_AVATAR_SIZE).toEqual({
      L: { narrow: 96, wide: 112 },
      M: { narrow: 40, wide: 44 },
      S: { narrow: 24, wide: 28 },
      XS: { narrow: 20, wide: 20 },
    });
  });
});
