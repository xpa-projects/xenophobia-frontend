import { existsSync } from "node:fs";
import { join } from "node:path";
import {
  HELMET_ART,
  HELMET_ART_LAYOUT,
  HELMET_ART_READY,
  helmetArtFiles,
  helmetMasks,
  type HelmetArt,
} from "./avatar-helmet";

const ART: HelmetArt = {
  "helmet.stripe": HELMET_ART_LAYOUT["helmet.stripe"],
  "helmet.split": HELMET_ART_LAYOUT["helmet.split"],
};
const params = {
  lineColor: "#ffffff",
  shellColor: "#ff0000",
  stripeColor: "#00ff00",
  visorColor: "#222222",
  stripeStyle: "double",
};

describe("helmetMasks", () => {
  it("draws the shell, only the chosen stripe, then the visor", () => {
    const masks = helmetMasks({ template: "helmet.stripe", params, visor: "down" }, ART);
    expect(masks).toEqual([
      { src: "/avatar-helmet/shell/helmet.stripe/shell.png", color: "#ff0000" },
      { src: "/avatar-helmet/shell/helmet.stripe/stripe-double.png", color: "#00ff00" },
      { src: "/avatar-helmet/shell/helmet.stripe/line.png", color: "#ffffff" },
      { src: "/avatar-helmet/visor/down-fill.png", color: "#222222" },
      { src: "/avatar-helmet/visor/down-line.png", color: "#ffffff" },
    ]);
  });

  it("raises the visor", () => {
    const masks = helmetMasks({ template: "helmet.stripe", params, visor: "up" }, ART);
    expect(masks.slice(-2).map((mask) => mask.src)).toEqual([
      "/avatar-helmet/visor/up-fill.png",
      "/avatar-helmet/visor/up-line.png",
    ]);
  });

  it("leaves out pieces whose colour is not #rrggbb", () => {
    const masks = helmetMasks(
      {
        template: "helmet.split",
        params: { lineColor: "red;}", topColor: "#111111", bottomColor: "#222222" },
        visor: "down",
      },
      ART,
    );
    expect(masks.map((mask) => mask.src)).toEqual([
      "/avatar-helmet/shell/helmet.split/top.png",
      "/avatar-helmet/shell/helmet.split/bottom.png",
    ]);
  });

  it("draws nothing for a template without art here", () => {
    expect(helmetMasks({ template: "helmet.pattern", params, visor: "down" }, ART)).toEqual([]);
  });
});

describe("HELMET_ART", () => {
  it("only holds templates whose art is ready", () => {
    expect(Object.keys(HELMET_ART)).toEqual([...HELMET_ART_READY]);
  });

  it("has every file it lists in public/avatar-helmet/", () => {
    const missing = helmetArtFiles(HELMET_ART).filter(
      (file) => !existsSync(join(__dirname, "../../public/avatar-helmet", file)),
    );
    expect(missing).toEqual([]);
  });

  it("lists every file of a table once, visors included", () => {
    const files = helmetArtFiles(ART);
    expect(files).toContain("visor/up-line.png");
    expect(new Set(files).size).toBe(files.length);
    expect(helmetArtFiles({})).toEqual([]);
  });
});
