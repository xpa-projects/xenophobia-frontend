import { atRest, type Body, bodyAt, type Bounds, limitVelocity, MAX_SPEED, step } from "./bubble-physics";

const DT = 1 / 60;
const FLOAT = { drift: true, glide: true };
const bounds: Bounds = { width: 1200, height: 760 };

/** Thirty in rows, large ones first, about as crowded as the stage allows. */
function crowd(): Body[] {
  return Array.from({ length: 30 }, (_, index) => {
    const r = index < 3 ? 92 : index < 12 ? 70 : 54;
    return bodyAt(100 + (index % 7) * 165, 100 + Math.floor(index / 7) * 140, r, index);
  });
}

const worstOverlap = (bodies: Body[]) => {
  let worst = 0;
  bodies.forEach((a, i) =>
    bodies.slice(i + 1).forEach((b) => {
      worst = Math.max(worst, a.r + b.r - Math.hypot(a.x - b.x, a.y - b.y));
    }),
  );
  return worst;
};

const inside = (body: Body) =>
  body.x >= body.r - 0.01 &&
  body.y >= body.r - 0.01 &&
  body.x <= bounds.width - body.r + 0.01 &&
  body.y <= bounds.height - body.r + 0.01;

describe("step", () => {
  it("floats a minute without leaving the stage, staying overlapped or speeding up", () => {
    const bodies = crowd();
    for (let frame = 0; frame < 3600; frame += 1) step(bodies, bounds, DT, FLOAT);
    expect(bodies.every(inside)).toBe(true);
    expect(worstOverlap(bodies)).toBeLessThan(3);
    expect(Math.max(...bodies.map((b) => Math.hypot(b.vx, b.vy)))).toBeLessThan(30);
  });

  it("drifts at 12 px a second at most when alone", () => {
    const body = bodyAt(600, 380, 50, 0);
    for (let frame = 0; frame < 600; frame += 1) step([body], bounds, DT, FLOAT);
    const speed = Math.hypot(body.vx, body.vy);
    expect(speed).toBeGreaterThan(5);
    expect(speed).toBeLessThanOrEqual(12.01);
  });

  it("caps a long frame, so a tab coming back does not jump", () => {
    const body = { ...bodyAt(100, 380, 50, 0), vx: MAX_SPEED };
    step([body], bounds, 10, FLOAT);
    expect(body.x).toBeLessThan(100 + MAX_SPEED * 0.033);
  });

  it("lets a held one push the others and never moves it", () => {
    const held = { ...bodyAt(300, 300, 60, 0), held: true };
    const other = bodyAt(340, 300, 60, 1);
    step([held, other], bounds, DT, { drift: false, glide: false });
    expect([held.x, held.y]).toEqual([300, 300]);
    expect(other.x).toBeCloseTo(420, 0);
    expect([other.vx, other.vy]).toEqual([0, 0]);
  });

  it("glides to a stop without the float, and stops at once without the glide", () => {
    const thrown = { ...bodyAt(300, 300, 50, 0), vx: 500 };
    step([thrown], bounds, DT, { drift: false, glide: true });
    expect(atRest([thrown])).toBe(false);
    for (let frame = 0; frame < 600; frame += 1) step([thrown], bounds, DT, { drift: false, glide: true });
    expect(thrown.x).toBeGreaterThan(400);
    expect(atRest([thrown])).toBe(true);
    const still = { ...bodyAt(300, 300, 50, 0), vx: 500 };
    step([still], bounds, DT, { drift: false, glide: false });
    expect([still.x, atRest([still])]).toEqual([300, true]);
  });

  it("separates two in the very same place", () => {
    const pair = [bodyAt(300, 300, 50, 0), bodyAt(300, 300, 50, 1)];
    step(pair, bounds, DT, FLOAT);
    expect(worstOverlap(pair)).toBeLessThan(0.01);
  });

  it("takes under 2 ms for thirty", () => {
    const bodies = crowd();
    for (let frame = 0; frame < 200; frame += 1) step(bodies, bounds, DT, FLOAT);
    const from = performance.now();
    for (let frame = 0; frame < 500; frame += 1) step(bodies, bounds, DT, FLOAT);
    expect((performance.now() - from) / 500).toBeLessThan(2);
  });
});

it("limits a throw, and a nonsense speed is none", () => {
  expect(limitVelocity(3000, 4000)).toEqual({ vx: MAX_SPEED * 0.6, vy: MAX_SPEED * 0.8 });
  expect(limitVelocity(10, -20)).toEqual({ vx: 10, vy: -20 });
  expect(limitVelocity(Infinity, 0)).toEqual({ vx: 0, vy: 0 });
});
