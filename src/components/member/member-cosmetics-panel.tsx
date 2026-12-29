import Link from "next/link";
import { Store } from "lucide-react";
import { buyCosmeticPaletteAction, equipCosmeticAction, setCosmeticPaletteAction } from "@/app/member/actions";
import { IceCreamIcon } from "@/components/brand/ice-cream-icon";
import { MetaLabel } from "@/components/brand/meta-label";
import { TextLink } from "@/components/brand/text-link";
import { Heading } from "@/components/brand/typography";
import { CosmeticPreview } from "@/components/cosmetics/cosmetic-preview";
import { HelmetIcon } from "@/components/cosmetics/helmet-icon";
import { PaletteSwatches } from "@/components/cosmetics/palette-swatches";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { CosmeticCollection, CosmeticLook, OwnedCosmetic } from "@/types/cosmetic";
import { COLLECTION_KINDS, collectionTabHref, parseCollectionKind, type CollectionKind } from "@/utils/member-tabs";
import { FriendActionButton } from "./friend-forms";
import { MemberTabWide } from "./member-tabs";
import { PaletteAction } from "./palette-forms";

type QueryValue = string | string[] | undefined;
type LookKind = OwnedCosmetic["kind"];

/** Where each kind of look shows, said at the top of its tab (the cup tab says where cups are used). */
const KIND_NOTES: Record<Exclude<LookKind, "helmet">, string> = {
  title: "顯示在暱稱旁，傳奇榜、比賽室、好友與參加者名單都看得到。",
  frame: "內戰比賽室與 Assetto Corsa 的車手名單上，你的那一列會套上這個框。",
  stamp: "點數分頁的集點卡改用這個印章，只有你看得到。",
};

const LOOK_KINDS = COLLECTION_KINDS.filter((kind) => kind.value !== "cup") as ReadonlyArray<{
  value: LookKind;
  label: string;
}>;

/** The card frame every item in the collection uses, so cards with and without palettes look alike. */
const CARD_CLASSES = "flex flex-col gap-4 rounded-sm border border-line-subtle bg-surface p-4";
/** The preview area at the top of a card. */
const PICTURE_CLASSES = "flex min-h-28 items-center justify-center rounded-sm bg-surface-elevated p-4";

/**
 * 目前裝備 (spec member-cosmetics 會員頁「收藏」分頁): the title, frame, stamp look and helmet worn now,
 * each a link to its kind's tab, named 「頭盔：紅線」 or 「玩家框：未裝備」. An empty helmet slot shows
 * the grey default helmet (like the avatar); the others a dashed 未裝備 box.
 */
export function EquippedStrip({
  owned,
  nickname,
  headingLevel = 3,
}: {
  owned: OwnedCosmetic[];
  nickname: string;
  /** 2 on the overview, which has no tab title above it. */
  headingLevel?: 2 | 3;
}) {
  return (
    <section aria-labelledby="collection-equipped" className="flex flex-col gap-4">
      <Heading level={headingLevel} size={3} id="collection-equipped">
        目前裝備
      </Heading>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {LOOK_KINDS.map((kind) => {
          const worn = owned.find((item) => item.kind === kind.value && item.equipped);
          return (
            <li key={kind.value}>
              <Link
                href={collectionTabHref(kind.value)}
                aria-label={`${kind.label}：${worn ? worn.name : "未裝備"}`}
                data-equipped={kind.value}
                className="flex h-full flex-col gap-3 rounded-sm border border-line-subtle bg-surface p-3 hover:border-line-strong focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <MetaLabel>{kind.label}</MetaLabel>
                <span className="flex min-h-20 items-center justify-center">
                  {worn ? (
                    <CosmeticPreview kind={kind.value} look={worn.look} sampleName={nickname} className="w-full" />
                  ) : kind.value === "helmet" ? (
                    <HelmetIcon look={null} size={56} className="size-14 text-ink-muted" />
                  ) : (
                    <span className="flex h-12 w-full items-center justify-center rounded-sm border border-dashed border-line-strong text-caption text-ink-muted">
                      未裝備
                    </span>
                  )}
                </span>
                {/* An empty slot already says 未裝備 in its dashed box; the helmet's grey default has no text. */}
                {(worn || kind.value === "helmet") && (
                  <span className={cn("truncate text-body", worn ? "text-ink" : "text-ink-muted")}>
                    {worn ? worn.name : "未裝備"}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The kind tabs: links with aria-current and counts, so switching works without JavaScript. */
function KindTabs({ current, counts }: { current: CollectionKind; counts: Record<CollectionKind, number> }) {
  return (
    <nav aria-label="收藏分類">
      <ul className="flex flex-wrap gap-x-6 border-b border-line">
        {COLLECTION_KINDS.map((kind) => {
          const active = kind.value === current;
          return (
            <li key={kind.value} className="shrink-0">
              <Link
                href={collectionTabHref(kind.value)}
                scroll={false}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "-mb-px inline-flex items-center gap-2 border-b-2 py-3 text-body whitespace-nowrap",
                  "focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                  active
                    ? "border-signal font-medium text-ink"
                    : "border-transparent text-ink-secondary hover:border-line-strong hover:text-ink",
                )}
              >
                {kind.label}
                <span className="font-mono text-caption text-ink-muted tabular-nums">{counts[kind.value]}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

type Option = { id: string; name: string; look: CosmeticLook; price: number | null; owned: boolean; current: boolean };

/** 原色 and the palettes the member owns or can buy; the backend never lists unowned ones off sale. */
function paletteOptions(item: OwnedCosmetic): Option[] {
  const palettes = (item.palettes ?? []).filter((palette) => palette.owned || palette.onSale);
  return [
    {
      id: "",
      name: "原色",
      look: item.originalLook ?? item.look,
      price: null,
      owned: true,
      current: !palettes.some((palette) => palette.current),
    },
    ...palettes,
  ];
}

function swatchLabel(option: Option): string {
  if (option.current) return `${option.name}（使用中）`;
  if (option.owned) return `${option.name}（已擁有）`;
  return `${option.name}（${option.price} 點）`;
}

/**
 * One owned cosmetic as a card (spec member-cosmetics 會員頁「收藏」分頁): preview, name and badges,
 * the palettes as the shop's swatches (if any) with the chosen one's action, then 裝備／卸下. With
 * palettes the card is a `.pick-scope`: choosing a swatch swaps the preview and the action without
 * JavaScript; the current palette starts chosen.
 */
function CollectionCard({ item, nickname }: { item: OwnedCosmetic; nickname: string }) {
  const hasPalettes = (item.palettes ?? []).length > 0;
  const options = hasPalettes ? paletteOptions(item) : [];
  return (
    <li data-collection-item={item.id} className={cn(CARD_CLASSES, hasPalettes && "pick-scope")}>
      <div className={PICTURE_CLASSES}>
        {hasPalettes ? (
          options.map((option, index) => (
            <div key={option.id || "original"} data-pick-panel={index} className="w-full">
              <CosmeticPreview kind={item.kind} look={option.look} sampleName={nickname} className="w-full" />
            </div>
          ))
        ) : (
          <CosmeticPreview kind={item.kind} look={item.look} sampleName={nickname} className="w-full" />
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <span className="text-lead text-ink">{item.name}</span>
        {(item.equipped || !item.onSale) && (
          <span className="flex flex-wrap gap-2">
            {item.equipped && <Badge>裝備中</Badge>}
            {!item.onSale && <MetaLabel>已下架</MetaLabel>}
          </span>
        )}
      </div>
      {hasPalettes && (
        <div className="flex flex-col gap-3 border-t border-line-subtle pt-4">
          <PaletteSwatches
            legend={`「${item.name}」的配色`}
            name={`palette-${item.id}`}
            swatches={options.map((option) => ({
              key: option.id || "original",
              look: option.look,
              label: swatchLabel(option),
              checked: option.current,
            }))}
          />
          {options.map((option, index) => (
            <div key={option.id || "original"} data-pick-panel={index}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-caption text-ink-secondary">{option.name}</span>
                <div className="flex items-center gap-3">
                  {!option.owned && option.price !== null && (
                    <span className="font-mono text-lead text-signal tabular-nums">{option.price} 點</span>
                  )}
                  <PaletteAction
                    apply={setCosmeticPaletteAction.bind(null, item.id, option.id || null)}
                    buy={
                      option.owned || option.price === null
                        ? undefined
                        : buyCosmeticPaletteAction.bind(null, item.id, option.id, option.price)
                    }
                    dialogId={`buy-palette-${option.id}`}
                    itemName={item.name}
                    paletteName={option.name}
                    price={option.price}
                    owned={option.owned}
                    current={option.current}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="mt-auto border-t border-line-subtle pt-4">
        <FriendActionButton
          action={equipCosmeticAction.bind(null, item.kind, item.equipped ? null : item.id)}
          label={item.equipped ? "卸下" : "裝備"}
          primary={!item.equipped}
        />
      </div>
    </li>
  );
}

/** The grid every kind's cards sit in (an exception to hairline rows, like the shop's shelves). */
const GRID_CLASSES = "grid gap-4 sm:grid-cols-2 lg:grid-cols-3";

/** The open kind: where it shows, then its cards, or a way to the shop when it is empty. */
function KindItems({
  kind,
  collection,
  nickname,
}: {
  kind: CollectionKind;
  collection: CosmeticCollection;
  nickname: string;
}) {
  const label = COLLECTION_KINDS.find((entry) => entry.value === kind)!.label;
  const shopLink = (
    <TextLink href={`/shop?category=${kind}#shelf-cosmetics`} icon={Store}>
      點數商店
    </TextLink>
  );
  let body;
  if (kind === "cup") {
    body =
      collection.cups.length === 0 ? (
        <p className="text-body text-ink-secondary">庫存沒有杯子，可以到{shopLink}購買。</p>
      ) : (
        <ul aria-label={label} className={GRID_CLASSES}>
          {collection.cups.map((entry) => (
            <li key={entry.item.id} data-collection-item={entry.item.id} className={CARD_CLASSES}>
              <div className={PICTURE_CLASSES}>
                <IceCreamIcon aria-hidden="true" className="size-14 text-ink-secondary" look={entry.item} />
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-lead text-ink">{entry.item.name}</span>
                <span className="font-mono text-body text-ink-secondary tabular-nums">× {entry.count}</span>
              </div>
            </li>
          ))}
        </ul>
      );
  } else {
    const items = collection.owned.filter((item) => item.kind === kind);
    body =
      items.length === 0 ? (
        <p className="text-body text-ink-secondary">
          還沒有{label}，可以到{shopLink}購買。
        </p>
      ) : (
        <ul aria-label={label} className={GRID_CLASSES}>
          {items.map((item) => (
            <CollectionCard key={item.id} item={item} nickname={nickname} />
          ))}
        </ul>
      );
  }
  return (
    <section id="collection-items" aria-labelledby="collection-kind" className="flex scroll-mt-28 flex-col gap-4">
      <Heading level={3} id="collection-kind">
        {label}
      </Heading>
      <p className="text-caption text-ink-secondary">
        {kind === "cup" ? (
          <>
            每個杯子換一次就用掉。到<TextLink href="/member?tab=ice-creams">冰炫風分頁</TextLink>
            打開手上的冰炫風就能換杯子。
          </>
        ) : kind === "helmet" ? (
          <>
            出現在 Assetto Corsa 賽車的車手名單上；在<TextLink href="/member?tab=avatar">頭像分頁</TextLink>
            選「戴在頭上」或「抱在胸前」，你的頭像也會戴上或抱著它。
          </>
        ) : (
          KIND_NOTES[kind]
        )}
      </p>
      {body}
    </section>
  );
}

/**
 * The 收藏 tab (spec member-cosmetics 會員頁「收藏」分頁): 目前裝備 on top, then one kind at a time
 * (`?kind=`, the shop's order, each tab with how many the member owns; none or unknown = the first kind
 * with something in it), every item a card. Owning nothing shows only a way to the shop. Every form
 * works without JavaScript.
 */
export function MemberCosmeticsPanel({
  collection,
  nickname,
  kind: kindQuery,
}: {
  collection: CosmeticCollection;
  nickname: string;
  kind?: QueryValue;
}) {
  const empty = collection.owned.length === 0 && collection.cups.length === 0;
  const counts = Object.fromEntries(
    COLLECTION_KINDS.map((entry) => [
      entry.value,
      entry.value === "cup"
        ? collection.cups.length
        : collection.owned.filter((item) => item.kind === entry.value).length,
    ]),
  ) as Record<CollectionKind, number>;
  const kind = parseCollectionKind(kindQuery, counts);
  return (
    <MemberTabWide id="cosmetics-title" eyebrow="Collection" title="收藏">
      {empty ? (
        <p className="text-body text-ink-secondary">
          還沒有任何外觀。到
          <TextLink href="/shop?view=looks#shelf-cosmetics" icon={Store}>
            點數商店
          </TextLink>
          挑一個吧。
        </p>
      ) : (
        <>
          <EquippedStrip owned={collection.owned} nickname={nickname} />
          <div className="flex flex-col gap-6">
            <KindTabs current={kind} counts={counts} />
            <KindItems kind={kind} collection={collection} nickname={nickname} />
          </div>
        </>
      )}
    </MemberTabWide>
  );
}
