import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** True for links that leave the site (http(s), mailto and tel). Only http(s) opens a new tab. */
export function isExternalHref(href: string): boolean {
  return /^(https?:|mailto:|tel:)/i.test(href);
}

type TextLinkProps = {
  href: string;
  children: ReactNode;
  className?: string;
  /** Marks the current page in navigation. */
  current?: boolean;
  /** Language of the link text when it differs from the page (e.g. "en" for English nav labels). */
  lang?: string;
  /** Decorative icon before the text; the underline then stays under the text only. */
  icon?: LucideIcon;
  /** Inside the link after the text, outside its underline (e.g. a PendingCount badge). */
  after?: ReactNode;
  /** Replaces the address instead of adding a step to the browser's history. */
  replace?: boolean;
};

/**
 * Inline link with the animated underline (design §7). External links open in a
 * new tab, get rel="noopener noreferrer" and an announced "opens in a new window" hint.
 */
export function TextLink({ href, children, className, current, lang, icon: Icon, after, replace }: TextLinkProps) {
  const classes = Icon
    ? cn("link-with-icon inline-flex items-center gap-2", className)
    : cn("link-underline", className);
  const content = Icon ? (
    <>
      <Icon aria-hidden="true" className="size-[0.9em] shrink-0" />
      <span className="link-underline">{children}</span>
      {after}
    </>
  ) : (
    <>
      {children}
      {after}
    </>
  );
  if (isExternalHref(href)) {
    const opensTab = /^https?:/i.test(href);
    return (
      <a
        href={href}
        className={classes}
        lang={lang}
        {...(opensTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {content}
        {opensTab && (
          <>
            <span aria-hidden="true"> ↗</span>
            <span className="sr-only">（另開新視窗）</span>
          </>
        )}
      </a>
    );
  }
  return (
    <Link href={href} className={classes} lang={lang} aria-current={current ? "page" : undefined} replace={replace}>
      {content}
    </Link>
  );
}
