import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { TextLink } from "@/components/brand/text-link";
import { Heading } from "@/components/brand/typography";
import { DrawPartPicture } from "@/components/draws/draw-part-picture";
import { ChoiceLink } from "@/components/draws/draw-stage";
import { RarityBadge } from "@/components/draws/rarity-badge";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { DrawPool } from "@/types/avatar-draw";
import {
  DRAW_ODDS_ID,
  DRAW_PARTS_ID,
  type DrawPageQuery,
  drawPageHref,
  filterDrawParts,
  formatChance,
  rarityOf,
} from "@/utils/avatar-draws";
import { formatTaipeiMonthDayTime } from "@/utils/datetime";

/** What the table does not say about the member's own next draw; null when it does. */
function oddsNote(pool: DrawPool): string | null {
  const { member } = pool;
  if (pool.status !== "open" || !member) return null;
  if (member.complete) return "這個獎池你都抽齊了，沒有下一抽。";
  if (member.method === "big") return "你的下一抽是大保底，由你任選，不看機率。";
  if (member.method === "small") return "你的下一抽是小保底，只會抽到最稀有的一級。";
  return "「你的下一抽」依你還沒有的部件計算：已抽齊的一級，機率依比例分給其他級。";
}

/**
 * The pool's table of chances (spec avatar-draws 公開機率), there whatever its state: per rarity for
 * someone who owns none of it, and beside it the member's own next draw while that goes by chance. All
 * of it is computed by the backend.
 */
export function DrawOdds({ pool }: { pool: DrawPool }) {
  const { member, status, tiers } = pool;
  const own = status === "open" && member !== null && !member.complete && member.method !== "big";
  const note = oddsNote(pool);
  return (
    <section id={DRAW_ODDS_ID} aria-labelledby="draw-odds" className="flex scroll-mt-28 flex-col gap-4">
      <Heading level={2} id="draw-odds" className="text-h3">
        機率表
      </Heading>
      <table className="w-full text-body">
        <thead>
          <tr className="border-b border-line text-caption text-ink-secondary">
            <th scope="col" className="py-2 text-left font-normal">
              稀有度
            </th>
            <th scope="col" className="py-2 text-right font-normal">
              部件數
            </th>
            <th scope="col" className="py-2 text-right font-normal">
              獎池機率
            </th>
            {own && (
              <th scope="col" className="py-2 text-right font-normal">
                你的下一抽
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {tiers.map((tier) => (
            <tr key={tier.rarity} className="border-b border-line-subtle">
              <th scope="row" className="py-2 text-left font-normal">
                <RarityBadge rarity={tier.rarity} />
              </th>
              <td className="py-2 text-right text-ink-secondary">{tier.partCount} 件</td>
              <td className="py-2 text-right font-mono text-ink tabular-nums">{formatChance(tier.baseChance)}</td>
              {own && (
                <td className="py-2 text-right font-mono text-ink tabular-nums">{formatChance(tier.chance ?? 0)}</td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {note && <p className="text-body text-ink-secondary">{note}</p>}
      <p className="text-caption text-ink-muted">
        獎池機率是一個部件都還沒有的人抽一次的機率，依獎池現在的部件計算；同一級的部件機率相同，主打除外。每個部件的機率列在「獎池內容」。
      </p>
    </section>
  );
}

/** The pool's rules in words (spec avatar-draws 小保底, 大保底, 保底累計的範圍). */
export function DrawRules({ pool }: { pool: DrawPool }) {
  const top = pool.topRarity ? rarityOf(pool.topRarity).label : null;
  const hasPity = pool.smallPity !== null || pool.bigPity !== null;
  const hasFeatured = pool.parts.some((part) => part.featured);
  return (
    <section aria-labelledby="draw-rules" className="flex flex-col gap-4">
      <Heading level={2} id="draw-rules" className="text-h3">
        規則
      </Heading>
      <ul className="flex list-disc flex-col gap-2 pl-5 text-body text-ink-secondary">
        <li>每抽 {pool.price} 點，保底那一抽也一樣；點數不退。</li>
        <li>只會抽到你還沒有的部件，可能抽到你還沒有的角色的部件。</li>
        {hasFeatured && <li>抽中有主打的那一級時，一半的機率是主打的部件。</li>}
        {pool.smallPity !== null && (
          <li>
            小保底：連續 {pool.smallPity} 抽之內一定得到一個最稀有的部件{top && `（這個獎池是${top}）`}
            ；抽到就重新累計。最稀有的都擁有後，小保底停用。
          </li>
        )}
        {pool.bigPity !== null && (
          <li>
            大保底：累計到第 {pool.bigPity} 抽時可以任選一個部件；中途抽到最稀有的仍繼續累計。
            {pool.smallPity !== null && "和小保底同時到時先用大保底。"}
          </li>
        )}
        {hasPity && <li>每個獎池各自累計。</li>}
        {hasPity && pool.endsAt && (
          <li>{formatTaipeiMonthDayTime(pool.endsAt)} 獎池結束後，累計作廢，不會轉到其他獎池，也不退點。</li>
        )}
      </ul>
    </section>
  );
}

/** A row of filter links; the first one takes the filter off. */
function FilterRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <nav aria-label={label} className="flex flex-wrap items-center gap-2">
      <span aria-hidden="true" className="w-16 shrink-0 text-caption text-ink-muted">
        {label}
      </span>
      {children}
    </nav>
  );
}

/** Slot, rarity and owned as links (spec avatar-draws 篩選獎池內容), only with what the pool has. */
function DrawFilters({ pool, query }: { pool: DrawPool; query: DrawPageQuery }) {
  const slots = [...new Map(pool.parts.map((part) => [part.slot, part.slotLabel]))];
  const href = (change: Partial<DrawPageQuery>) => drawPageHref(pool.id, query, change, DRAW_PARTS_ID);
  const owned = [
    { value: null, label: "全部" },
    { value: "yes", label: "已擁有" },
    { value: "no", label: "未取得" },
  ] as const;
  return (
    <div className="flex flex-col gap-3">
      {slots.length > 1 && (
        <FilterRow label="部位">
          <ChoiceLink href={href({ slot: null })} active={query.slot === null}>
            全部
          </ChoiceLink>
          {slots.map(([slot, label]) => (
            <ChoiceLink key={slot} href={href({ slot })} active={query.slot === slot}>
              {label}
            </ChoiceLink>
          ))}
        </FilterRow>
      )}
      {pool.tiers.length > 1 && (
        <FilterRow label="稀有度">
          <ChoiceLink href={href({ rarity: null })} active={query.rarity === null}>
            全部
          </ChoiceLink>
          {pool.tiers.map(({ rarity }) => (
            <ChoiceLink key={rarity} href={href({ rarity })} active={query.rarity === rarity}>
              {rarityOf(rarity).label}
            </ChoiceLink>
          ))}
        </FilterRow>
      )}
      {pool.member && (
        <FilterRow label="收藏">
          {owned.map(({ value, label }) => (
            <ChoiceLink key={label} href={href({ owned: value })} active={query.owned === value}>
              {label}
            </ChoiceLink>
          ))}
        </FilterRow>
      )}
    </div>
  );
}

/**
 * 「已擁有」, 「未取得・機率 2%」, 「未取得・可任選」; visitors only read the chance. The member's own chance
 * while the pool is open, else the pool's.
 */
function partState(pool: DrawPool, part: DrawPool["parts"][number]): string {
  if (part.owned) return "已擁有";
  const facts = pool.member ? ["未取得"] : [];
  if (pool.status !== "open") facts.push(`機率 ${formatChance(part.baseChance)}`);
  else facts.push(part.chance === null ? "可任選" : `機率 ${formatChance(part.chance)}`);
  return facts.join("・");
}

/**
 * Everything in the pool, rarest first (spec avatar-draws 篩選獎池內容): each part with its state, its own
 * chance, and a link that puts it on the character above.
 */
export function DrawPartList({ pool, query }: { pool: DrawPool; query: DrawPageQuery }) {
  const parts = filterDrawParts(pool.parts, query);
  return (
    <section id={DRAW_PARTS_ID} aria-labelledby="draw-parts" className="flex scroll-mt-28 flex-col gap-6">
      <Heading level={2} id="draw-parts">
        獎池內容
      </Heading>
      <DrawFilters pool={pool} query={query} />
      {parts.length === 0 ? (
        <p className="text-body text-ink-secondary">
          沒有符合的部件。
          <TextLink href={drawPageHref(pool.id, query, { slot: null, rarity: null, owned: null }, DRAW_PARTS_ID)}>
            清除篩選
          </TextLink>
        </p>
      ) : (
        <ul
          aria-labelledby="draw-parts"
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 md:gap-4 lg:grid-cols-5"
        >
          {parts.map((part) => (
            <li
              key={part.id}
              data-draw-part={part.id}
              className={cn(
                "relative flex min-w-0 flex-col gap-2 rounded-sm border border-b-2 border-line bg-surface p-3",
                rarityOf(part.rarity).bottom,
              )}
            >
              {part.featured && <Badge className="absolute top-2 left-2 z-10">主打</Badge>}
              <DrawPartPicture part={part} canvas={pool.canvas} className="w-full bg-surface-elevated" />
              <p className="text-body text-ink [overflow-wrap:anywhere]">{part.name}</p>
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-caption text-ink-secondary">
                <RarityBadge rarity={part.rarity} />
                {part.slotLabel}
                {part.baseName && `・${part.baseName}`}
              </p>
              <p className="inline-flex items-center gap-1 text-caption text-ink-secondary">
                {part.owned && <Check aria-hidden="true" className="size-3.5 text-signal" />}
                {partState(pool, part)}
              </p>
              <TextLink
                href={drawPageHref(pool.id, query, { tryId: part.id })}
                className="mt-auto inline-flex min-h-11 items-center self-start text-body text-ink"
              >
                試穿<span className="sr-only">「{part.name}」</span>
              </TextLink>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
