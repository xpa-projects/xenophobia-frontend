import type { AvatarHelmetLayer, HelmetFit } from "@/types/avatar";
import type { CosmeticParams } from "@/types/cosmetic";
import { hexColor } from "@/utils/cosmetics";

/**
 * The helmet art (spec member-cosmetics 頭盔的顯示, member-avatar 頭像的頭盔層): one set of 1024 × 1024
 * pictures in `public/avatar-helmet/`, drawn by `HelmetLayers` everywhere a helmet shows (the avatar,
 * the shop's and the collection's icons, the try-on preview, Assetto Corsa driver rows). Per template,
 * the pieces back to front: masks painted with one of the helmet's colour params (only their alpha
 * counts), and RGBA pictures drawn as they are (shading, highlights, trim; never tinted). The admin
 * keeps a copy of this table (components/avatar/helmet-art.ts) and the backend lists the same
 * templates in AVATAR_HELMET_TEMPLATES: change all three together. Art brief: docs/avatar/art-brief.md 頭盔.
 */
export type HelmetArtPiece = {
  /** The picture, relative to public/avatar-helmet/. */
  file: string;
  /** The colour param that paints this mask; none = an RGBA picture drawn as it is. */
  color?: string;
  /** Only drawn when a choice param has this value (stripe styles, patterns). */
  when?: { param: string; value: string };
  /** Fine detail the small icons leave out (24px driver rows). */
  detail?: boolean;
};

export type HelmetArt = Readonly<Record<string, readonly HelmetArtPiece[]>>;

/** Shadow, highlight and trim (hinge, vents, seals, lining) over every shell, under its outline. */
const SHELL_EFFECTS: readonly HelmetArtPiece[] = [
  { file: "effects/shell-shadow.png" },
  { file: "effects/shell-highlight.png", detail: true },
  // Fixed parts (hinge, vents, seals, lining) in their own colours: drawn at every size, or a small icon
  // would show them in the shell colour.
  { file: "effects/shell-trim.png" },
];

/** A template's colour fills, then the effects, then its outline. */
function shellArt(template: string, fills: HelmetArtPiece[]): HelmetArtPiece[] {
  return [...fills, ...SHELL_EFFECTS, { file: `shell/${template}/line.png`, color: "lineColor" }];
}

/** Every template's shell, whether its art has arrived or not. */
export const HELMET_ART_LAYOUT: HelmetArt = {
  "helmet.solid": shellArt("helmet.solid", [{ file: "shell/helmet.solid/shell.png", color: "shellColor" }]),
  "helmet.stripe": shellArt("helmet.stripe", [
    { file: "shell/helmet.stripe/shell.png", color: "shellColor" },
    ...["center", "double", "diagonal"].map((value) => ({
      file: `shell/helmet.stripe/stripe-${value}.png`,
      color: "stripeColor",
      when: { param: "stripeStyle", value },
    })),
  ]),
  // The top is the whole shell, so no seam shows where the bottom meets it.
  "helmet.split": shellArt("helmet.split", [
    { file: "shell/helmet.split/top.png", color: "topColor" },
    { file: "shell/helmet.split/bottom.png", color: "bottomColor" },
  ]),
  "helmet.pattern": shellArt("helmet.pattern", [
    { file: "shell/helmet.pattern/shell.png", color: "shellColor" },
    ...["checker", "star", "flame"].map((value) => ({
      file: `shell/helmet.pattern/pattern-${value}.png`,
      color: "patternColor",
      when: { param: "pattern", value },
    })),
  ]),
};

/** The visor every template shares, drawn over the shell; raised, the face shows through the shell. */
export const VISOR_ART: Readonly<Record<AvatarHelmetLayer["visor"], readonly HelmetArtPiece[]>> = {
  down: [
    { file: "visor/down-fill.png", color: "visorColor" },
    { file: "visor/down-shading.png", detail: true },
    { file: "visor/down-line.png", color: "lineColor" },
  ],
  up: [
    { file: "visor/up-fill.png", color: "visorColor" },
    { file: "visor/up-shading.png", detail: true },
    { file: "visor/up-line.png", color: "lineColor" },
  ],
};

/** The templates whose art is in public/avatar-helmet/ (the backend's AVATAR_HELMET_TEMPLATES). */
export const HELMET_ART_READY: readonly string[] = ["helmet.solid", "helmet.stripe", "helmet.split", "helmet.pattern"];

export const HELMET_ART: HelmetArt = Object.fromEntries(
  HELMET_ART_READY.map((template) => [template, HELMET_ART_LAYOUT[template] ?? []]),
);

export const HELMET_ART_PATH = "/avatar-helmet/";

/** One picture to draw: a mask painted with `color`, or with `color` null an RGBA picture as it is. */
export type HelmetLayer = { src: string; color: string | null };

/** `full` everywhere but the small icons, which leave out the pieces marked `detail`. */
export type HelmetDetail = "full" | "simple";

function shown(piece: HelmetArtPiece, params: CosmeticParams, detail: HelmetDetail): boolean {
  if (detail === "simple" && piece.detail) return false;
  return !piece.when || params[piece.when.param] === piece.when.value;
}

/**
 * What to draw for a helmet, back to front; an unknown template (no art here) draws nothing, and a
 * mask whose colour is not #rrggbb is left out.
 */
export function helmetLayers(
  helmet: AvatarHelmetLayer,
  { art = HELMET_ART, detail = "full" }: { art?: HelmetArt; detail?: HelmetDetail } = {},
): HelmetLayer[] {
  const shell = art[helmet.template];
  if (!shell) return [];
  const layers: HelmetLayer[] = [];
  for (const piece of [...shell, ...VISOR_ART[helmet.visor]]) {
    if (!shown(piece, helmet.params, detail)) continue;
    const src = `${HELMET_ART_PATH}${piece.file}`;
    if (!piece.color) {
      layers.push({ src, color: null });
      continue;
    }
    const color = hexColor(helmet.params[piece.color]);
    if (color) layers.push({ src, color });
  }
  return layers;
}

/**
 * The grey helmet of a driver without one (spec member-cosmetics 頭盔的顯示): the same outline in the
 * text colour, the shell and visor as faint fills of it, no effects.
 */
export const PLAIN_HELMET: readonly HelmetLayer[] = [
  { file: "shell/helmet.solid/shell.png", color: "color-mix(in srgb, currentColor 30%, transparent)" },
  { file: "visor/down-fill.png", color: "color-mix(in srgb, currentColor 55%, transparent)" },
  { file: "shell/helmet.solid/line.png", color: "currentColor" },
  { file: "visor/down-line.png", color: "currentColor" },
].map(({ file, color }) => ({ src: `${HELMET_ART_PATH}${file}`, color }));

/** Every file a table needs, for the check that they exist. */
export function helmetArtFiles(art: HelmetArt): string[] {
  if (Object.keys(art).length === 0) return [];
  const pieces = [...Object.values(art).flat(), ...VISOR_ART.down, ...VISOR_ART.up];
  return [...new Set(pieces.map((piece) => piece.file))];
}

/**
 * The part of the canvas a helmet shown on its own fills (the shop, the collection, driver rows): the
 * helmet with the empty lower canvas cut off. On an avatar the whole canvas is drawn instead, so the
 * helmet stays where the art puts it on the head.
 */
export const HELMET_ICON_CROP = { x: 160, y: 0, size: 680 } as const;
const CANVAS = 1024;

/** Where the canvas sits in an icon's box, as percentages of the box. */
export function helmetIconFrame(): { width: string; height: string; left: string; top: string } {
  const percent = (value: number) => `${Number((value * 100).toFixed(4))}%`;
  const { x, y, size } = HELMET_ICON_CROP;
  return {
    width: percent(CANVAS / size),
    height: percent(CANVAS / size),
    left: percent(-x / size),
    top: percent(-y / size),
  };
}

/**
 * How far a helmet held at the chest moves down the canvas (spec member-avatar 頭像的頭盔層): the
 * whole helmet, same size, so the canvas edge cuts its lower part and the face stays clear (checked
 * on every base and hair). The admin keeps the same number in its helmet-art.ts.
 */
export const HELMET_HELD_OFFSET = 620;

/** The helmet's box moved for a helmet held at the chest, as a share of the canvas. */
export function heldHelmetStyle(): { translate: string } {
  return { translate: `0 ${Number(((HELMET_HELD_OFFSET / CANVAS) * 100).toFixed(4))}%` };
}

/**
 * The mask a worn helmet puts on the hair layer: the helmet's outline and everything under its
 * lower edge, so no hair sticks out of the helmet (spec member-avatar 頭像的頭盔層).
 */
export const HAIR_CLIP_SRC = `${HELMET_ART_PATH}hair-clip.png`;

/**
 * Where a helmet worn on the head sits over the avatar's base (spec member-avatar
 * 頭盔位置依基本角色調整): canvas pixels right and down, and a percentage about the helmet's centre. The backend
 * decides it; missing (an older backend) = the default.
 */
export const DEFAULT_HELMET_FIT: HelmetFit = { x: 0, y: 0, scale: 100 };

/** The helmet's centre on the canvas: it stays put when only the scale changes. */
export const HELMET_FIT_ORIGIN = { x: 500, y: 330 } as const;

/** From this canvas row down the hair clip keeps every column, so a moved clip is filled up from here. */
const HAIR_CLIP_FULL_FROM = 805;

/** Where a canvas point of the helmet art lands (the same numbers as the backend's helmet-fit.ts). */
export function fitPoint(fit: HelmetFit, point: { x: number; y: number }): { x: number; y: number } {
  const place = (value: number, origin: number, move: number) => origin + ((value - origin) * fit.scale) / 100 + move;
  return { x: place(point.x, HELMET_FIT_ORIGIN.x, fit.x), y: place(point.y, HELMET_FIT_ORIGIN.y, fit.y) };
}

export function isDefaultFit(fit: HelmetFit): boolean {
  return fit.x === 0 && fit.y === 0 && fit.scale === 100;
}

/** Canvas pixels as a share of the canvas, in `unit`. */
const share = (value: number, unit: "%" | "cqw") => `${Number(((value / CANVAS) * 100).toFixed(4))}${unit}`;

/** The worn helmet's box moved to the base's position; undefined at the default (drawn as it is). */
export function wornHelmetStyle(
  fit: HelmetFit,
): { translate: string; scale: string; transformOrigin: string } | undefined {
  if (isDefaultFit(fit)) return undefined;
  return {
    translate: `${share(fit.x, "%")} ${share(fit.y, "%")}`,
    scale: String(fit.scale / 100),
    transformOrigin: `${share(HELMET_FIT_ORIGIN.x, "%")} ${share(HELMET_FIT_ORIGIN.y, "%")}`,
  };
}

/**
 * The hair clip moved with the helmet. Moved, it no longer covers the canvas edges, so a second layer
 * keeps the rows it keeps whole: long hair over the shoulders is never cut there. Lengths are container
 * units, so the canvas box must be an inline-size container (a percentage mask-position is relative to
 * the space left over, which is none here). Undefined at the default.
 */
export function movedHairClip(fit: HelmetFit): { image: string; size: string; position: string } | undefined {
  if (isDefaultFit(fit)) return undefined;
  const corner = fitPoint(fit, { x: 0, y: 0 });
  const below = fitPoint(fit, { x: 0, y: HAIR_CLIP_FULL_FROM }).y;
  const size = share((CANVAS * fit.scale) / 100, "cqw");
  return {
    image: `url("${HAIR_CLIP_SRC}"), linear-gradient(#000, #000)`,
    size: `${size} ${size}, 100cqw 100cqw`,
    position: `${share(corner.x, "cqw")} ${share(corner.y, "cqw")}, 0 ${share(below, "cqw")}`,
  };
}
