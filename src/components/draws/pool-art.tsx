import { SupplyCrate } from "@/components/draws/supply-crate";
import { cn } from "@/lib/utils";
import { themeOf } from "@/utils/draw-themes";
import { mediaUrl } from "@/utils/media";

/**
 * A pool's backdrop (spec avatar-draws 獎池主題): its key visual, else the theme's own pattern, with the
 * theme's container when `crate`. Decorative, and no text ever lies on it. Fills its positioned parent.
 */
export function PoolArt({
  pool,
  crate = false,
  className,
}: {
  pool: { theme: string; keyVisualUrl: string | null };
  crate?: boolean;
  className?: string;
}) {
  return (
    <span aria-hidden="true" data-pool-art={themeOf(pool.theme)} className={cn("pool-art absolute inset-0", className)}>
      {pool.keyVisualUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- uploaded media from the backend origin
        <img
          src={mediaUrl(pool.keyVisualUrl)}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        crate && <SupplyCrate theme={pool.theme} className="absolute inset-0 m-auto h-3/5" />
      )}
    </span>
  );
}
