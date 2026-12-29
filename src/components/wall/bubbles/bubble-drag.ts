import { limitVelocity } from "./bubble-physics";

/** Telling a drag from a press (spec member-wall-bubbles 「推動泡泡」). Pure; times in ms. */

export type DragPoint = { x: number; y: number; at: number };

export type Drag = {
  from: DragPoint;
  /** The latest points, oldest first, for the speed on letting go. */
  recent: DragPoint[];
  /** Past the threshold once, so letting go is never a click, even back where it began. */
  dragging: boolean;
};

export const DRAG_THRESHOLD = 6;
/** Only what the pointer did just before letting go counts as the throw. */
const THROW_WINDOW_MS = 100;

export const startDrag = (point: DragPoint): Drag => ({ from: point, recent: [point], dragging: false });

export function moveDrag(drag: Drag, point: DragPoint): Drag {
  return {
    from: drag.from,
    recent: [...drag.recent.filter((earlier) => point.at - earlier.at <= THROW_WINDOW_MS), point],
    dragging: drag.dragging || Math.hypot(point.x - drag.from.x, point.y - drag.from.y) > DRAG_THRESHOLD,
  };
}

/** The speed to leave the bubble with, px per second; none after a press or a pause before letting go. */
export function throwVelocity(drag: Drag, at: number): { vx: number; vy: number } {
  const recent = drag.recent.filter((point) => at - point.at <= THROW_WINDOW_MS);
  const first = recent[0];
  const last = recent.at(-1);
  if (!drag.dragging || !first || !last || last.at <= first.at) return { vx: 0, vy: 0 };
  const seconds = (last.at - first.at) / 1000;
  return limitVelocity((last.x - first.x) / seconds, (last.y - first.y) / seconds);
}
