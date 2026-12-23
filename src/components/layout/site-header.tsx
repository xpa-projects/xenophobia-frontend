import Image from "next/image";
import Link from "next/link";
import { BrandName } from "@/components/brand/brand-name";
import { Container } from "@/components/brand/container";
import { CtaLink } from "@/components/brand/cta-link";
import { NotificationBell } from "@/components/notifications/notification-bell";
import type { MemberBadge as MemberBadgeData } from "@/types/avatar";
import type { NotificationSummary } from "@/types/notification";
import { MemberBadge } from "./member-badge";
import { MobileMenu } from "./mobile-menu";
import { NavLinks } from "./nav-links";

type SiteHeaderProps = {
  brandName: string;
  /** Primary CTA from the team profile; null hides the button. */
  cta: { label: string; href: string } | null;
  /** Ice creams waiting for the signed-in member, beside Member (0 when none or signed out). */
  memberIceCreams?: number;
  /** Messages the signed-in member has not read (0 when none or signed out). */
  newsUnread?: number;
  /** The notification bell's summary; null (no bell) when signed out, for Steam guests or on failure. */
  notifications?: NotificationSummary | null;
  /** The signed-in member's points and avatar; null (no badge, Member link as before) otherwise. */
  badge?: MemberBadgeData | null;
};

/**
 * Brand, primary navigation and CTA (design §1). From 768px to 1279px nav and CTA move into MobileMenu:
 * the five items with their counts fit at 1024px only beside a short CTA, and the CTA's label is
 * whatever the admins type (measured in nav-regroup). Below 768px the header is only the brand and
 * MobileTabBar navigates. On the home page `.site-header` floats transparently over the Hero (globals.css).
 */
export function SiteHeader({
  brandName,
  cta,
  memberIceCreams = 0,
  newsUnread = 0,
  notifications = null,
  badge = null,
}: SiteHeaderProps) {
  return (
    <header className="site-header border-b border-line-subtle">
      <Container className="flex min-h-16 items-center justify-between gap-6 py-3">
        <Link
          href="/"
          className="flex min-h-11 shrink-0 items-center gap-3 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <Image src="/brand/xpa-logo.png" alt="" width={32} height={32} priority />
          <span className="font-mono text-label tracking-[0.12em] text-ink uppercase">
            <BrandName name={brandName} />
          </span>
        </Link>
        {/* The member badge and the bell sit between the nav and the CTA from xl, beside the menu
            button from md, and beside the brand below md, so a signed-in member sees them at every
            width; from xl the badge stands in for the Member link. */}
        <div className="flex items-center gap-3 xl:gap-6 2xl:gap-10">
          <nav aria-label="主要導覽" className="hidden xl:block">
            <NavLinks
              className="gap-6 2xl:gap-8"
              linkClassName="text-body text-ink-secondary hover:text-ink aria-[current=page]:text-ink"
              memberIceCreams={memberIceCreams}
              newsUnread={newsUnread}
              hideMember={badge !== null}
            />
          </nav>
          {badge && <MemberBadge badge={badge} iceCreams={memberIceCreams} />}
          <NotificationBell summary={notifications} />
          {cta && (
            <div className="hidden xl:block">
              <CtaLink href={cta.href} label={cta.label} />
            </div>
          )}
          <MobileMenu cta={cta} memberIceCreams={memberIceCreams} newsUnread={newsUnread} />
        </div>
      </Container>
    </header>
  );
}
