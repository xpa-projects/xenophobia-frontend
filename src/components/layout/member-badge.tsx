"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AvatarImage } from "@/components/avatar/avatar-image";
import { PendingCount } from "@/components/brand/pending-count";
import { FaceThumb } from "@/components/identity/face-thumb";
import { cn } from "@/lib/utils";
import type { MemberBadge as MemberBadgeData } from "@/types/avatar";
import { isCurrentPath } from "./nav-links";

const AVATAR_BOX =
  "size-8 rounded-sm border border-line group-hover:border-line-strong group-aria-[current=page]:border-signal";

/**
 * The signed-in member in the header (spec visual-design-system 品牌 Header 與導覽分組): the avatar's
 * face and the point balance, one link to /member named 「會員專區，N 點」. From 1280px it stands in
 * for the Member nav link; narrower it sits beside the bell, the menus keeping their Member link.
 */
export function MemberBadge({ badge, iceCreams = 0 }: { badge: MemberBadgeData; iceCreams?: number }) {
  const pathname = usePathname() ?? "/";
  const current = isCurrentPath(pathname, "/member");
  return (
    <Link
      href="/member"
      aria-current={current ? "page" : undefined}
      data-member-badge
      className={cn(
        "group flex min-h-11 shrink-0 items-center gap-2 rounded-sm text-ink-secondary hover:text-ink",
        "focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none aria-[current=page]:text-ink",
      )}
    >
      {/* The composed thumbnail (spec member-avatar 頁首的點數與頭像資料); an older backend sends only layers. */}
      {badge.avatar.faceUrl === undefined ? (
        <AvatarImage avatar={badge.avatar} crop="face" eager className={AVATAR_BOX} />
      ) : (
        <FaceThumb src={badge.avatar.faceUrl} size={32} eager className={AVATAR_BOX} />
      )}
      <span className="sr-only">會員專區，</span>
      <span className="font-mono text-body text-ink tabular-nums">{badge.points.toLocaleString("en-US")}</span>
      <span className="text-caption">點</span>
      <PendingCount count={iceCreams} />
    </Link>
  );
}
