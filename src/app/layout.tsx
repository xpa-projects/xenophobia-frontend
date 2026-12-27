import { requestFriendByCardAction } from "@/app/member/actions";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Noto_Serif_TC } from "next/font/google";
import { ConsoleGreeting } from "@/components/easter-eggs/console-greeting";
import { LegalDialog } from "@/components/legal/legal-dialog";
import { BackToTop } from "@/components/layout/back-to-top";
import { MobileTabBar } from "@/components/layout/mobile-tab-bar";
import { SiteFooter } from "@/components/layout/site-footer";
import { cosmeticMotionPaused } from "@/lib/cosmetic-motion";
import { SiteHeader } from "@/components/layout/site-header";
import { FriendsSidebar } from "@/components/friends/friends-sidebar";
import { PlayerCardActionsProvider } from "@/components/identity/player-card-actions";
import {
  fetchMemberBadge,
  fetchMemberFriends,
  fetchMemberNewsSummary,
  fetchMemberNotificationSummary,
  fetchMemberPendingSummary,
  fetchMemberQueueStatus,
} from "@/lib/member-session";
import { ServiceWorkerRegistration } from "@/components/pwa/service-worker-registration";
import { QueueIndicator } from "@/components/queue/queue-indicator";
import { NewsReminder } from "@/components/news/news-reminder";
import { APP_BACKGROUND, APP_SHORT_NAME } from "@/lib/app-identity";
import { HOME_TITLE, pageMetadata } from "@/lib/page-metadata";
import { fetchAboutContent, fetchLegalDocument } from "@/lib/public-content-client";
import { siteUrl } from "@/lib/site-url";
// Read on the server only (this layout is a Server Component), so package.json never reaches the client bundle.
import { version } from "../../package.json";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// Chinese editorial headings. No CJK subset exists to preload, so Google Fonts
// serves unicode-range slices on demand; only the two weights in use are loaded.
const notoSerifTc = Noto_Serif_TC({
  variable: "--font-noto-serif-tc",
  weight: ["600", "900"],
  preload: false,
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const HOME_DESCRIPTION = "XPA Game players center. Include Assetto Corsa, CS2, APEX, and others.";

/**
 * Read per request (spec link-previews), so metadataBase comes from SITE_URL at run time and never from
 * the build machine. The rest is the home page's preview, inherited only by pages that set none
 * (every page sets its own through pageMetadata()).
 */
export async function generateMetadata(): Promise<Metadata> {
  return {
    ...pageMetadata({ title: HOME_TITLE, description: HOME_DESCRIPTION, path: "/", absoluteTitle: true }),
    metadataBase: new URL(siteUrl()),
    title: { default: HOME_TITLE, template: "%s | XenoPhobiA" },
    icons: {
      icon: "/brand/xpa-logo.png",
      apple: { url: "/app-icons/apple-icon-180.png", sizes: "180x180" },
    },
    // Added to an iPhone's home screen (spec site-pwa); the rest is in app/manifest.ts.
    appleWebApp: { capable: true, title: APP_SHORT_NAME, statusBarStyle: "black" },
  };
}

/** The browser and the installed site paint their own bars in the page's background (spec site-pwa). */
export const viewport: Viewport = { themeColor: APP_BACKGROUND };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Header and footer must not take the whole site down with the backend; pages that
  // need this data fetch it themselves (React.cache de-duplicates) and surface errors.
  const [about, privacy, terms, pending, news, friends, queue, notifications, badge] = await Promise.all([
    fetchAboutContent().catch(() => null),
    // The footer's legal dialogs say "cannot load" on failure instead of breaking the page.
    fetchLegalDocument("privacy").catch(() => null),
    fetchLegalDocument("terms").catch(() => null),
    // What waits for the member: ice creams beside Member, friends on the sidebar's handle; 0 when signed out or on failure.
    fetchMemberPendingSummary(),
    // Unread news for the header and the once-only reminder popup; nothing when signed out or on failure.
    fetchMemberNewsSummary(),
    // The friends sidebar; null (no sidebar) when signed out, for Steam guests or on failure.
    fetchMemberFriends(),
    // The floating queue notice; null (no notice) when signed out, for Steam guests or on failure.
    fetchMemberQueueStatus(),
    // The header's notification bell; null (no bell) when signed out, for Steam guests or on failure.
    fetchMemberNotificationSummary(),
    // The header's member badge (avatar and points); null (Member link as before) when signed out, for Steam guests or on failure.
    fetchMemberBadge(),
  ]);
  const motionPaused = await cosmeticMotionPaused();
  const profile = about?.teamProfile;
  const brandName = profile?.name || "XenoPhobiA";
  const cta =
    profile?.primaryCtaLabel && profile.primaryCtaUrl
      ? { label: profile.primaryCtaLabel, href: profile.primaryCtaUrl }
      : null;

  return (
    <html
      lang="zh-Hant-TW"
      className={`dark ${geistSans.variable} ${geistMono.variable} ${notoSerifTc.variable}`}
      data-cosmetic-motion={motionPaused ? "paused" : undefined}
      suppressHydrationWarning
    >
      {/* Browser extensions (e.g. ColorZilla's cz-shortcut-listen) add attributes to <html>/<body>
         before hydration; suppressHydrationWarning ignores only these elements' own attributes. */}
      <body className="flex min-h-screen flex-col antialiased" suppressHydrationWarning>
        <span id="top" />
        <a
          href="#main"
          className="sr-only z-50 bg-cta px-4 py-2 text-cta-ink focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          跳到主要內容
        </a>
        <SiteHeader
          brandName={brandName}
          cta={cta}
          memberIceCreams={pending.iceCreams}
          newsUnread={news.unread}
          notifications={notifications}
          badge={badge}
        />
        <NewsReminder reminders={news.reminders} />
        {/* Player cards anywhere on the page send 加好友 through this action (spec player-card). */}
        <PlayerCardActionsProvider requestFriend={requestFriendByCardAction}>
          <div className="flex flex-1 flex-col">{children}</div>
        </PlayerCardActionsProvider>
        <SiteFooter brandName={brandName} about={about} version={version} motionPaused={motionPaused} />
        {/* Opened by the footer (and the sign-up and submission forms) through popoverTarget. */}
        <LegalDialog kind="privacy" document={privacy} />
        <LegalDialog kind="terms" document={terms} />
        {friends && <FriendsSidebar overview={friends} pending={pending.friends} />}
        {queue && <QueueIndicator initial={queue} />}
        <BackToTop />
        <MobileTabBar memberIceCreams={pending.iceCreams} newsUnread={news.unread} />
        <ConsoleGreeting />
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
