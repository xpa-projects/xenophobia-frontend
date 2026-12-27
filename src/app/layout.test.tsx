import { renderToString } from "react-dom/server";

jest.mock("next/font/google", () => {
  const font = () => ({ variable: "font" });
  return { Geist: font, Geist_Mono: font, Noto_Serif_TC: font };
});
jest.mock("@/components/layout/site-header", () => ({
  SiteHeader: ({ badge }: { badge: { points: number } | null }) => (
    <p data-header-badge={badge ? String(badge.points) : "none"} />
  ),
}));
jest.mock("@/components/layout/site-footer", () => ({ SiteFooter: () => null }));
// The player cards' 加好友 is a Server Action the layout hands down; the layout only passes it on.
jest.mock("@/app/member/actions", () => ({ requestFriendByCardAction: jest.fn() }));
const mockMotionPaused = jest.fn(() => Promise.resolve(false));
jest.mock("@/lib/cosmetic-motion", () => ({ cosmeticMotionPaused: () => mockMotionPaused() }));
jest.mock("@/components/legal/legal-dialog", () => ({ LegalDialog: () => null }));
jest.mock("@/components/news/news-reminder", () => ({ NewsReminder: () => null }));
jest.mock("@/components/friends/friends-sidebar", () => ({ FriendsSidebar: () => null }));
jest.mock("@/components/queue/queue-indicator", () => ({
  QueueIndicator: ({ initial }: { initial: { state: string } }) => <p data-queue-notice={initial.state} />,
}));
const fetchMemberQueueStatus = jest.fn();
const fetchMemberBadge = jest.fn();
jest.mock("@/lib/member-session", () => ({
  fetchMemberBadge: () => fetchMemberBadge(),
  fetchMemberFriends: () => Promise.resolve(null),
  fetchMemberNewsSummary: () => Promise.resolve({ unread: 0, reminders: [] }),
  fetchMemberNotificationSummary: () => Promise.resolve(null),
  fetchMemberPendingSummary: () => Promise.resolve({ pending: 0, friends: 0, iceCreams: 0 }),
  fetchMemberQueueStatus: () => fetchMemberQueueStatus(),
}));
jest.mock("@/lib/public-content-client", () => ({
  fetchAboutContent: () => Promise.resolve(null),
  fetchLegalDocument: () => Promise.resolve(null),
}));

import RootLayout, { generateMetadata, viewport } from "./layout";

const page = async () =>
  renderToString(await RootLayout({ children: <main />, params: Promise.resolve({}) } as LayoutProps<"/">));

describe("RootLayout", () => {
  beforeEach(() => fetchMemberBadge.mockResolvedValue(null));

  it("marks the page when the viewer paused cosmetic animations, before any JavaScript", async () => {
    fetchMemberQueueStatus.mockResolvedValue(null);
    expect(await page()).not.toContain("data-cosmetic-motion");
    mockMotionPaused.mockResolvedValueOnce(true);
    expect(await page()).toContain('data-cosmetic-motion="paused"');
  });

  it("hands the header the member badge, or none", async () => {
    fetchMemberQueueStatus.mockResolvedValue(null);
    expect(await page()).toContain('data-header-badge="none"');
    fetchMemberBadge.mockResolvedValue({ points: 42, avatar: { canvas: {}, layers: [] } });
    expect(await page()).toContain('data-header-badge="42"');
  });

  it("renders the floating queue notice with the member's state", async () => {
    fetchMemberQueueStatus.mockResolvedValue({
      state: "queued",
      queuedAt: "2026-11-30T12:00:00.000Z",
      waitingForServer: false,
    });
    expect(await page()).toContain('data-queue-notice="queued"');
  });

  it("leaves it out when signed out or the state cannot be read", async () => {
    fetchMemberQueueStatus.mockResolvedValue(null);
    expect(await page()).not.toContain("data-queue-notice");
  });

  describe("metadata (spec link-previews)", () => {
    const saved = process.env.SITE_URL;
    afterEach(() => {
      if (saved === undefined) delete process.env.SITE_URL;
      else process.env.SITE_URL = saved;
    });

    it("takes metadataBase from SITE_URL at request time", async () => {
      process.env.SITE_URL = "https://xenophobia-official.com";
      const metadata = await generateMetadata();
      expect(metadata.metadataBase?.toString()).toBe("https://xenophobia-official.com/");
      expect(metadata.title).toEqual({ default: "XenoPhobiA | Official Site", template: "%s | XenoPhobiA" });
      expect(metadata.openGraph).toMatchObject({ siteName: "XenoPhobiA", locale: "zh_TW", url: "/" });
      expect(metadata.twitter).toMatchObject({ card: "summary_large_image" });
    });

    it("names the installed site XPA with its own icon on an iPhone (spec site-pwa)", async () => {
      const metadata = await generateMetadata();
      expect(metadata.appleWebApp).toMatchObject({ capable: true, title: "XPA" });
      expect(metadata.icons).toMatchObject({ apple: { url: "/app-icons/apple-icon-180.png", sizes: "180x180" } });
      expect(viewport.themeColor).toBe("#09090b");
    });

    it("uses local development's address without SITE_URL", async () => {
      delete process.env.SITE_URL;
      expect((await generateMetadata()).metadataBase?.toString()).toBe("http://localhost:3000/");
    });
  });
});
