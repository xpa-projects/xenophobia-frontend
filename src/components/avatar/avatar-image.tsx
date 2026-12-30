import { UserRound } from "lucide-react";
import type { CSSProperties } from "react";
import { mediaUrl } from "@/utils/media";
import { cn } from "@/lib/utils";
import type { AvatarLayer, AvatarView } from "@/types/avatar";
import { HAIR_SHADOW_LAYER } from "@/utils/avatar-layers";

/** The frontmost slot: a helmet is drawn just before it. */
const FOREGROUND_SLOT = "foreground";
import { HelmetLayers } from "@/components/cosmetics/helmet-layers";
import {
  DEFAULT_HELMET_FIT,
  HAIR_CLIP_SRC,
  type HelmetArt,
  heldHelmetStyle,
  helmetLayers,
  movedHairClip,
  wornHelmetStyle,
} from "@/utils/avatar-helmet";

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
 * cropped or centred on its own; worn on the head, it and the hair clip follow the base's helmet position
 * (`helmetFit`, spec member-avatar 頭盔位置依基本角色調整).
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
  const allLayers = avatar?.layers ?? [];
  const helmet = avatar?.helmet ? helmetLayers(avatar.helmet, { art: helmetArt }) : [];
  const held = avatar?.helmet?.placement === "chest";
  // A helmet worn on the head keeps the front and back hair inside it (the mask is the helmet's outline
  // and below), and the hair casts no shadow on the face.
  const clipHair = helmet.length > 0 && !held;
  const layers = clipHair ? allLayers.filter((layer) => layer.layer !== HAIR_SHADOW_LAYER) : allLayers;
  const fit = avatar?.helmetFit ?? DEFAULT_HELMET_FIT;
  const moved = clipHair ? movedHairClip(fit) : undefined;
  const clipStyle = {
    "--hair-clip": moved?.image ?? `url("${HAIR_CLIP_SRC}")`,
    ...(moved ? { "--hair-clip-size": moved.size, "--hair-clip-position": moved.position } : {}),
  } as CSSProperties;
  const image = (layer: AvatarLayer) => {
    const clipped = clipHair && layer.slot === "hair";
    return (
      // eslint-disable-next-line @next/next/no-img-element -- uploaded media from the backend origin
      <img
        key={layer.layer ?? layer.slot}
        src={mediaUrl(layer.imageUrl)}
        alt=""
        data-avatar-layer={layer.layer ?? layer.slot}
        data-hair-clip={clipped ? "" : undefined}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        className={cn("absolute inset-0 size-full", clipped && "avatar-hair-clip")}
        style={clipped ? clipStyle : undefined}
      />
    );
  };
  return (
    <span
      aria-hidden="true"
      data-avatar={crop}
      className={cn("relative block aspect-square shrink-0 overflow-clip", className)}
    >
      {avatar && (layers.length > 0 || helmet.length > 0) ? (
        <span
          data-avatar-layers
          className="absolute block"
          style={{ ...layerFrameStyle(avatar, crop), ...(moved ? { containerType: "inline-size" } : {}) }}
        >
          {/* The helmet goes just before the foreground (spec member-avatar 頭像的部位與畫布). */}
          {layers.filter((layer) => layer.slot !== FOREGROUND_SLOT).map(image)}
          {helmet.length > 0 && (
            <HelmetLayers
              layers={helmet}
              visor={avatar.helmet?.visor}
              className="absolute inset-0"
              style={held ? heldHelmetStyle() : wornHelmetStyle(fit)}
            />
          )}
          {layers.filter((layer) => layer.slot === FOREGROUND_SLOT).map(image)}
        </span>
      ) : (
        <UserRound data-avatar-fallback className="absolute inset-0 m-auto size-3/5 text-ink-muted" />
      )}
    </span>
  );
}
