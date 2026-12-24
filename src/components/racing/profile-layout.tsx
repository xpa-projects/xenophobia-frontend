import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** One block of a profile page: its anchor id, its label in the contents, and what it shows. */
export interface ProfileSection {
  id: string;
  label: string;
  content: ReactNode;
}

/** The scroll margin every section of a profile page needs, so a jump lands below the header. */
export const SECTION_SCROLL_MARGIN = "scroll-mt-28";

/**
 * A racing profile page's frame (spec race-profiles「前台的設定檔頁」): from `lg` a contents column fixed beside
 * the content, with `aside` (the save button) under it; narrower, the contents is a wrapping row of links above
 * the content. Plain anchor links, so it works without JavaScript. No hooks, so server and client pages share it.
 */
export function ProfilePageLayout({
  toc,
  tocLabel = "設定檔目錄",
  aside,
  children,
}: {
  toc: { id: string; label: string }[];
  tocLabel?: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-10 lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-12">
      <aside className="flex flex-col gap-6 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto">
        <nav aria-label={tocLabel}>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 lg:flex-col lg:gap-0 lg:border-l lg:border-line-subtle">
            {toc.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  className={cn(
                    "text-body text-ink-secondary hover:text-ink lg:-ml-px lg:block lg:border-l lg:border-transparent lg:py-1.5 lg:pl-4",
                    "lg:hover:border-line-strong",
                    "focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                  )}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        {aside}
      </aside>
      <div className="flex min-w-0 flex-col gap-section-tight">{children}</div>
    </div>
  );
}
