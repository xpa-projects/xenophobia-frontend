"use client";

import { UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { mediaUrl } from "@/utils/media";

/**
 * A face thumbnail the backend composed (spec player-identity-display 合成的臉部小圖), decorative: the
 * nickname beside it names the person. Without one, or when it fails to load, the person outline takes
 * the same place and size, so the row never moves.
 */
export function FaceThumb({
  src,
  size,
  eager = false,
  className,
}: {
  src: string | null;
  size: number;
  /** Load at once (the header) instead of when scrolled near. */
  eager?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const image = useRef<HTMLImageElement>(null);

  // An image that failed before hydration fired its error before React listened.
  useEffect(() => {
    const element = image.current;
    if (element?.complete && element.naturalWidth === 0) setFailed(true);
  }, [src]);

  return (
    <span
      aria-hidden="true"
      className={cn("relative block shrink-0 overflow-clip rounded-xs bg-surface-elevated", className)}
    >
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element -- a composed thumbnail from the backend origin
        <img
          ref={image}
          src={mediaUrl(src)}
          alt=""
          width={size}
          height={size}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          data-face-thumb
          className="size-full"
          onError={() => setFailed(true)}
        />
      ) : (
        <UserRound data-face-fallback className="absolute inset-0 m-auto size-3/4 text-ink-muted" />
      )}
    </span>
  );
}
