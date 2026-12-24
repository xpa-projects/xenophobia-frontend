import type { ReactNode } from "react";
import { TextLink } from "@/components/brand/text-link";
import { CosmeticPreview } from "@/components/cosmetics/cosmetic-preview";
import { PaletteSwatches } from "@/components/cosmetics/palette-swatches";
import type { CosmeticLook, ShopPalette } from "@/types/cosmetic";

/** The parts of a shop card that preview its palettes. */
export type PaletteCardParts = { picture: ReactNode; pictureOverlay: ReactNode; extra: ReactNode };

/**
 * A shop card's palette preview (spec point-shop 外觀卡片的配色預覽): the picture holds 原色 and every
 * palette on sale, one panel each, and the picture's bottom-right corner holds a colour swatch per
 * option (sr-only radios, 原色 checked), with the chosen option's name and price above them.
 * On phones the swatches sit under the preview instead (ProductCardBody). Choosing a swatch swaps the picture through `.pick-scope` in globals.css, so it works without
 * JavaScript. A swatch shows the look's first two colours; the chosen one is outlined, and each
 * radio is named by its palette and price, so colour is never the only signal. The terms gain one
 * line saying palettes are bought in the collection once the item is owned. Null when the item has
 * no palette on sale. `id` is unique per card on the page (it carries the section scope).
 */
export function paletteCardParts({
  id,
  kind,
  name,
  look,
  palettes,
  sampleName,
  decorate,
}: {
  id: string;
  kind: string;
  name: string;
  look: CosmeticLook;
  palettes: ShopPalette[] | undefined;
  sampleName: string | null;
  /** Something laid over each option's picture in that option's look (a helmet's 戴在頭像上). */
  decorate?: (look: CosmeticLook) => ReactNode;
}): PaletteCardParts | null {
  if (!palettes || palettes.length === 0) return null;
  const options = [{ id: "original", name: "原色", price: null as number | null, look }, ...palettes];
  const priceText = (price: number | null) => (price === null ? "免費" : `${price} 點`);
  const radioName = `${id}-palette`;
  return {
    picture: options.map((option, index) => (
      <div key={option.id} data-pick-panel={index}>
        {decorate ? (
          // The panel switch sets display on the panel itself, so the column is a wrapper inside it.
          <div className="flex flex-col items-center gap-3">
            <CosmeticPreview kind={kind} look={option.look} sampleName={sampleName} />
            {decorate(option.look)}
          </div>
        ) : (
          <CosmeticPreview kind={kind} look={option.look} sampleName={sampleName} />
        )}
      </div>
    )),
    pictureOverlay: (
      <>
        <span aria-hidden="true" className="text-caption text-ink-secondary">
          {options.map((option, index) => (
            <span key={option.id} data-pick-panel={index}>
              {option.name}・{priceText(option.price)}
            </span>
          ))}
        </span>
        <PaletteSwatches
          legend={`預覽「${name}」的配色`}
          name={radioName}
          className="max-w-36 flex-wrap-reverse justify-end max-sm:max-w-full max-sm:flex-wrap max-sm:justify-center"
          swatches={options.map((option, index) => ({
            key: option.id,
            look: option.look,
            label: `${option.name}（${priceText(option.price)}）`,
            checked: index === 0,
          }))}
        />
      </>
    ),
    extra: (
      <p className="text-caption text-ink-secondary">
        {palettes.length} 種加購配色，擁有後到
        <TextLink href="/member?tab=cosmetics">收藏</TextLink>
        購買
      </p>
    ),
  };
}
