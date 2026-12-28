import { ArrowRight, PackageOpen } from "lucide-react";
import Link from "next/link";

/** The shop's way to the draw pools (spec point-shop 商店的抽獎入口); nothing while none is open. */
export function DrawsEntry({ openPools }: { openPools: number }) {
  if (openPools === 0) return null;
  return (
    <Link
      href="/shop/draws"
      data-draws-entry
      className="link-card mt-8 flex items-center gap-4 rounded-sm border bg-surface p-5 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <PackageOpen aria-hidden="true" className="size-8 shrink-0 text-ink-secondary" />
      <span className="flex min-w-0 flex-col">
        <span className="text-lead text-ink">外觀補給</span>
        <span className="text-body text-ink-secondary">
          用點數抽頭像部件：{openPools} 個獎池開放中，機率公開，不會抽到重複的
        </span>
      </span>
      <ArrowRight aria-hidden="true" className="link-card-arrow ml-auto size-5 shrink-0" />
    </Link>
  );
}
