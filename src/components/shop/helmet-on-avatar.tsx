import { UserRound } from "lucide-react";
import { AvatarImage } from "@/components/avatar/avatar-image";
import { PreviewCard } from "@/components/brand/preview-card";
import type { AvatarView } from "@/types/avatar";
import type { CosmeticLook } from "@/types/cosmetic";

/**
 * A helmet card's 戴在頭像上 (spec point-shop 頭盔卡片的頭像預覽): a small button opening the shopper's
 * avatar (a visitor's defaults) wearing this helmet in one look, visor down. The backend's `wearer`
 * already has no hat and no helmet; colours reach CSS only through AvatarImage.
 */
export function HelmetOnAvatar({ name, look, wearer }: { name: string; look: CosmeticLook; wearer: AvatarView }) {
  const avatar: AvatarView = { ...wearer, helmet: { template: look.template, params: look.params, visor: "down" } };
  return (
    <PreviewCard
      label={`${name}戴在頭像上`}
      trigger={
        <span className="inline-flex items-center gap-1 px-2 py-1 text-caption whitespace-nowrap text-ink">
          <UserRound aria-hidden="true" className="size-4" />
          戴在頭像上
        </span>
      }
      className="border border-line-strong bg-background/80 hover:border-signal"
    >
      <span data-helmet-on-avatar className="flex flex-col items-center gap-2">
        <AvatarImage avatar={avatar} className="size-64 rounded-sm border border-line-subtle bg-surface" />
        <span className="text-center text-lead text-ink [overflow-wrap:anywhere]">{name}</span>
      </span>
    </PreviewCard>
  );
}
