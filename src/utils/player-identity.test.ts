import { IDENTITY_AVATAR_SIZE, identityOrLegacy, identityParts } from "@/utils/player-identity";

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

describe("identityOrLegacy", () => {
  const title = { template: "title.basic", params: { text: "派對常客" }, imageUrl: null };
  const identity = {
    kind: "member" as const,
    nickname: "阿明",
    faceUrl: "/api/avatar-thumbs/0123456789abcdef0123456789abcdef.webp",
    memberTitle: null,
    frame: null,
    cardRef: "c",
  };

  it("takes the backend's identity when there is one", () => {
    expect(identityOrLegacy({ identity, nickname: "別的" }, "guest")).toBe(identity);
  });

  it("builds one from an older backend's fields, with no face", () => {
    expect(identityOrLegacy({ name: "路人" }, "guest")).toEqual({
      kind: "guest",
      nickname: "路人",
      faceUrl: null,
      memberTitle: null,
      frame: null,
      cardRef: null,
    });
    expect(identityOrLegacy({ nickname: "小華", memberTitle: title }, "guest")).toMatchObject({
      kind: "member",
      memberTitle: title,
    });
  });
});
