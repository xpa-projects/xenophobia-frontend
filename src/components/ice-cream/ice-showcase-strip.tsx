import { IceCreamIcon } from "@/components/brand/ice-cream-icon";
import { PreviewCard } from "@/components/brand/preview-card";
import type { IceShowcaseItem } from "@/types/ice-cream";
import { iceCreamName } from "@/utils/ice-cream-events";

/**
 * The ice creams a member shows beside their name in the scrim room (spec ice-creams 比賽室的冰炫風
 * 展示): small cups, each a PreviewCard with the cup drawn large, its number, the cup's name and who
 * issued it. Decoration only: the names and the roster around it never change.
 */
export function IceShowcaseStrip({ items }: { items?: IceShowcaseItem[] }) {
  if (!items || items.length === 0) return null;
  return (
    <span className="relative z-10 inline-flex items-center gap-1" data-ice-showcase>
      {items.map((ice) => {
        const name = iceCreamName(ice.serial);
        return (
          <span key={ice.id} className="inline-flex">
            <PreviewCard
              label={name}
              trigger={<IceCreamIcon className="size-5" look={ice.cup} />}
              className="size-7 text-ink-secondary hover:text-ink"
            >
              <IceCreamIcon className="size-24 text-ink-secondary" look={ice.cup} />
              <span className="font-mono text-lead text-ink tabular-nums">{name}</span>
              <span className="text-caption text-ink-secondary">杯子：{ice.cup?.name ?? "預設杯"}</span>
              <span className="text-caption text-ink-secondary">{ice.issuerName} 發行</span>
            </PreviewCard>
          </span>
        );
      })}
    </span>
  );
}
