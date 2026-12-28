const KEY = "xpa-draw-reveal";
const CHANGED = "xpa-draw-reveal-changed";

/** Whether this browser asked for no reveal (spec avatar-draws 抽取演出); storage that fails counts as not asked. */
export function revealMuted(): boolean {
  try {
    return window.localStorage.getItem(KEY) === "off";
  } catch {
    return false;
  }
}

export function setRevealMuted(muted: boolean): void {
  try {
    if (muted) window.localStorage.setItem(KEY, "off");
    else window.localStorage.removeItem(KEY);
  } catch {
    // Private mode or full storage: the reveal simply keeps playing.
  }
  window.dispatchEvent(new Event(CHANGED));
}

/** For useSyncExternalStore: this tab's changes and other tabs'. */
export function onRevealSetting(listener: () => void): () => void {
  window.addEventListener(CHANGED, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(CHANGED, listener);
    window.removeEventListener("storage", listener);
  };
}

/** Whether the reveal plays now: not switched off, and motion is welcome. */
export function playsReveal(): boolean {
  if (revealMuted()) return false;
  return typeof window.matchMedia === "function" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
