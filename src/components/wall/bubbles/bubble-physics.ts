/**
 * The wall's bubbles as circles in a box (spec member-wall-bubbles 「泡泡的漂浮」「推動泡泡」): a slow drift,
 * drag, collisions and walls. Pure apart from moving the bodies it is given; made for feel, not realism.
 * Lengths are CSS px, times seconds.
 */

export type Body = {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  /** Where it is drifting to, in radians; turns slowly. */
  heading: number;
  /** How fast and which way the heading turns, radians per second. */
  turn: number;
  /** In the member's hand: pushes the others and is moved by nobody but the pointer. */
  held?: boolean;
};

export type Bounds = { width: number; height: number };

export type StepOptions = {
  /** Float on their own. */
  drift: boolean;
  /** Keep a speed after a push or a throw. */
  glide: boolean;
};

export const DRIFT_SPEED = 12;
export const MAX_SPEED = 900;
/** The longest step, so a tab coming back does not jump. */
export const MAX_DT = 0.032;
/** Slower than this, a bubble that does not float has stopped. */
export const REST_SPEED = 4;

/** How quickly a speed falls back to the drift, per second. */
const DRAG = 1.6;
const BOUNCE = 0.5;
/** Passes that move overlapping circles apart; a crowd needs a few. */
const SEPARATION_PASSES = 8;

/** The same body always starts the same way, so nothing depends on chance. */
export function bodyAt(x: number, y: number, r: number, index: number): Body {
  return { x, y, r, vx: 0, vy: 0, heading: index * 2.4, turn: (index % 2 ? 1 : -1) * (0.15 + (index % 5) * 0.05) };
}

const clamp = (value: number, min: number, max: number) =>
  max < min ? (min + max) / 2 : Math.min(max, Math.max(min, value));

export function clampInside(body: Body, { width, height }: Bounds): void {
  body.x = clamp(body.x, body.r, width - body.r);
  body.y = clamp(body.y, body.r, height - body.r);
}

/** At most MAX_SPEED, whatever the pointer did. */
export function limitVelocity(vx: number, vy: number): { vx: number; vy: number } {
  const speed = Math.hypot(vx, vy);
  if (!Number.isFinite(speed)) return { vx: 0, vy: 0 };
  return speed > MAX_SPEED ? { vx: (vx / speed) * MAX_SPEED, vy: (vy / speed) * MAX_SPEED } : { vx, vy };
}

/** Moves overlapping circles apart, the smaller one further, and keeps all of them inside. */
export function separate(bodies: Body[], bounds: Bounds, bounce: boolean): void {
  for (let pass = 0; pass < SEPARATION_PASSES; pass += 1) {
    let touched = false;
    for (let i = 0; i < bodies.length; i += 1) {
      for (let j = i + 1; j < bodies.length; j += 1) {
        // Speeds are exchanged once a step, however many passes the crowd needs.
        if (collide(bodies[i], bodies[j], bounce && pass === 0)) touched = true;
      }
    }
    for (const body of bodies) if (!body.held) clampInside(body, bounds);
    if (!touched) return;
  }
}

function collide(a: Body, b: Body, bounce: boolean): boolean {
  const reach = a.r + b.r;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const squared = dx * dx + dy * dy;
  if (squared >= reach * reach || (a.held && b.held)) return false;
  const distance = Math.sqrt(squared);
  const nx = distance > 0 ? dx / distance : 1;
  const ny = distance > 0 ? dy / distance : 0;
  const massA = a.r * a.r;
  const massB = b.r * b.r;
  const shareA = a.held ? 0 : b.held ? 1 : massB / (massA + massB);
  const overlap = reach - distance;
  a.x -= nx * overlap * shareA;
  a.y -= ny * overlap * shareA;
  b.x += nx * overlap * (1 - shareA);
  b.y += ny * overlap * (1 - shareA);
  if (bounce) {
    const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (closing > 0) {
      const impulse = closing * (1 + BOUNCE);
      a.vx -= nx * impulse * shareA;
      a.vy -= ny * impulse * shareA;
      b.vx += nx * impulse * (1 - shareA);
      b.vy += ny * impulse * (1 - shareA);
    }
  }
  return true;
}

/** One frame. `dt` is in seconds and capped at MAX_DT. */
export function step(bodies: Body[], bounds: Bounds, dt: number, { drift, glide }: StepOptions): void {
  const time = Math.min(Math.max(dt, 0), MAX_DT);
  const ease = 1 - Math.exp(-DRAG * time);
  for (const body of bodies) {
    if (body.held) continue;
    if (!glide) {
      body.vx = 0;
      body.vy = 0;
      continue;
    }
    body.heading += body.turn * time;
    const goalX = drift ? Math.cos(body.heading) * DRIFT_SPEED : 0;
    const goalY = drift ? Math.sin(body.heading) * DRIFT_SPEED : 0;
    ({ vx: body.vx, vy: body.vy } = limitVelocity(
      body.vx + (goalX - body.vx) * ease,
      body.vy + (goalY - body.vy) * ease,
    ));
    body.x += body.vx * time;
    body.y += body.vy * time;
    bounceOffWalls(body, bounds);
  }
  separate(bodies, bounds, glide);
}

function bounceOffWalls(body: Body, { width, height }: Bounds): void {
  const hitX = body.x < body.r ? 1 : body.x > width - body.r ? -1 : 0;
  const hitY = body.y < body.r ? 1 : body.y > height - body.r ? -1 : 0;
  if (hitX) {
    body.vx = hitX * Math.abs(body.vx) * BOUNCE;
    // Turn back in, or it would lean on the wall until its heading came round.
    body.heading = Math.atan2(Math.sin(body.heading), hitX * Math.abs(Math.cos(body.heading)));
  }
  if (hitY) {
    body.vy = hitY * Math.abs(body.vy) * BOUNCE;
    body.heading = Math.atan2(hitY * Math.abs(Math.sin(body.heading)), Math.cos(body.heading));
  }
}

/** Whether nothing moves any more (only asked while they do not float). */
export function atRest(bodies: Body[]): boolean {
  return bodies.every((body) => !body.held && Math.hypot(body.vx, body.vy) < REST_SPEED);
}
