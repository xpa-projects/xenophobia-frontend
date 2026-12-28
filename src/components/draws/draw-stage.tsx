import Link from "next/link";
import type { ReactNode } from "react";
import { AvatarImage } from "@/components/avatar/avatar-image";
import { TextLink } from "@/components/brand/text-link";
import { PoolArt } from "@/components/draws/pool-art";
import { cn } from "@/lib/utils";
import type { DrawPool, DrawPreview } from "@/types/avatar-draw";
import { DRAW_STAGE_ID, type DrawPageQuery, drawPageHref, rarityOf } from "@/utils/avatar-draws";

/** A choice among links; the chosen one carries aria-current and a red border. */
export function ChoiceLink({ href, active, children }: { href: string; active: boolean; children: ReactNode }) {
  return (
    <Link
      href={href}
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
      {children}
    </Link>
  );
}

/** What is on the stage, in words: whose outfit, what is tried on, and what cannot be drawn here. */
function StageCaption({ pool, preview, query }: { pool: DrawPool; preview: DrawPreview; query: DrawPageQuery }) {
  const { tried, outside, baseName } = preview;
  return (
    <div className="flex flex-col gap-1 text-body text-ink-secondary">
      <p role="status">
        <span className="text-ink">{preview.wearer === "me" ? "我的角色" : preview.name}</span>
        {baseName && baseName !== preview.name && `・${baseName}`}
        {tried && `・試穿「${tried.name}」（${rarityOf(tried.rarity).label}，${tried.slotLabel}）`}
      </p>
      {tried && (
        <p>
          {!tried.owned && "只是預覽，抽到後才能換上。"}
          <TextLink href={drawPageHref(pool.id, query, { tryId: null })}>脫下</TextLink>
        </p>
      )}
      {outside.length > 0 && (
        <p className="text-caption text-ink-muted" data-stage-outside>
          {outside.map((part) => `${part.slotLabel}「${part.name}」`).join("、")}不在這個獎池
        </p>
      )}
      {preview.wearer === "me" && (
        <p className="text-caption text-ink-muted">{tried ? "其他部件是你目前的頭像。" : "這是你目前的頭像。"}</p>
      )}
    </div>
  );
}

/**
 * The whole character (spec avatar-draws 完整角色展示, 試穿), drawn by the same layers as every avatar over
 * the pool's art, with links to switch outfits or to the member's own avatar. All of it is in the
 * address, so it works without JavaScript.
 */
export function DrawStage({
  pool,
  preview,
  query,
}: {
  pool: DrawPool;
  preview: DrawPreview | null;
  query: DrawPageQuery;
}) {
  return (
    <section id={DRAW_STAGE_ID} aria-label="角色展示" className="flex scroll-mt-28 flex-col gap-4">
      <div className="relative aspect-square overflow-clip rounded-sm border border-line bg-surface-elevated">
        <PoolArt pool={pool} crate={!preview} />
        {preview && <AvatarImage avatar={preview.avatar} eager className="absolute inset-0 size-full" />}
      </div>
      {preview && <StageCaption pool={pool} preview={preview} query={query} />}
      {(pool.looks.length > 1 || pool.member) && (
        <nav aria-label="切換搭配">
          <ul className="flex flex-wrap gap-2">
            {pool.looks.map((look, index) => (
              <li key={`${index}-${look.name}`}>
                <ChoiceLink
                  href={drawPageHref(pool.id, query, { look: index, own: false })}
                  active={preview?.wearer === "look" && preview.look === index}
                >
                  {look.name}
                </ChoiceLink>
              </li>
            ))}
            {pool.member && (
              <li>
                <ChoiceLink href={drawPageHref(pool.id, query, { own: true })} active={preview?.wearer === "me"}>
                  我的角色
                </ChoiceLink>
              </li>
            )}
          </ul>
        </nav>
      )}
    </section>
  );
}
