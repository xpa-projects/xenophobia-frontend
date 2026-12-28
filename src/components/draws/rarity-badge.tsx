import { cn } from "@/lib/utils";
import { rarityOf } from "@/utils/avatar-draws";

/** A rarity's name in its colour (spec avatar-draws 抽獎頁: always a word, never colour alone). */
export function RarityBadge({ rarity, className }: { rarity: string; className?: string }) {
  const { label, text, border } = rarityOf(rarity);
  return (
    <span
      data-rarity={rarity}
      className={cn("inline-flex rounded-sm border px-2 py-0.5 text-meta whitespace-nowrap", text, border, className)}
    >
      {label}
    </span>
  );
}
