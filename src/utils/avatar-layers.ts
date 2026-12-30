import type { AvatarLayer } from "@/types/avatar";

/** The hair's shadow on the face: not drawn under a helmet worn on the head. */
export const HAIR_SHADOW_LAYER = "hair-shadow";

/** A part's own pictures; an older backend sends only the one `imageUrl`. */
export function partLayers(slot: string, part: { imageUrl: string; layers?: AvatarLayer[] }): AvatarLayer[] {
  return part.layers ?? [{ slot, imageUrl: part.imageUrl }];
}

/**
 * Several parts' pictures as one stack, back to front. The backend gives every picture its place, so
 * the drawing order is never decided here; pictures without one keep the order they are given in.
 */
export function composeLayers(...parts: AvatarLayer[][]): AvatarLayer[] {
  return parts.flat().sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}
