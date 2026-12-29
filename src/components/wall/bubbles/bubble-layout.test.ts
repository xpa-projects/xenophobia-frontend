import { BUBBLE_WEIGHT, type BubbleSize, bubbleUnits, groupCount, MAX_COVER, smallDiameter } from "./bubble-layout";

const page = (large: number, medium: number, small: number): BubbleSize[] => [
  ...Array<BubbleSize>(large).fill("large"),
  ...Array<BubbleSize>(medium).fill("medium"),
  ...Array<BubbleSize>(small).fill("small"),
];

describe("smallDiameter", () => {
  it.each([
    [page(3, 9, 18), 0.6],
    [page(10, 0, 0), 1.5],
    [page(0, 0, 10), 1.5],
    [page(1, 0, 0), 0.6],
  ])("covers at most 55% of the stage (%#)", (sizes, ratio) => {
    const unit = smallDiameter(sizes, ratio);
    const cover = sizes.reduce((sum, size) => sum + (Math.PI / 4) * (BUBBLE_WEIGHT[size] * unit) ** 2, 0);
    expect(cover).toBeLessThanOrEqual(MAX_COVER * ratio);
    expect(unit).toBeGreaterThan(0.05);
  });

  it("is smaller the more there are", () => {
    expect(smallDiameter(page(3, 9, 18), 0.6)).toBeLessThan(smallDiameter(page(1, 3, 6), 0.6));
  });
});

it("gives the whole page and each ten a unit in container sizes", () => {
  const units = bubbleUnits(page(3, 9, 18));
  const one = String.raw`min\([\d.]+cqw, [\d.]+cqh\)`;
  expect(units["--bubble-wide"]).toMatch(new RegExp(`^max\\(${one}, ${one}\\)$`));
  expect(Object.keys(units)).toEqual(["--bubble-wide", ...[0, 1, 2].map((group) => `--bubble-narrow-${group}`)]);
  expect(units["--bubble-narrow-0"]).toMatch(new RegExp(`^${one}$`));
});

it("groups a page by ten", () => {
  expect([0, 1, 10, 11, 15, 30].map(groupCount)).toEqual([1, 1, 1, 2, 2, 3]);
});
