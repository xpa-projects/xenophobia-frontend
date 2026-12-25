import type { AvatarHelmetLayer } from "@/types/avatar";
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
