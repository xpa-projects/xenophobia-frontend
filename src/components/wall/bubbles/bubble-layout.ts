import type { WallListItem } from "@/types/wall";

/**
 * How big the bubbles are drawn (spec member-wall-bubbles 「泡泡的大小與新舊」). Pure. The server lays them out
 * in rows without knowing the screen, so the size is worked out here for a stage of a given shape and handed to
 * the CSS as container units: a stage of any other shape then has room to spare, never too little.
 */

export type BubbleSize = WallListItem["size"];

/** Diameters, the small one being 1; `globals.css` has the same numbers. */
export const BUBBLE_WEIGHT: Record<BubbleSize, number> = { large: 1.7, medium: 1.3, small: 1 };
/** Between two bubbles in the static rows, of the small diameter. */
export const BUBBLE_GAP = 0.1;
/** The most of the stage the circles may cover, so there is somewhere to push them. */
export const MAX_COVER = 0.55;

/** One phone shows ten at a time, a wider screen the whole page (the backend's page of 30). */
export const BUBBLES_PER_GROUP = 10;

/** Height to width of the stages worth fitting well. */
const STAGE_RATIO = { landscape: 0.6, upright: 1.2, phone: 1.5 };

export const groupCount = (bubbles: number) => Math.max(1, Math.ceil(bubbles / BUBBLES_PER_GROUP));

function fits(weights: number[], unit: number, ratio: number): boolean {
  const gap = BUBBLE_GAP * unit;
  let height = 0;
  let rowWidth = 0;
  let rowHeight = 0;
  for (const weight of weights) {
    const diameter = weight * unit;
    if (diameter > 1) return false;
    if (rowWidth > 0 && rowWidth + gap + diameter > 1) {
      height += rowHeight + gap;
      rowWidth = 0;
      rowHeight = 0;
    }
    rowWidth += (rowWidth > 0 ? gap : 0) + diameter;
    rowHeight = Math.max(rowHeight, diameter);
  }
  const cover = weights.reduce((sum, weight) => sum + (Math.PI / 4) * (weight * unit) ** 2, 0);
  return height + rowHeight <= ratio && cover <= MAX_COVER * ratio;
}

/** The small diameter, as a share of the width of a stage `ratio` times as high as it is wide. */
export function smallDiameter(sizes: BubbleSize[], ratio: number): number {
  const weights = sizes.map((size) => BUBBLE_WEIGHT[size]);
  // Fewer in a row is not always lower, so walk down instead of halving.
  let unit = 0.6;
  while (unit > 0.02 && !fits(weights, unit, ratio)) unit *= 0.99;
  // Leaves room for the browser rounding widths up.
  return unit * 0.985;
}

/**
 * The custom properties the stage draws with: `--bubble-wide` for the whole page (worked out for a landscape and
 * an upright stage; either one fits any stage, so the larger is taken) and `--bubble-narrow-<group>` for each ten.
 */
export function bubbleUnits(sizes: BubbleSize[]): Record<string, string> {
  const wide = [STAGE_RATIO.landscape, STAGE_RATIO.upright].map((ratio) => inContainer(sizes, ratio));
  const units: Record<string, string> = { "--bubble-wide": `max(${wide.join(", ")})` };
  for (let group = 0; group < groupCount(sizes.length); group += 1) {
    const shown = sizes.slice(group * BUBBLES_PER_GROUP, (group + 1) * BUBBLES_PER_GROUP);
    units[`--bubble-narrow-${group}`] = inContainer(shown, STAGE_RATIO.phone);
  }
  return units;
}

function inContainer(sizes: BubbleSize[], ratio: number): string {
  const unit = smallDiameter(sizes, ratio) * 100;
  return `min(${unit.toFixed(2)}cqw, ${(unit / ratio).toFixed(2)}cqh)`;
}
