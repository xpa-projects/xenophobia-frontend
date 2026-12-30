import { composeLayers, partLayers } from "./avatar-layers";

const HAIR = [
  { slot: "hair", layer: "hair-back", order: 1, imageUrl: "/back.png" },
  { slot: "hair", layer: "hair-shadow", order: 8, imageUrl: "/shade.png" },
  { slot: "hair", layer: "hair", order: 10, imageUrl: "/front.png" },
];
const BASE = [{ slot: "base", layer: "base", order: 2, imageUrl: "/base.png" }];
const SPECS = [{ slot: "glasses", layer: "glasses", order: 9, imageUrl: "/specs.png" }];

describe("composeLayers (spec member-avatar 頭像的部位與畫布)", () => {
  it("sorts the pictures of several parts by the backend's order", () => {
    expect(composeLayers(HAIR, SPECS, BASE).map((layer) => layer.imageUrl)).toEqual([
      "/back.png",
      "/base.png",
      "/shade.png",
      "/specs.png",
      "/front.png",
    ]);
  });

  it("keeps the given order for pictures without a place (an older backend)", () => {
    const plain = (slot: string) => partLayers(slot, { imageUrl: `/${slot}.png` });
    expect(composeLayers(plain("base"), plain("hair")).map((layer) => layer.slot)).toEqual(["base", "hair"]);
  });
});
