import type { ReactNode } from "react";
import type { AvatarView } from "@/types/avatar";
import { AvatarImage } from "./avatar-image";

/**
 * A page header with the member's whole avatar on its left (spec member-avatar 頭像的顯示): the
 * member page and a friend's page. 112px from md, 64px narrower, centred on the whole header block.
 */
export function WithAvatar({ avatar, children }: { avatar?: AvatarView | null; children: ReactNode }) {
  return (
    <div className="flex items-center gap-4 md:gap-8">
      <AvatarImage
        avatar={avatar}
        eager
        className="size-16 rounded-sm border border-line-subtle bg-surface md:size-28"
      />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
