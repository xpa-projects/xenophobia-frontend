import type { ReactNode } from "react";
import { TextLink } from "@/components/brand/text-link";
import { Heading } from "@/components/brand/typography";
import { DrawPartPicture } from "@/components/draws/draw-part-picture";
import type { AvatarCanvas, WaitingPart } from "@/types/avatar";
import { drawPoolHref, WAITING_PARTS_ID } from "@/utils/avatar-draws";

/** How the character can be had now, as the backend says. */
function sourceText({ way, pools }: WaitingPart["base"]["source"]): ReactNode {
  if (way === "shop") {
    return <TextLink href="/shop?category=avatar#shelf-cosmetics">到點數商店購買</TextLink>;
  }
  if (way === "draw") {
    return (
      <>
        可以抽：
        {pools.map((pool, index) => (
          <span key={pool.id}>
            {index > 0 && "、"}
            <TextLink href={drawPoolHref(pool.id)}>{pool.title}</TextLink>
          </span>
        ))}
      </>
    );
  }
  return way === "reward" ? "從活動獎勵取得" : "這個角色目前無法取得";
}

/**
 * Parts the member owns whose character they cannot use yet (spec member-avatar 等待角色的部件);
 * nothing while there are none.
 */
export function WaitingParts({ parts, canvas }: { parts: WaitingPart[]; canvas: AvatarCanvas }) {
  if (parts.length === 0) return null;
  return (
    <section id={WAITING_PARTS_ID} aria-labelledby="waiting-parts-title" className="flex scroll-mt-28 flex-col gap-4">
      <Heading level={3} id="waiting-parts-title">
        等待角色
      </Heading>
      <p className="text-body text-ink-secondary">這些部件已經是你的，取得需要的角色後就能換上。</p>
      <ul aria-labelledby="waiting-parts-title" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {parts.map((part) => (
          <li
            key={part.id}
            data-waiting-part={part.id}
            className="flex items-center gap-4 rounded-sm border border-line bg-surface p-3"
          >
            <DrawPartPicture
              part={{ ...part, backdrop: part.base.imageUrl }}
              canvas={canvas}
              className="size-20 bg-surface-elevated"
            />
            <div className="flex min-w-0 flex-col gap-1">
              <p className="text-body text-ink [overflow-wrap:anywhere]">{part.name}</p>
              <p className="text-caption text-ink-secondary">
                {part.slotLabel}・需要角色：{part.base.name}
              </p>
              <p className="text-caption text-ink-secondary">{sourceText(part.base.source)}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
