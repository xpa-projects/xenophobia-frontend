import type { ReactNode } from "react";
import { PreviewCard } from "@/components/brand/preview-card";
import { cn } from "@/lib/utils";
import type { AvatarView } from "@/types/avatar";
import { AvatarImage } from "./avatar-image";

const FRAME = "rounded-sm border border-line-subtle bg-surface";

/**
 * A page header with the member's whole avatar on its left (spec member-avatar 頭像的顯示): the
 * member page and a friend's page. 112px from md, 64px narrower, centred on the whole header block.
 * Like the scrim room's ice creams and the driver helmets, the avatar opens a closer look
 * (PreviewCard: hover with a mouse, click, tap or Enter otherwise) at 256px with the nickname; a member
 * without layers gets the plain placeholder and nothing to open.
 */
export function WithAvatar({
  avatar,
  nickname,
  children,
}: {
  avatar?: AvatarView | null;
  nickname: string;
  children: ReactNode;
}) {
  const hasLayers = (avatar?.layers.length ?? 0) > 0;
  return (
    <div className="flex items-center gap-4 md:gap-8">
      {hasLayers ? (
        <PreviewCard
          label={`${nickname}的頭像`}
          trigger={<AvatarImage avatar={avatar} eager className={cn("size-full", FRAME)} />}
          className="size-16 shrink-0 md:size-28"
        >
          <span data-avatar-preview-card className="flex flex-col items-center gap-2">
            <AvatarImage avatar={avatar} className={cn("size-64", FRAME)} />
            <span className="text-center text-lead text-ink [overflow-wrap:anywhere]">{nickname}</span>
          </span>
        </PreviewCard>
      ) : (
        <AvatarImage avatar={avatar} eager className={cn("size-16 shrink-0 md:size-28", FRAME)} />
      )}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
