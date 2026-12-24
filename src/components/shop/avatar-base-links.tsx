import Link from "next/link";
import { AvatarImage } from "@/components/avatar/avatar-image";
import { cn } from "@/lib/utils";
import type { AvatarCanvas } from "@/types/avatar";
import { AVATAR_KIND, shopCosmeticsHref } from "@/utils/shop-cosmetics";

/**
 * The 頭像 tab's 適用角色 links (spec point-shop 頭像分頁依適用角色篩選): 全部, then each base the
 * backend listed with its face. Links rendered on the server, so they work without JavaScript; the
 * chosen one carries aria-current and a rule, and every link keeps 隱藏已擁有.
 */
export function AvatarBaseLinks({
  bases,
  canvas,
  current,
  hideOwned,
}: {
  bases: ReadonlyArray<{ id: string; name: string; imageUrl: string }>;
  canvas: AvatarCanvas;
  current: string | null;
  hideOwned: boolean;
}) {
  const links = [{ id: null, name: "全部", imageUrl: null }, ...bases];
  return (
    <nav aria-label="適用角色" className="mt-6">
      <p className="text-caption text-ink-secondary">衣服與髮型依適用角色篩選</p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {links.map((base) => {
          const active = base.id === current;
          return (
            <li key={base.id ?? "all"}>
              <Link
                href={shopCosmeticsHref(AVATAR_KIND, hideOwned, base.id)}
                scroll={false}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "inline-flex min-h-11 items-center gap-2 rounded-sm border px-3 py-1 text-body",
                  "focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                  active
                    ? "border-signal font-medium text-ink"
                    : "border-line text-ink-secondary hover:border-line-strong hover:text-ink",
                )}
              >
                {base.imageUrl && (
                  <AvatarImage
                    avatar={{ canvas, layers: [{ slot: "base", imageUrl: base.imageUrl }] }}
                    crop="face"
                    className="size-8 rounded-sm bg-surface-elevated"
                  />
                )}
                {base.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
