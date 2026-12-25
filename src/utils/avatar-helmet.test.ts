import { existsSync } from "node:fs";
import { join } from "node:path";
import {
  HELMET_ART,
  HELMET_ART_LAYOUT,
  HELMET_ART_READY,
  helmetArtFiles,
  helmetLayers,
  PLAIN_HELMET,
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

describe("helmetLayers", () => {
  it("draws the shell, only the chosen stripe, the effects, the outline, then the visor", () => {
    const layers = helmetLayers({ template: "helmet.stripe", params, visor: "down" }, { art: ART });
    expect(layers).toEqual([
      { src: "/avatar-helmet/shell/helmet.stripe/shell.png", color: "#ff0000" },
      { src: "/avatar-helmet/shell/helmet.stripe/stripe-double.png", color: "#00ff00" },
      { src: "/avatar-helmet/effects/shell-shadow.png", color: null },
      { src: "/avatar-helmet/effects/shell-highlight.png", color: null },
      { src: "/avatar-helmet/effects/shell-trim.png", color: null },
      { src: "/avatar-helmet/shell/helmet.stripe/line.png", color: "#ffffff" },
      { src: "/avatar-helmet/visor/down-fill.png", color: "#222222" },
      { src: "/avatar-helmet/visor/down-shading.png", color: null },
      { src: "/avatar-helmet/visor/down-line.png", color: "#ffffff" },
    ]);
  });

  it("raises the visor", () => {
    const layers = helmetLayers({ template: "helmet.stripe", params, visor: "up" }, { art: ART });
    expect(layers.slice(-3).map((layer) => layer.src)).toEqual([
      "/avatar-helmet/visor/up-fill.png",
      "/avatar-helmet/visor/up-shading.png",
      "/avatar-helmet/visor/up-line.png",
    ]);
  });

  it("leaves out the highlight and visor shading for small icons, never the trim", () => {
    const layers = helmetLayers({ template: "helmet.stripe", params, visor: "down" }, { art: ART, detail: "simple" });
    expect(layers.filter((layer) => layer.color === null).map((layer) => layer.src)).toEqual([
      "/avatar-helmet/effects/shell-shadow.png",
      "/avatar-helmet/effects/shell-trim.png",
    ]);
    expect(layers.map((layer) => layer.src)).toContain("/avatar-helmet/shell/helmet.stripe/stripe-double.png");
  });

  it("leaves out masks whose colour is not #rrggbb, never the effects", () => {
    const layers = helmetLayers(
      {
        template: "helmet.split",
        params: { lineColor: "red;}", topColor: "#111111", bottomColor: "#222222" },
        visor: "down",
      },
      { art: ART },
    );
    expect(layers.filter((layer) => layer.color !== null).map((layer) => layer.src)).toEqual([
      "/avatar-helmet/shell/helmet.split/top.png",
      "/avatar-helmet/shell/helmet.split/bottom.png",
    ]);
    expect(layers.filter((layer) => layer.color === null)).toHaveLength(4);
  });

  it("draws nothing for a template without art here", () => {
    expect(helmetLayers({ template: "helmet.pattern", params, visor: "down" }, { art: ART })).toEqual([]);
  });
});

describe("PLAIN_HELMET", () => {
  it("is the solid helmet's outline and faint fills in the text colour, without effects", () => {
    expect(PLAIN_HELMET.every((layer) => layer.color?.includes("currentColor"))).toBe(true);
    expect(PLAIN_HELMET.map((layer) => layer.src)).toContain("/avatar-helmet/shell/helmet.solid/line.png");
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

  it("has the plain helmet's files", () => {
    const missing = PLAIN_HELMET.filter((layer) => !existsSync(join(__dirname, "../../public", layer.src)));
    expect(missing).toEqual([]);
  });

  it("lists every file of a table once, visors and effects included", () => {
    const files = helmetArtFiles(ART);
    expect(files).toContain("visor/up-line.png");
    expect(files).toContain("effects/shell-trim.png");
    expect(files).toContain("visor/down-shading.png");
    expect(new Set(files).size).toBe(files.length);
    expect(helmetArtFiles({})).toEqual([]);
  });
});
