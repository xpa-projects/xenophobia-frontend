import { existsSync } from "node:fs";
import { join } from "node:path";
import {
  DEFAULT_HELMET_FIT,
  fitPoint,
  HELMET_ART,
  HELMET_ART_LAYOUT,
  HELMET_ART_READY,
  helmetArtFiles,
  helmetLayers,
  movedHairClip,
  PLAIN_HELMET,
  type HelmetArt,
  wornHelmetStyle,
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

describe("the worn helmet's position (spec member-avatar 頭盔位置依基本角色調整)", () => {
  // The same cases as the backend's helmet-fit.spec.ts and the admin's helmet-art.test.ts.
  it.each([
    [
      { x: 25, y: 22, scale: 100 },
      { x: 0, y: 0 },
      { x: 25, y: 22 },
    ],
    [
      { x: 0, y: 0, scale: 110 },
      { x: 500, y: 330 },
      { x: 500, y: 330 },
    ],
    [
      { x: 10, y: -20, scale: 90 },
      { x: 0, y: 0 },
      { x: 60, y: 13 },
    ],
    [
      { x: 10, y: -20, scale: 90 },
      { x: 1024, y: 1024 },
      { x: 981.6, y: 934.6 },
    ],
  ])("%j moves %j to %j", (fit, from, to) => {
    const at = fitPoint(fit, from);
    expect(at.x).toBeCloseTo(to.x);
    expect(at.y).toBeCloseTo(to.y);
  });

  it("styles nothing at the default", () => {
    expect(wornHelmetStyle(DEFAULT_HELMET_FIT)).toBeUndefined();
    expect(movedHairClip(DEFAULT_HELMET_FIT)).toBeUndefined();
  });

  it("moves the helmet's box and the hair clip by the same shares of the canvas", () => {
    const fit = { x: 10, y: -20, scale: 90 };
    expect(wornHelmetStyle(fit)).toEqual({
      translate: "0.9766% -1.9531%",
      scale: "0.9",
      transformOrigin: "48.8281% 32.2266%",
    });
    expect(movedHairClip(fit)).toEqual({
      image: 'url("/avatar-helmet/hair-clip.png"), linear-gradient(#000, #000)',
      size: "90cqw 90cqw, 100cqw 100cqw",
      position: "5.8594cqw 1.2695cqw, 0 72.0215cqw",
    });
  });
});
