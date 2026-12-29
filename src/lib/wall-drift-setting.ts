const KEY = "xpa-wall-drift";
const CHANGED = "xpa-wall-drift-changed";

/** This page session's choice when storage refuses it (private mode, full). */
let unsaved: boolean | null = null;

/** Whether this browser asked the wall's bubbles to hold still (spec member-wall-bubbles 「泡泡的漂浮」). */
export function driftPaused(): boolean {
  if (unsaved !== null) return unsaved;
  try {
    return window.localStorage.getItem(KEY) === "paused";
  } catch {
    return false;
  }
}

export function setDriftPaused(paused: boolean): void {
  try {
    if (paused) window.localStorage.setItem(KEY, "paused");
    else window.localStorage.removeItem(KEY);
    unsaved = null;
  } catch {
    unsaved = paused;
  }
  window.dispatchEvent(new Event(CHANGED));
}

/** For useSyncExternalStore: this tab's changes and other tabs'. */
export function onDriftSetting(listener: () => void): () => void {
  window.addEventListener(CHANGED, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(CHANGED, listener);
    window.removeEventListener("storage", listener);
  };
}
