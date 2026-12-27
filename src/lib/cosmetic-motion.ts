import { cookies } from "next/headers";

/**
 * The viewer's choice to pause cosmetic animations (spec visual-design-system 觀看者暫停外觀動畫): a plain
 * cookie read while rendering, so the root layout sets `<html data-cosmetic-motion="paused">` before any
 * JavaScript. It changes nothing anyone has equipped and is never switched on for the viewer.
 */
export const COSMETIC_MOTION_COOKIE = "xpa_cosmetic_motion";
export const COSMETIC_MOTION_PAUSED = "paused";
/** One year. */
export const COSMETIC_MOTION_MAX_AGE = 60 * 60 * 24 * 365;

export async function cosmeticMotionPaused(): Promise<boolean> {
  return (await cookies()).get(COSMETIC_MOTION_COOKIE)?.value === COSMETIC_MOTION_PAUSED;
}
