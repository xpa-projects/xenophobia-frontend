import { type Drag, moveDrag, startDrag, throwVelocity } from "./bubble-drag";
import { atRest, type Body, bodyAt, type Bounds, clampInside, separate, step } from "./bubble-physics";

/**
 * Moves the bubbles the server laid out (spec member-wall-bubbles). They stay ordinary list items in the flow;
 * this only writes `transform`, from where each one already is, so nothing jumps on hydration. Without a frame
 * to draw there is no loop at all.
 */

export type Motion = {
  /** Float on their own: not paused, no reduced motion. */
  drift: boolean;
  /** Slide on after a throw: no reduced motion. */
  glide: boolean;
  /** The bubble whose message is open; it moves to the middle and the rest hold still. */
  focusId: string | null;
};

type Bubble = { element: HTMLElement; homeX: number; homeY: number; body: Body };
type Held = { id: string; pointerId: number; drag: Drag; offsetX: number; offsetY: number };

/** Frames longer than this, this many in a row, mean the device cannot keep up. */
export const SLOW_FRAME_MS = 32;
export const SLOW_FRAMES = 20;
/** `.bubble-moving` in globals.css takes this long. */
const FOCUS_MS = 320;

export class BubbleController {
  private bubbles = new Map<string, Bubble>();
  private bounds: Bounds = { width: 0, height: 0 };
  private motion: Motion = { drift: false, glide: false, focusId: null };
  private held: Held | null = null;
  private swallowClick = false;
  private frame: number | null = null;
  private lastFrame: number | null = null;
  private slowFrames = 0;
  private onScreen = true;
  /** Until then the focused bubble is on its way back and the CSS moves it. */
  private returnTimer: number | null = null;
  private readonly cleanups: (() => void)[] = [];

  constructor(
    private readonly list: HTMLElement,
    /** The device cannot keep up: the page stops the float. */
    private readonly onTired: () => void,
  ) {
    this.listen(list, "pointerdown", this.pointerDown);
    this.listen(list, "pointermove", this.pointerMove);
    this.listen(list, "pointerup", this.pointerUp);
    this.listen(list, "pointercancel", this.pointerCancel);
    this.listen(list, "click", this.click, true);
    this.listen(document, "visibilitychange", () => this.wake());
    if (typeof IntersectionObserver === "function") {
      const observer = new IntersectionObserver(([entry]) => {
        this.onScreen = entry.isIntersecting;
        this.wake();
      });
      observer.observe(list);
      this.cleanups.push(() => observer.disconnect());
    }
    if (typeof ResizeObserver === "function") {
      const observer = new ResizeObserver(() => {
        if (list.clientWidth !== this.bounds.width || list.clientHeight !== this.bounds.height) this.measure();
      });
      observer.observe(list);
      this.cleanups.push(() => observer.disconnect());
    }
  }

  destroy(): void {
    this.stop();
    if (this.returnTimer !== null) window.clearTimeout(this.returnTimer);
    this.cleanups.forEach((cleanup) => cleanup());
  }

  /**
   * Reads what is laid out now: after hydration, new messages, another group of ten or a new window size.
   * Bubbles already moving keep their place (moved along with the stage's size), new ones start where the
   * page put them.
   */
  measure(): void {
    const before = this.bounds;
    this.bounds = { width: this.list.clientWidth, height: this.list.clientHeight };
    const scaleX = before.width ? this.bounds.width / before.width : 1;
    const scaleY = before.height ? this.bounds.height / before.height : 1;
    const known = this.bubbles;
    this.bubbles = new Map();
    this.list.querySelectorAll<HTMLElement>("[data-bubble]").forEach((element, index) => {
      const r = element.offsetWidth / 2;
      const id = element.dataset.bubble ?? "";
      // Hidden: in another group of ten.
      if (r === 0) {
        element.style.transform = "";
        return;
      }
      const homeX = element.offsetLeft + r;
      const homeY = element.offsetTop + r;
      const old = known.get(id)?.body;
      const body = old ?? bodyAt(homeX, homeY, r, index);
      if (old) Object.assign(old, { x: old.x * scaleX, y: old.y * scaleY, r });
      clampInside(body, this.bounds);
      this.bubbles.set(id, { element, homeX, homeY, body });
    });
    if (this.held && !this.bubbles.has(this.held.id)) this.held = null;
    // Newcomers may have landed on others; on the first look the rows never overlap.
    if (known.size > 0) for (let pass = 0; pass < 10; pass += 1) separate(this.bodies(), this.bounds, false);
    this.paint();
    this.wake();
  }

  setMotion(motion: Motion): void {
    const { focusId } = this.motion;
    this.motion = motion;
    this.slowFrames = 0;
    if (focusId !== motion.focusId) this.moveFocus(focusId, motion);
    this.paint();
    this.wake();
  }

  /** Whether a frame is worth drawing now. */
  isRunning(): boolean {
    return this.frame !== null;
  }

  private moveFocus(from: string | null, { focusId, glide }: Motion): void {
    if (this.returnTimer !== null) window.clearTimeout(this.returnTimer);
    this.returnTimer = null;
    // The rest stop where they are, so nothing slides while the message is read.
    if (focusId) for (const { body } of this.bubbles.values()) if (!body.held) Object.assign(body, { vx: 0, vy: 0 });
    if (!glide) return;
    const moving = [from, focusId].flatMap((id) => (id && this.bubbles.get(id)?.element) || []);
    moving.forEach((element) => element.classList.add("bubble-moving"));
    this.returnTimer = window.setTimeout(() => {
      this.returnTimer = null;
      moving.forEach((element) => element.classList.remove("bubble-moving"));
      this.wake();
    }, FOCUS_MS);
  }

  private bodies(): Body[] {
    return [...this.bubbles.values()].map(({ body }) => body);
  }

  /** The middle of what the panel leaves free of the stage. */
  private focusSpot(): { x: number; y: number } {
    const { width, height } = this.bounds;
    const panel = document.querySelector("[data-bubble-panel]")?.getBoundingClientRect();
    const stage = this.list.getBoundingClientRect();
    const covers = panel && panel.top < stage.bottom && panel.left > stage.left + 1;
    return { x: (covers ? panel.left - stage.left : width) / 2, y: height / 2 };
  }

  private paint(): void {
    const spot = this.motion.focusId ? this.focusSpot() : null;
    for (const [id, { element, homeX, homeY, body }] of this.bubbles) {
      const { x, y } = spot && id === this.motion.focusId ? spot : body;
      element.style.transform = `translate3d(${(x - homeX).toFixed(2)}px, ${(y - homeY).toFixed(2)}px, 0)`;
    }
  }

  private shouldRun(): boolean {
    if (document.hidden || !this.onScreen || this.returnTimer !== null || this.bubbles.size === 0) return false;
    if (this.held?.drag.dragging) return true;
    if (this.motion.focusId) return this.motion.glide && !atRest(this.others());
    return this.motion.drift || (this.motion.glide && !atRest(this.bodies()));
  }

  /** Everything but the focused bubble, which is shown elsewhere and pushes nobody. */
  private others(): Body[] {
    return [...this.bubbles].filter(([id]) => id !== this.motion.focusId).map(([, { body }]) => body);
  }

  private wake(): void {
    if (!this.shouldRun()) {
      this.stop();
      return;
    }
    if (this.frame === null) this.frame = requestAnimationFrame(this.tick);
  }

  private stop(): void {
    if (this.frame !== null) cancelAnimationFrame(this.frame);
    this.frame = null;
    this.lastFrame = null;
  }

  private readonly tick = (now: number): void => {
    this.frame = null;
    const elapsed = this.lastFrame === null ? 0 : now - this.lastFrame;
    this.lastFrame = now;
    this.watchPace(elapsed);
    const { drift, glide, focusId } = this.motion;
    step(this.others(), this.bounds, elapsed / 1000, { drift: drift && !focusId, glide });
    this.paint();
    if (this.shouldRun()) this.frame = requestAnimationFrame(this.tick);
    else this.stop();
  };

  private watchPace(elapsed: number): void {
    this.slowFrames = elapsed > SLOW_FRAME_MS ? this.slowFrames + 1 : 0;
    if (this.slowFrames < SLOW_FRAMES || !this.motion.drift) return;
    this.slowFrames = 0;
    this.motion = { ...this.motion, drift: false };
    this.onTired();
  }

  private readonly pointerDown = (event: PointerEvent): void => {
    this.swallowClick = false;
    if (this.held?.drag.dragging || !event.isPrimary || event.button !== 0) return;
    const element = (event.target as Element).closest<HTMLElement>("[data-bubble]");
    const id = element?.dataset.bubble;
    const bubble = id ? this.bubbles.get(id) : undefined;
    if (!id || !bubble || id === this.motion.focusId) return;
    this.held = {
      id,
      pointerId: event.pointerId,
      drag: startDrag({ x: event.clientX, y: event.clientY, at: event.timeStamp }),
      offsetX: bubble.body.x - event.clientX,
      offsetY: bubble.body.y - event.clientY,
    };
  };

  private readonly pointerMove = (event: PointerEvent): void => {
    const held = this.held;
    const bubble = held && this.bubbles.get(held.id);
    if (!held || !bubble || event.pointerId !== held.pointerId) return;
    const before = held.drag.dragging;
    held.drag = moveDrag(held.drag, { x: event.clientX, y: event.clientY, at: event.timeStamp });
    if (!held.drag.dragging) return;
    if (!before) {
      // It floated on under a pointer that had not moved yet: carry it from where it is now.
      held.offsetX = bubble.body.x - event.clientX;
      held.offsetY = bubble.body.y - event.clientY;
      bubble.body.held = true;
      bubble.element.dataset.held = "";
      this.list.setPointerCapture?.(event.pointerId);
    }
    bubble.body.x = event.clientX + held.offsetX;
    bubble.body.y = event.clientY + held.offsetY;
    clampInside(bubble.body, this.bounds);
    this.wake();
  };

  private readonly pointerUp = (event: PointerEvent): void => this.release(event, true);

  /** The browser took the pointer over: let go without a throw and without a click. */
  private readonly pointerCancel = (event: PointerEvent): void => this.release(event, false);

  private release(event: PointerEvent, thrown: boolean): void {
    const held = this.held;
    if (!held || event.pointerId !== held.pointerId) return;
    this.held = null;
    if (!held.drag.dragging) return;
    this.swallowClick = true;
    // The click, if there is one, comes before the next task.
    window.setTimeout(() => (this.swallowClick = false));
    const bubble = this.bubbles.get(held.id);
    if (!bubble) return;
    delete bubble.element.dataset.held;
    const speed = thrown && this.motion.glide ? throwVelocity(held.drag, event.timeStamp) : { vx: 0, vy: 0 };
    Object.assign(bubble.body, speed, { held: false });
    this.wake();
  }

  private readonly click = (event: MouseEvent): void => {
    if (!this.swallowClick) return;
    this.swallowClick = false;
    event.preventDefault();
    event.stopPropagation();
  };

  private listen<T extends Event>(
    target: EventTarget,
    type: string,
    handler: (event: T) => void,
    capture = false,
  ): void {
    target.addEventListener(type, handler as EventListener, capture);
    this.cleanups.push(() => target.removeEventListener(type, handler as EventListener, capture));
  }
}
