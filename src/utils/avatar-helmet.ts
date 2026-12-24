import type { CosmeticParams } from "@/types/cosmetic";
import type { AvatarHelmetLayer } from "@/types/avatar";
import { hexColor } from "@/utils/cosmetics";

/**
 * The avatar's helmet art (spec member-avatar 頭像的頭盔層): per helmet template, the masks drawn
 * back to front, each painted with one of the helmet's colour params. The files live in
 * `public/avatar-helmet/`; only the alpha channel matters. The admin keeps a copy of this table
 * (components/avatar/helmet-art.ts) and the backend lists the same templates in
 * AVATAR_HELMET_TEMPLATES: change all three together. Art brief: docs/avatar/art-brief.md 頭盔.
 */
export type HelmetArtPiece = {
  /** The mask, relative to public/avatar-helmet/. */
  file: string;
  /** The colour param that paints it. */
  color: string;
  /** Only drawn when a choice param has this value (stripe styles, patterns). */
  when?: { param: string; value: string };
};

export type HelmetArt = Readonly<Record<string, readonly HelmetArtPiece[]>>;

/** Every template's shell, whether its art has arrived or not. */
export const HELMET_ART_LAYOUT: HelmetArt = {
  "helmet.solid": [
    { file: "shell/helmet.solid/shell.png", color: "shellColor" },
    { file: "shell/helmet.solid/line.png", color: "lineColor" },
  ],
  "helmet.stripe": [
    { file: "shell/helmet.stripe/shell.png", color: "shellColor" },
    ...["center", "double", "diagonal"].map((value) => ({
      file: `shell/helmet.stripe/stripe-${value}.png`,
      color: "stripeColor",
      when: { param: "stripeStyle", value },
    })),
    { file: "shell/helmet.stripe/line.png", color: "lineColor" },
  ],
  "helmet.split": [
    { file: "shell/helmet.split/top.png", color: "topColor" },
    { file: "shell/helmet.split/bottom.png", color: "bottomColor" },
    { file: "shell/helmet.split/line.png", color: "lineColor" },
  ],
  "helmet.pattern": [
    { file: "shell/helmet.pattern/shell.png", color: "shellColor" },
    ...["checker", "star", "flame"].map((value) => ({
      file: `shell/helmet.pattern/pattern-${value}.png`,
      color: "patternColor",
      when: { param: "pattern", value },
    })),
    { file: "shell/helmet.pattern/line.png", color: "lineColor" },
  ],
};

/** The visor every template shares, drawn over the shell. */
export const VISOR_ART: Readonly<Record<AvatarHelmetLayer["visor"], readonly HelmetArtPiece[]>> = {
  down: [
    { file: "visor/down-fill.png", color: "visorColor" },
    { file: "visor/down-line.png", color: "lineColor" },
  ],
  up: [
    { file: "visor/up-fill.png", color: "visorColor" },
    { file: "visor/up-line.png", color: "lineColor" },
  ],
};

/** The templates whose art is in public/avatar-helmet/ (the backend's AVATAR_HELMET_TEMPLATES). */
export const HELMET_ART_READY: readonly string[] = ["helmet.solid", "helmet.stripe", "helmet.split", "helmet.pattern"];

export const HELMET_ART: HelmetArt = Object.fromEntries(
  HELMET_ART_READY.map((template) => [template, HELMET_ART_LAYOUT[template] ?? []]),
);

export const HELMET_ART_PATH = "/avatar-helmet/";

export type HelmetMask = { src: string; color: string };

function shown(piece: HelmetArtPiece, params: CosmeticParams): boolean {
  return !piece.when || params[piece.when.param] === piece.when.value;
}

/**
 * The masks to draw for a helmet, back to front, each with its colour; an unknown template (no art
 * here) draws nothing, and a piece whose colour is not #rrggbb is left out.
 */
export function helmetMasks(helmet: AvatarHelmetLayer, art: HelmetArt = HELMET_ART): HelmetMask[] {
  const shell = art[helmet.template];
  if (!shell) return [];
  const masks: HelmetMask[] = [];
  for (const piece of [...shell, ...VISOR_ART[helmet.visor]]) {
    const color = hexColor(helmet.params[piece.color]);
    if (color && shown(piece, helmet.params)) masks.push({ src: `${HELMET_ART_PATH}${piece.file}`, color });
  }
  return masks;
}

/** Every file a table needs, for the check that they exist. */
export function helmetArtFiles(art: HelmetArt): string[] {
  if (Object.keys(art).length === 0) return [];
  const pieces = [...Object.values(art).flat(), ...VISOR_ART.down, ...VISOR_ART.up];
  return [...new Set(pieces.map((piece) => piece.file))];
}
