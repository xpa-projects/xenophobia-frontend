import { act, fireEvent, render, screen } from "@testing-library/react";
import { BubbleController, SLOW_FRAMES } from "./bubble-controller";
import { BubblePanel } from "./bubble-panel";
import { BubbleStage, type StageBubble } from "./bubble-stage";

const replace = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

let media: Record<string, boolean>;
let frames: FrameRequestCallback[];
let now: number;
let fireIntersect: (visible: boolean) => void;
let hidden: boolean;

/** Bubbles of 100 px in rows of ten on a stage of 1100 × 600, as far as the DOM of the tests goes. */
beforeAll(() => {
  const isBubble = (element: HTMLElement) => element.dataset?.bubble !== undefined;
  const nth = (element: HTMLElement) => [...(element.parentElement?.children ?? [])].indexOf(element);
  const define = (name: string, get: (this: HTMLElement) => number) =>
    Object.defineProperty(HTMLElement.prototype, name, { configurable: true, get });
  define("offsetWidth", function () {
    return isBubble(this) ? 100 : 0;
  });
  define("offsetLeft", function () {
    return isBubble(this) ? (nth(this) % 10) * 110 : 0;
  });
  define("offsetTop", function () {
    return isBubble(this) ? Math.floor(nth(this) / 10) * 110 : 0;
  });
  define("clientWidth", () => 1100);
  define("clientHeight", () => 600);
});

beforeEach(() => {
  media = {};
  frames = [];
  now = 0;
  hidden = false;
  window.localStorage.clear();
  replace.mockClear();
  window.matchMedia = ((query: string) => ({
    matches: media[query] ?? false,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
  jest.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => frames.push(callback));
  jest.spyOn(window, "cancelAnimationFrame").mockImplementation(() => (frames = []) as unknown as void);
  Object.defineProperty(document, "hidden", { configurable: true, get: () => hidden });
  (window as unknown as { IntersectionObserver: unknown }).IntersectionObserver = class {
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
      fireIntersect = (visible) => callback([{ isIntersecting: visible }]);
    }
    observe() {}
    disconnect() {}
  };
  window.CSS = { escape: (value: string) => value } as unknown as typeof window.CSS;
});

afterEach(() => {
  jest.restoreAllMocks();
  delete (document as { hidden?: unknown }).hidden;
});

const REDUCED = "(prefers-reduced-motion: reduce)";
const NARROW = "(max-width: 767.98px)";

function run(count: number, ms = 16) {
  act(() => {
    for (let i = 0; i < count && frames.length > 0; i += 1) {
      const next = frames.shift()!;
      now += ms;
      next(now);
    }
  });
}

const bubbles = (count: number): StageBubble[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `p${i + 1}`,
    size: "small",
    tone: "older",
    content: <a href={`#p${i + 1}`}>第 {i + 1} 則</a>,
  }));

const items = bubbles(30);
function stage(props: Partial<Parameters<typeof BubbleStage>[0]> = {}) {
  return (
    <BubbleStage
      label="留言"
      bubbles={items}
      units={{}}
      page={1}
      pages={1}
      nextHref="/wall"
      focusId={null}
      {...props}
    />
  );
}

const bubble = (id: string) => document.querySelector<HTMLElement>(`[data-bubble="${id}"]`)!;
const place = (id: string) => bubble(id).style.transform;

/** jsdom has no PointerEvent: a MouseEvent with what the controller reads. */
function pointer(target: Element, type: string, x: number, y: number) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 });
  Object.assign(event, { pointerId: 1, isPrimary: true });
  act(() => void target.dispatchEvent(event));
}

const HOME = "translate3d(0.00px, 0.00px, 0)";

describe("floating", () => {
  it("starts where the page put the bubbles, then moves them", () => {
    render(stage());
    expect(place("p1")).toBe(HOME);
    run(30);
    expect(place("p1")).not.toBe(HOME);
  });

  it("draws nothing in a background tab, off screen or with a message open", () => {
    const { rerender } = render(stage());
    expect(frames).toHaveLength(1);
    hidden = true;
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(frames).toHaveLength(0);
    hidden = false;
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(frames).toHaveLength(1);
    act(() => fireIntersect(false));
    expect(frames).toHaveLength(0);
    act(() => fireIntersect(true));
    expect(frames).toHaveLength(1);
    jest.useFakeTimers({ doNotFake: ["requestAnimationFrame", "cancelAnimationFrame"] });
    rerender(stage({ focusId: "p1" }));
    act(() => void jest.advanceTimersByTime(1000));
    expect(frames).toHaveLength(0);
    rerender(stage());
    act(() => void jest.advanceTimersByTime(1000));
    expect(frames).toHaveLength(1);
    jest.useRealTimers();
  });

  it("gives up floating on a device that cannot keep up, but one slow frame is nothing", () => {
    render(stage());
    run(5, 100);
    run(1, 16);
    expect(screen.getByRole("button", { name: "暫停漂浮" })).toBeInTheDocument();
    run(SLOW_FRAMES + 1, 50);
    expect(screen.getByRole("button", { name: "繼續漂浮" })).toBeInTheDocument();
    expect(window.localStorage).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "繼續漂浮" }));
    expect(screen.getByRole("button", { name: "暫停漂浮" })).toBeInTheDocument();
    expect(frames).toHaveLength(1);
  });

  it("remembers 暫停漂浮 in this browser", () => {
    const { unmount } = render(stage());
    fireEvent.click(screen.getByRole("button", { name: "暫停漂浮" }));
    run(600);
    expect(frames).toHaveLength(0);
    unmount();
    render(stage());
    expect(screen.getByRole("button", { name: "繼續漂浮" })).toBeInTheDocument();
    expect(frames).toHaveLength(0);
    expect(place("p1")).toBe(HOME);
  });

  it("still pauses when the browser refuses to store it", () => {
    jest.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const refuse = () => {
      throw new Error("blocked");
    };
    const set = jest.spyOn(Storage.prototype, "setItem").mockImplementation(refuse);
    render(stage());
    fireEvent.click(screen.getByRole("button", { name: "暫停漂浮" }));
    expect(screen.getByRole("button", { name: "繼續漂浮" })).toBeInTheDocument();
    set.mockRestore();
    jest.spyOn(Storage.prototype, "removeItem").mockImplementation(refuse);
    fireEvent.click(screen.getByRole("button", { name: "繼續漂浮" }));
    expect(screen.getByRole("button", { name: "暫停漂浮" })).toBeInTheDocument();
  });
});

describe("pushing", () => {
  const follow = jest.fn((event: MouseEvent) => event.preventDefault());
  const press = (id: string, path: [number, number][]) => {
    const link = bubble(id).querySelector("a")!;
    link.addEventListener("click", follow);
    pointer(link, "pointerdown", ...path[0]);
    path.slice(1).forEach((point) => pointer(link, "pointermove", ...point));
    return link;
  };
  beforeEach(() => {
    media[REDUCED] = true;
    follow.mockClear();
  });

  it("follows the pointer, pushes the others and is not a click", () => {
    render(stage());
    const link = press("p1", [
      [50, 50],
      [60, 50],
      [170, 50],
    ]);
    run(1);
    expect(place("p1")).toBe("translate3d(110.00px, 0.00px, 0)");
    expect(place("p2")).not.toBe(HOME);
    pointer(link, "pointerup", 170, 50);
    act(() => link.click());
    expect(follow).not.toHaveBeenCalled();
    act(() => link.click());
    expect(follow).toHaveBeenCalledTimes(1);
  });

  it("is a click when the pointer hardly moved", () => {
    render(stage());
    const link = press("p1", [
      [50, 50],
      [54, 52],
    ]);
    pointer(link, "pointerup", 54, 52);
    act(() => link.click());
    expect(follow).toHaveBeenCalledTimes(1);
    expect(place("p1")).toBe(HOME);
  });

  it("lets go when the browser takes the pointer over", () => {
    render(stage());
    const link = press("p1", [
      [50, 50],
      [50, 300],
    ]);
    pointer(link, "pointercancel", 50, 300);
    expect(bubble("p1")).not.toHaveAttribute("data-held");
    const left = place("p1");
    pointer(link, "pointermove", 400, 300);
    run(5);
    expect(place("p1")).toBe(left);
  });

  it("neither floats nor glides with reduced motion, and offers nothing to pause", () => {
    render(stage());
    expect(frames).toHaveLength(0);
    expect(screen.queryByRole("button", { name: /漂浮/ })).toBeNull();
    const link = press("p1", [
      [50, 50],
      [50, 500],
    ]);
    run(1);
    pointer(link, "pointerup", 50, 500);
    const left = place("p1");
    run(20);
    expect(place("p1")).toBe(left);
    expect(frames).toHaveLength(0);
  });
});

describe("換一批", () => {
  const next = () => fireEvent.click(screen.getByRole("link", { name: "換一批" }));
  const group = () => screen.getByRole("list", { name: "留言" }).getAttribute("data-group");
  const cancelled = () => {
    let prevented = false;
    const see = (event: Event) => {
      prevented = event.defaultPrevented;
      event.preventDefault();
    };
    document.addEventListener("click", see, { once: true });
    next();
    return prevented;
  };

  it("shows ten at a time on a phone before the next page", () => {
    media[NARROW] = true;
    const { rerender } = render(stage({ pages: 2, nextHref: "/wall?page=2" }));
    expect(group()).toBe("0");
    expect(cancelled()).toBe(true);
    expect(group()).toBe("1");
    expect(cancelled()).toBe(true);
    expect(group()).toBe("2");
    expect(cancelled()).toBe(false);
    rerender(stage({ page: 2, pages: 2, nextHref: "/wall", bubbles: bubbles(15) }));
    expect(group()).toBe("0");
    expect(cancelled()).toBe(true);
    expect(group()).toBe("1");
    expect(cancelled()).toBe(false);
    rerender(stage({ pages: 2 }));
    expect(group()).toBe("0");
  });

  it("goes round a single page, and is not there for ten or fewer", () => {
    media[NARROW] = true;
    const { rerender } = render(stage({ bubbles: bubbles(15) }));
    expect(screen.getByRole("link", { name: "換一批" })).toHaveClass("bubble-next-group");
    expect(cancelled()).toBe(true);
    expect(group()).toBe("1");
    expect(cancelled()).toBe(true);
    expect(group()).toBe("0");
    rerender(stage({ bubbles: bubbles(10) }));
    expect(screen.queryByRole("link", { name: "換一批" })).toBeNull();
  });

  it("goes straight to the next page on a wide screen", () => {
    render(stage({ pages: 2, nextHref: "/wall?page=2" }));
    expect(cancelled()).toBe(false);
    expect(group()).toBe("0");
  });
});

describe("with a message open", () => {
  const panel = (id: string) => (
    <BubblePanel key={id} labelledBy="t" closeHref="/wall?kind=wish">
      <h2 id="t">{id}</h2>
    </BubblePanel>
  );

  it("moves only that bubble, keeps the rest, and takes and gives back the focus", () => {
    media[REDUCED] = true;
    const { rerender } = render(stage());
    rerender(stage({ focusId: "p1", children: panel("p1") }));
    expect(place("p1")).toBe("translate3d(500.00px, 250.00px, 0)");
    expect(bubble("p1")).not.toHaveClass("bubble-moving");
    expect(place("p2")).toBe(HOME);
    expect(screen.getByRole("region", { name: "p1" })).toHaveFocus();
    // A reply or a vote draws the page again: still open, nothing moved, the focus left alone.
    (document.activeElement as HTMLElement).blur();
    rerender(stage({ focusId: "p1", bubbles: bubbles(30), children: panel("p1") }));
    expect(place("p1")).toBe("translate3d(500.00px, 250.00px, 0)");
    expect(place("p2")).toBe(HOME);
    expect(document.body).toHaveFocus();
    rerender(stage());
    expect(place("p1")).toBe(HOME);
    expect(bubble("p1").querySelector("a")).toHaveFocus();
  });

  it("gives the focus to the wall when the bubble is not there", () => {
    const { rerender } = render(stage({ focusId: "gone", children: panel("gone") }));
    rerender(stage());
    expect(screen.getByRole("list", { name: "留言" })).toHaveFocus();
  });

  it("closes with Esc, unless a dialog in it takes the key", () => {
    render(stage({ focusId: "p1", children: panel("p1") }));
    const query = jest.spyOn(document, "querySelector").mockReturnValue(document.body);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(replace).not.toHaveBeenCalled();
    query.mockReturnValue(null);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(replace).toHaveBeenCalledWith("/wall?kind=wish", { scroll: false });
  });
});

it("stops for good once it is gone", () => {
  const list = document.createElement("ul");
  const controller = new BubbleController(list, jest.fn());
  controller.destroy();
  expect(controller.isRunning()).toBe(false);
});
