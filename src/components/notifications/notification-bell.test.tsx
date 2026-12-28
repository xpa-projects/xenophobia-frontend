import { render, screen, within } from "@testing-library/react";
import type { NotificationItem as Item, NotificationSummary } from "@/types/notification";
import { NOTIFICATION_PANEL_ID, NotificationBell } from "./notification-bell";

jest.mock("next/navigation", () => ({ usePathname: () => "/legends" }));
jest.mock("@/app/member/notifications/actions", () => ({
  openNotificationAction: jest.fn(),
  markNotificationReadAction: jest.fn(),
  markAllNotificationsReadAction: jest.fn(),
}));

function item(overrides: Partial<Item>): Item {
  return {
    source: "notification",
    id: "n1",
    category: "match",
    kind: "match.completed",
    text: "內戰「週五晚場」結束：紅龍 16 : 14 B 隊",
    href: "/matches/m1",
    createdAt: "2026-12-11T12:30:00.000Z",
    unread: true,
    important: false,
    ...overrides,
  };
}

function summary(total: number, latest: Item[]): NotificationSummary {
  return { unread: { total, match: total, social: 0, news: 0 }, latest };
}

describe("NotificationBell", () => {
  it("draws nothing without a summary (signed out, guests, failures)", () => {
    const { container } = render(<NotificationBell summary={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("names the bell with the unread total and cuts it at 99+", () => {
    render(<NotificationBell summary={summary(120, [])} />);
    const bell = screen.getByRole("button", { name: "通知 （120 則未讀通知）" });
    expect(bell).toHaveAttribute("popovertarget", NOTIFICATION_PANEL_ID);
    expect(within(bell).getByText("99+")).toHaveAttribute("aria-hidden", "true");
  });

  it("lists the latest notifications with 查看全部通知 and 全部標記已讀", () => {
    render(
      <NotificationBell
        summary={summary(2, [
          item({}),
          item({
            source: "news",
            id: "x1",
            category: "news",
            kind: "news",
            text: "新版上線",
            href: "/news/x1",
            important: true,
            unread: false,
          }),
        ])}
      />,
    );
    const panel = document.getElementById(NOTIFICATION_PANEL_ID)!;
    expect(panel).toHaveAttribute("popover", "auto");
    const list = within(panel).getByRole("list", { name: "最近的通知" });
    const rows = within(list).getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByRole("button", { name: /未讀，.*比賽.*週五晚場/ })).toHaveAttribute("type", "submit");
    expect(within(rows[0]).getByDisplayValue("/matches/m1")).toHaveAttribute("name", "href");
    expect(within(rows[1]).getByText("公告")).toBeInTheDocument();
    expect(within(rows[1]).getByText("重要")).toBeInTheDocument();
    expect(within(panel).getByRole("button", { name: "全部標記已讀" })).toBeInTheDocument();
    expect(within(panel).getByRole("link", { name: "查看全部通知" })).toHaveAttribute("href", "/member/notifications");
  });

  it("says when there is nothing and offers no 全部標記已讀", () => {
    render(<NotificationBell summary={summary(0, [])} />);
    const panel = document.getElementById(NOTIFICATION_PANEL_ID)!;
    expect(within(panel).getByText("目前沒有通知")).toBeInTheDocument();
    expect(within(panel).queryByRole("button", { name: "全部標記已讀" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "通知" })).toBeInTheDocument();
  });

  it("gives a friend request without a page 標記已讀 and a button to the friends sidebar", () => {
    render(
      <NotificationBell
        summary={summary(1, [item({ category: "social", kind: "friend.request", text: "阿明想加你好友", href: null })])}
      />,
    );
    const panel = document.getElementById(NOTIFICATION_PANEL_ID)!;
    expect(within(panel).getByRole("button", { name: "打開好友側欄" })).toHaveAttribute("popovertarget");
    expect(within(panel).getByRole("button", { name: "標記已讀" })).toHaveAttribute("type", "submit");
  });

  it("leads a member-caused notification with the member's face, the outline for one who left, none otherwise", () => {
    render(
      <NotificationBell
        summary={summary(3, [
          item({
            id: "a",
            kind: "friend.request",
            text: "阿明 想加你為好友",
            href: null,
            actor: { faceUrl: "/api/avatar-thumbs/a.webp" },
          }),
          item({ id: "b", kind: "friend.request", text: "小美 想加你為好友", href: null, actor: { faceUrl: null } }),
          item({ id: "c", kind: "queue.pop", text: "找到對戰了", href: "/games/cs2/queue", actor: null }),
        ])}
      />,
    );
    const row = (id: string) => document.querySelector(`[data-notification="${id}"]`)!;
    const mention = row("a").querySelector("[data-inline-mention]")!;
    expect(mention).toHaveTextContent("阿明");
    expect(mention).toHaveClass("whitespace-nowrap");
    expect(mention.querySelector("[data-face-thumb]")).toHaveAttribute(
      "src",
      expect.stringContaining("/api/avatar-thumbs/a.webp"),
    );
    expect(mention.querySelector("[aria-hidden='true']")).toBeInTheDocument();
    expect(row("a")).toHaveTextContent("阿明 想加你為好友");
    expect(row("b").querySelector("[data-face-fallback]")).toBeInTheDocument();
    expect(row("c").querySelector("[data-inline-mention]")).toBeNull();
  });
});
