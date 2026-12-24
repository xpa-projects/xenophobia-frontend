import { UserRound } from "lucide-react";
import type { CSSProperties } from "react";
import { mediaUrl } from "@/utils/media";
import { cn } from "@/lib/utils";
import type { AvatarView } from "@/types/avatar";
import { type HelmetArt, helmetMasks } from "@/utils/avatar-helmet";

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
 * (spec member-avatar 頭像的頭盔層): one mask per piece, painted with its colour through a custom
 * property (`.avatar-helmet-mask` in globals.css; without mask support the helmet is not drawn).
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
  const masks = avatar?.helmet ? helmetMasks(avatar.helmet, helmetArt) : [];
  return (
    <span
      aria-hidden="true"
      data-avatar={crop}
      className={cn("relative block aspect-square shrink-0 overflow-clip", className)}
    >
      {avatar && (layers.length > 0 || masks.length > 0) ? (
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
          {masks.length > 0 && (
            <span data-avatar-helmet={avatar.helmet?.visor} className="avatar-helmet absolute inset-0">
              {masks.map((mask) => (
                <span
                  key={mask.src}
                  data-helmet-mask={mask.src}
                  className="avatar-helmet-mask absolute inset-0"
                  style={{ "--helmet-mask": `url("${mask.src}")`, "--helmet-mask-color": mask.color } as CSSProperties}
                />
              ))}
            </span>
          )}
        </span>
      ) : (
        <UserRound data-avatar-fallback className="absolute inset-0 m-auto size-3/5 text-ink-muted" />
      )}
    </span>
  );
}
