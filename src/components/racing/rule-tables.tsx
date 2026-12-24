import { CarThumb } from "@/components/racing/car-thumb";
import { cn } from "@/lib/utils";
import type { RaceRules, RuleCar } from "@/types/race-event";
import { bopCells, ruleGroups, type RulesSourceRow } from "@/utils/race-event";

/**
 * An event's rules (or a profile's preview, which has the same shape): the four groups as description lists and
 * the cars with their BOP as a table (spec race-events「成績頁」「開設賽事頁的設定檔預覽」). Wording only.
 */
export function RuleGroupList({
  rules,
  profileName,
  headingLevel,
  idPrefix,
  className,
}: {
  rules: RaceRules;
  /** The profile's name, or the event's source row (「範本」, 「（本場已調整）」). */
  profileName: string | RulesSourceRow;
  headingLevel: "h3" | "h4";
  /** Keeps the group headings' ids unique on the page. */
  idPrefix: string;
  /** The grid's columns, e.g. four side by side on the event page. */
  className?: string;
}) {
  const Group = headingLevel;
  return (
    <div className={cn("grid gap-x-8 gap-y-6 border-t border-line-subtle pt-4", className)}>
      {ruleGroups(rules, profileName).map((group) => (
        <section key={group.title} aria-labelledby={`${idPrefix}-${group.title}`} data-rule-group={group.title}>
          <Group id={`${idPrefix}-${group.title}`} className="font-mono text-meta text-ink-muted">
            {group.title}
          </Group>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-body">
            {group.rows.map((row) => (
              <div key={row.label} className="contents">
                <dt className="text-ink-muted">{row.label}</dt>
                <dd className="text-ink">{row.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}

/**
 * Each car with its picture, limit, BOP and skins (a restricted car's skins as small pictures with names, else
 * 不限); scrolls sideways in its own region when narrow (spec race-events「賽事頁顯示車漆」).
 */
export function RuleCarsTable({ cars, label = "車種表" }: { cars: RuleCar[]; label?: string }) {
  return (
    <div className="relative overflow-x-auto" role="region" aria-label={label} tabIndex={0}>
      <table className="w-full min-w-[40rem] border-collapse text-left text-body">
        <caption className="mb-2 text-left text-lead">車種</caption>
        <thead>
          <tr className="border-b border-line text-caption text-ink-muted">
            <th scope="col" className="py-2 pr-4 font-normal">
              車種
            </th>
            <th scope="col" className="py-2 pr-4 font-normal">
              台數上限
            </th>
            <th scope="col" className="py-2 pr-4 font-normal">
              加重
            </th>
            <th scope="col" className="py-2 pr-4 font-normal">
              進氣限制
            </th>
            <th scope="col" className="py-2 font-normal">
              車漆
            </th>
          </tr>
        </thead>
        <tbody>
          {cars.map((car) => {
            const bop = bopCells(car.bop);
            return (
              <tr key={car.carId} className="border-b border-line-subtle">
                <th scope="row" className="py-2 pr-4 font-normal">
                  <span className="flex items-center gap-3">
                    <CarThumb url={car.pictureUrl} alt={car.name} size="md" />
                    {car.name}
                  </span>
                </th>
                <td className="py-2 pr-4 font-mono">{car.maxCount ?? "不限"}</td>
                <td className="py-2 pr-4 font-mono">{bop.ballast}</td>
                <td className="py-2 pr-4 font-mono">{bop.restrictor}</td>
                <td className="py-2">
                  <RuleSkins car={car} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** A restricted car's allowed skins, each a small picture (when it has one) beside its name; otherwise 不限. */
function RuleSkins({ car }: { car: RuleCar }) {
  if (!car.skinsRestricted || car.skins.length === 0) return <>不限</>;
  return (
    <ul className="flex flex-col gap-1.5">
      {car.skins.map((skin) => (
        <li key={skin.folder} className="flex items-center gap-2">
          {skin.imageUrl && <CarThumb url={skin.imageUrl} alt={`${car.name}・${skin.name}`} size="sm" />}
          {skin.name}
        </li>
      ))}
    </ul>
  );
}
