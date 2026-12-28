import { Heading } from "@/components/brand/typography";
import { DrawPartPicture } from "@/components/draws/draw-part-picture";
import { RarityBadge } from "@/components/draws/rarity-badge";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { DrawPool } from "@/types/avatar-draw";
import { formatChance, rarityOf } from "@/utils/avatar-draws";
import { formatTaipeiMonthDayTime } from "@/utils/datetime";

/** Each rarity's chance in the viewer's next draw (spec avatar-draws 公開機率), as the backend computed it. */
export function DrawOdds({ pool }: { pool: DrawPool }) {
  const { member } = pool;
  if (member?.complete || pool.tiers.length === 0) return null;
  // A rarity the viewer cannot draw now (all owned, or not the small pity's) has no line.
  const tiers = pool.tiers.filter((tier) => tier.chance !== 0);
  let note = "依獎池現有的部件計算；抽到某一級後，同級的部件機率相同，主打除外。";
  if (member) note = "依你還沒有的部件計算：已抽齊的一級，機率依比例分給其他級。";
  if (member?.method === "small") note = "下一抽是小保底，只會抽到最稀有的一級。";
  return (
    <section aria-labelledby="draw-odds" className="flex flex-col gap-4">
      <Heading level={2} id="draw-odds" className="text-h3">
        {member ? "下一抽的機率" : "機率"}
      </Heading>
      {member?.method === "big" ? (
        <p className="text-body text-ink-secondary">下一抽是大保底，由你任選，不看機率。</p>
      ) : (
        <>
          <table className="w-full text-body">
            <thead className="sr-only">
              <tr>
                <th scope="col">稀有度</th>
                <th scope="col">部件數</th>
                <th scope="col">機率</th>
              </tr>
            </thead>
            <tbody>
              {tiers.map((tier) => (
                <tr key={tier.rarity} className="border-b border-line-subtle">
                  <th scope="row" className="py-2 text-left font-normal">
                    <RarityBadge rarity={tier.rarity} />
                  </th>
                  <td className="py-2 text-right text-ink-secondary">{tier.partCount} 件</td>
                  <td className="py-2 text-right font-mono text-ink tabular-nums">{formatChance(tier.chance ?? 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-caption text-ink-muted">{note}</p>
        </>
      )}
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

/** Everything in the pool, rarest first, each with its own chance or 已擁有. */
export function DrawPartList({ pool }: { pool: DrawPool }) {
  return (
    <section aria-labelledby="draw-parts" className="flex flex-col gap-6">
      <Heading level={2} id="draw-parts">
        獎池內容
      </Heading>
      <ul
        aria-labelledby="draw-parts"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 md:gap-4 lg:grid-cols-6"
      >
        {pool.parts.map((part) => (
          <li
            key={part.id}
            data-draw-part={part.id}
            className="relative flex min-w-0 flex-col items-center gap-2 rounded-sm border border-line bg-surface p-3 text-center"
          >
            {part.featured && <Badge className="absolute top-2 left-2">主打</Badge>}
            <DrawPartPicture part={part} canvas={pool.canvas} className={cn("size-24", part.owned && "opacity-50")} />
            <p className="text-body text-ink [overflow-wrap:anywhere]">{part.name}</p>
            <RarityBadge rarity={part.rarity} />
            <p className="text-caption text-ink-muted">
              {part.slotLabel}
              {part.baseName && `・${part.baseName}`}
            </p>
            <p className="mt-auto text-caption text-ink-secondary">
              {part.owned ? "已擁有" : part.chance === null ? "可任選" : `機率 ${formatChance(part.chance)}`}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
