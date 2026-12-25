import { cn } from "@/lib/utils";
import type { CosmeticLook } from "@/types/cosmetic";
import { HELMET_ART, PLAIN_HELMET, helmetIconFrame, helmetLayers } from "@/utils/avatar-helmet";
import { HelmetLayers } from "./helmet-layers";

/** At this size and below an icon leaves out highlights, trim and visor shading. */
const SIMPLE_UP_TO = 32;

/**
 * A member's helmet on its own (spec member-cosmetics 頭盔的顯示): the shop's and the collection's
 * cards, Assetto Corsa driver rows. The same art as the avatar's helmet, cropped to the helmet
 * (`HELMET_ICON_CROP`) so it fills the box; decorative, never the only signal. Small icons
 * (24px rows) keep the outline, the colours and the stripe or pattern and drop the fine detail.
 * Without a look, or with a template that has no art, it is the grey helmet in the text colour.
 */
export function HelmetIcon({
  look,
  size = 24,
  className,
}: {
  look?: CosmeticLook | null;
  size?: number;
  className?: string;
}) {
  const known = look && HELMET_ART[look.template] ? look : null;
  const detail = size <= SIMPLE_UP_TO ? "simple" : "full";
  const layers = known
    ? helmetLayers({ template: known.template, params: known.params, visor: "down" }, { detail })
    : PLAIN_HELMET;
  return (
    <span
      aria-hidden="true"
      data-helmet-icon
      data-helmet={known?.template}
      data-helmet-detail={detail}
      className={cn("relative inline-block shrink-0 overflow-clip align-middle", className)}
      style={{ width: size, height: size }}
    >
      <HelmetLayers layers={layers} className="absolute" style={helmetIconFrame()} />
    </span>
  );
}
