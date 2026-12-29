import { moveDrag, startDrag, throwVelocity } from "./bubble-drag";
import { MAX_SPEED } from "./bubble-physics";

const at = (x: number, y: number, time: number) => ({ x, y, at: time });

it("is a press until it moved more than 6 px", () => {
  const drag = moveDrag(startDrag(at(0, 0, 0)), at(6, 0, 10));
  expect(drag.dragging).toBe(false);
  expect(throwVelocity(drag, 10)).toEqual({ vx: 0, vy: 0 });
  expect(moveDrag(drag, at(5, 5, 20)).dragging).toBe(true);
});

it("stays a drag when the pointer comes back", () => {
  const drag = moveDrag(moveDrag(startDrag(at(0, 0, 0)), at(40, 0, 20)), at(0, 0, 40));
  expect(drag.dragging).toBe(true);
});

it("throws with the last moments' speed, limited", () => {
  let drag = startDrag(at(0, 0, 0));
  drag = moveDrag(drag, at(100, 0, 1000));
  drag = moveDrag(drag, at(110, 5, 1050));
  expect(throwVelocity(drag, 1050)).toEqual({ vx: 200, vy: 100 });
  const wild = moveDrag(drag, at(5000, 5, 1060));
  expect(Math.hypot(...Object.values(throwVelocity(wild, 1060)))).toBeCloseTo(MAX_SPEED);
});

it("does not throw after holding still", () => {
  const drag = moveDrag(startDrag(at(0, 0, 0)), at(100, 0, 50));
  expect(throwVelocity(drag, 400)).toEqual({ vx: 0, vy: 0 });
});
