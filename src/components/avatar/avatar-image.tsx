import { UserRound } from "lucide-react";
import type { CSSProperties } from "react";
import { mediaUrl } from "@/utils/media";
import { cn } from "@/lib/utils";
import type { AvatarView } from "@/types/avatar";
import { HelmetLayers } from "@/components/cosmetics/helmet-layers";
import { type HelmetArt, helmetLayers } from "@/utils/avatar-helmet";

/**
 * Where the layers sit inside the box: the whole canvas, or the face square blown up to fill it
 * (spec member-avatar 頭像的顯示). Numbers only, from the backend's canvas.
 */
const percent = (value: number) => `${Number((value * 100).toFixed(4))}%`;

export function layerFrameStyle(avatar: AvatarView, crop: "full" | "face"): CSSProperties {
  if (crop === "full") return { inset: 0 };
  const { size, face } = avatar.canvas;
  const scale = size / face.size;
  return {
    width: percent(scale),
    height: percent(scale),
    left: percent(-face.x / face.size),
    top: percent(-face.y / face.size),
  };
}

/**
 * A member's avatar drawn as stacked layers, decorative (the page names the member), then the helmet
 * (spec member-avatar 頭像的頭盔層) through the shared `HelmetLayers`, over the whole canvas: never
 * cropped, centred or scaled on its own, so it sits where the art puts it on the head.
 * Without any layer or helmet it is a plain person outline, so the avatar's place never moves.
 */
export function AvatarImage({
  avatar,
  crop = "full",
  eager = false,
  className,
  helmetArt,
}: {
  avatar?: AvatarView | null;
  crop?: "full" | "face";
  /** Load at once (the header) instead of when scrolled near. */
  eager?: boolean;
  className?: string;
  /** Tests only: another art table. */
  helmetArt?: HelmetArt;
}) {
  const layers = avatar?.layers ?? [];
  const helmet = avatar?.helmet ? helmetLayers(avatar.helmet, { art: helmetArt }) : [];
  return (
    <span
      aria-hidden="true"
      data-avatar={crop}
      className={cn("relative block aspect-square shrink-0 overflow-clip", className)}
    >
      {avatar && (layers.length > 0 || helmet.length > 0) ? (
        <span data-avatar-layers className="absolute block" style={layerFrameStyle(avatar, crop)}>
          {layers.map((layer) => (
            // eslint-disable-next-line @next/next/no-img-element -- uploaded media from the backend origin
            <img
              key={layer.slot}
              src={mediaUrl(layer.imageUrl)}
              alt=""
              data-avatar-layer={layer.slot}
              loading={eager ? "eager" : "lazy"}
              decoding="async"
              className="absolute inset-0 size-full"
            />
          ))}
          {helmet.length > 0 && (
            <HelmetLayers layers={helmet} visor={avatar.helmet?.visor} className="absolute inset-0" />
          )}
        </span>
      ) : (
        <UserRound data-avatar-fallback className="absolute inset-0 m-auto size-3/5 text-ink-muted" />
      )}
    </span>
  );
}
