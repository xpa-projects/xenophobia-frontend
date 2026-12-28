import { MetaLabel } from "@/components/brand/meta-label";
import { TextLink } from "@/components/brand/text-link";
import { Heading } from "@/components/brand/typography";
import { RarityBadge } from "@/components/draws/rarity-badge";
import type { DrawHistory as History } from "@/types/avatar-draw";
import { DRAW_HISTORY_ID, DRAW_METHOD_LABELS, drawHistoryHref } from "@/utils/avatar-draws";
import { formatTaipeiDateTime } from "@/utils/datetime";

/** The member's own draws, newest first (spec avatar-draws 抽獎紀錄); pages are links. */
export function DrawHistory({ history }: { history: History }) {
  const pages = Math.max(1, Math.ceil(history.total / history.pageSize));
  const { page } = history;
  return (
    <section id={DRAW_HISTORY_ID} aria-labelledby="draw-history-title" className="scroll-mt-28">
      <Heading level={2} id="draw-history-title">
        我的抽獎紀錄
      </Heading>
      {history.items.length === 0 ? (
        <p className="mt-6 text-body text-ink-secondary">還沒有抽獎紀錄。</p>
      ) : (
        <ul
          aria-labelledby="draw-history-title"
          className="mt-6 divide-y divide-line-subtle border-y border-line-subtle"
        >
          {history.items.map((draw) => (
            <li key={draw.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 text-body">
              <RarityBadge rarity={draw.rarity} />
              <span className="min-w-0 text-ink [overflow-wrap:anywhere]">{draw.partName}</span>
              <span className="text-caption text-ink-secondary">
                {draw.poolTitle}・第 {draw.number} 抽・{DRAW_METHOD_LABELS[draw.method] ?? draw.method}・{draw.price} 點
              </span>
              <MetaLabel className="ml-auto">{formatTaipeiDateTime(draw.createdAt)}</MetaLabel>
            </li>
          ))}
        </ul>
      )}
      {pages > 1 && (
        <nav aria-label="抽獎紀錄分頁" className="mt-6 flex items-center justify-between gap-4 text-body">
          {page > 1 ? <TextLink href={drawHistoryHref(page - 1)}>較新的紀錄</TextLink> : <span />}
          <MetaLabel>
            {page} / {pages}
          </MetaLabel>
          {page < pages ? <TextLink href={drawHistoryHref(page + 1)}>較早的紀錄</TextLink> : <span />}
        </nav>
      )}
    </section>
  );
}
