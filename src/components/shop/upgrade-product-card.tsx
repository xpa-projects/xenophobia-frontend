import { cn } from "@/lib/utils";
import { UPGRADE_LEVEL_LABELS } from "@/utils/shop-cosmetics";
import { PRODUCT_CARD_CLASSES, ProductCardBody, type ProductCardProps } from "./product-card";

/** The level tabs on phones, where the English names do not fit. */
const LEVEL_NUMERALS = ["I", "II", "III"] as const;

/**
 * An upgrade chain's one card on the shelf (spec point-shop 外觀升級款的卡片): level tabs named
 * RESTRICTED, CLASSIFIED, COVERT on top, then one panel per level with its own picture, price,
 * terms and action. The tabs are sr-only radios in a fieldset, and `.upgrade-card` in globals.css
 * shows only the checked level's panel, so switching needs no JavaScript and the server already
 * renders the default level. On phones, two cards a row, the tabs show I, II, III (the English name stays
 * as the radio's name) and the panel writes the level's name out. The checked tab is underlined and bold, never told by colour alone.
 *
 * `idPrefix` (the section key and the base id) keeps radio names and ids unique when the same card
 * shows in two sections; each level's own `id` (its name's id) is already unique.
 */
export function UpgradeProductCard({
  idPrefix,
  baseName,
  levels,
  defaultIndex,
}: {
  idPrefix: string;
  baseName: string;
  levels: ReadonlyArray<ProductCardProps & { key: string }>;
  defaultIndex: number;
}) {
  const radioName = `upgrade-level-${idPrefix}`;
  return (
    <li aria-labelledby={levels[0].id} className={cn(PRODUCT_CARD_CLASSES, "upgrade-card")} data-upgrade-card>
      <fieldset className="flex border-b border-line-subtle">
        <legend className="sr-only">{baseName}的等級</legend>
        {levels.map((level, index) => (
          <label key={level.key} className="flex flex-1 cursor-pointer">
            <input
              type="radio"
              name={radioName}
              id={`${radioName}-${index}`}
              data-level-input={index}
              defaultChecked={index === defaultIndex}
              className="peer sr-only"
            />
            <span className="flex-1 border-b-2 border-transparent px-2 py-2.5 text-center font-mono text-meta tracking-wide text-ink-muted hover:text-ink peer-checked:border-signal peer-checked:font-semibold peer-checked:text-ink peer-checked:underline peer-checked:underline-offset-4 peer-focus-visible:outline-2 peer-focus-visible:-outline-offset-2 peer-focus-visible:outline-signal">
              <span aria-hidden="true" className="sm:hidden">
                {LEVEL_NUMERALS[index]}
              </span>
              <span lang="en" className="max-sm:sr-only">
                {UPGRADE_LEVEL_LABELS[index]}
              </span>
            </span>
          </label>
        ))}
      </fieldset>
      {levels.map(({ key, ...level }, index) => (
        <div key={key} data-level-panel={index} data-sold-out={level.soldOut || undefined}>
          <ProductCardBody {...level} levelLabel={UPGRADE_LEVEL_LABELS[index]} underTabs />
        </div>
      ))}
    </li>
  );
}
