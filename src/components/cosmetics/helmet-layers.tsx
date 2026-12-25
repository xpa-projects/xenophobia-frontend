import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import type { HelmetLayer } from "@/utils/avatar-helmet";

/**
 * A helmet's pictures stacked over a 1024 × 1024 box (spec member-cosmetics 頭盔的顯示): masks painted
 * with their colour, RGBA pictures drawn as they are, both through custom properties
 * (`.avatar-helmet-mask`/`.avatar-helmet-image` in globals.css; without mask support nothing is
 * drawn, since a mask would be a solid square). The one renderer behind the avatar's helmet and
 * `HelmetIcon`; where the box sits is the caller's.
 */
export function HelmetLayers({
  layers,
  visor,
  className,
  style,
}: {
  layers: readonly HelmetLayer[];
  visor?: "down" | "up";
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span aria-hidden="true" data-avatar-helmet={visor} className={cn("avatar-helmet", className)} style={style}>
      {layers.map((layer) =>
        layer.color ? (
          <span
            key={layer.src}
            data-helmet-mask={layer.src}
            className="avatar-helmet-mask absolute inset-0"
            style={{ "--helmet-mask": `url("${layer.src}")`, "--helmet-mask-color": layer.color } as CSSProperties}
          />
        ) : (
          <span
            key={layer.src}
            data-helmet-image={layer.src}
            className="avatar-helmet-image absolute inset-0"
            style={{ "--helmet-image": `url("${layer.src}")` } as CSSProperties}
          />
        ),
      )}
    </span>
  );
}
