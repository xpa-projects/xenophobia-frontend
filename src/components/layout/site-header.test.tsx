import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { SiteHeader } from "./site-header";

const mockPathname = jest.fn(() => "/");
jest.mock("next/navigation", () => ({
  usePathname: () => mockPathname(),
}));
jest.mock("@/app/member/notifications/actions", () => ({
  openNotificationAction: jest.fn(),
  markNotificationReadAction: jest.fn(),
  markAllNotificationsReadAction: jest.fn(),
}));

describe("SiteHeader", () => {
  beforeEach(() => mockPathname.mockReturnValue("/"));

  it("marks the current section with aria-current", () => {
    mockPathname.mockReturnValue("/party");
    render(<SiteHeader brandName="XenoPhobiA" cta={null} />);

    expect(screen.getByRole("link", { name: "Party" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "About" })).not.toHaveAttribute("aria-current");
  });

  it("offers the menu button only from 768px to 1279px (phones use the bottom tab bar)", () => {
    const { container } = render(<SiteHeader brandName="XenoPhobiA" cta={null} />);
    expect(screen.getByRole("button", { name: "Menu" })).toHaveClass("hidden", "md:inline-flex", "xl:hidden");
    // The home page floats this header over the Hero through `.site-header` (globals.css).
    expect(container.querySelector("header")).toHaveClass("site-header");
  });

  it("marks Shop on the point shop", () => {
    mockPathname.mockReturnValue("/shop");
    render(<SiteHeader brandName="XenoPhobiA" cta={null} />);

    expect(screen.getByRole("link", { name: "Shop" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Legends" })).not.toHaveAttribute("aria-current");
  });

  it("marks Clips on the clips page", () => {
    mockPathname.mockReturnValue("/clips");
    render(<SiteHeader brandName="XenoPhobiA" cta={null} />);

    expect(screen.getByRole("link", { name: "Clips" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Shop" })).not.toHaveAttribute("aria-current");
  });

  it("labels the primary navigation in English, marked as English for screen readers", () => {
    render(<SiteHeader brandName="XenoPhobiA" cta={null} />);

    const nav = screen.getByRole("navigation", { name: "主要導覽" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((a) => [a.textContent, a.getAttribute("href")])).toEqual([
      ["Counter-Strike 2", "/matches"],
      ["Assetto Corsa", "/games/assetto-corsa"],
      ["Party", "/party"],
      ["Legends", "/legends"],
      ["Clips", "/clips"],
      ["Wall", "/wall"],
      ["News", "/news"],
      ["Guide", "/guide"],
      ["About", "/about"],
      ["Shop", "/shop"],
      ["Member", "/member"],
    ]);
    links.forEach((a) => expect(a).toHaveAttribute("lang", "en"));
  });

  it("puts each game behind a Games button, the first of two groups", () => {
    render(<SiteHeader brandName="XenoPhobiA" cta={null} />);

    const nav = screen.getByRole("navigation", { name: "主要導覽" });
    const buttons = within(nav).getAllByRole("button");
    expect(buttons.map((b) => b.textContent?.trim())).toEqual(["Games", "Community"]);
    const menu = document.getElementById(buttons[0].getAttribute("popovertarget") ?? "");
    expect(menu).toHaveAttribute("popover", "auto");
    const links = within(menu!).getAllByRole("link");
    expect(links.map((a) => [a.textContent, a.getAttribute("href")])).toEqual([
      ["Counter-Strike 2", "/matches"],
      ["Assetto Corsa", "/games/assetto-corsa"],
    ]);
    expect(buttons[0]).not.toHaveAttribute("data-current");
  });

  it.each(["/matches", "/matches/abc", "/games/cs2"])("marks Games and Counter-Strike 2 current on %s", (path) => {
    mockPathname.mockReturnValue(path);
    render(<SiteHeader brandName="XenoPhobiA" cta={null} />);

    const nav = screen.getByRole("navigation", { name: "主要導覽" });
    expect(within(nav).getByRole("button", { name: "Games" })).toHaveAttribute("data-current");
    expect(within(nav).getByRole("link", { name: "Counter-Strike 2" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("button", { name: "Community" })).not.toHaveAttribute("data-current");
  });

  it("marks Games and Assetto Corsa current on a racing page", () => {
    mockPathname.mockReturnValue("/games/assetto-corsa/championships");
    render(<SiteHeader brandName="XenoPhobiA" cta={null} />);

    const nav = screen.getByRole("navigation", { name: "主要導覽" });
    expect(within(nav).getByRole("button", { name: "Games" })).toHaveAttribute("data-current");
    expect(within(nav).getByRole("link", { name: "Assetto Corsa" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Counter-Strike 2" })).not.toHaveAttribute("aria-current");
  });

  it("puts Legends, Clips, Wall, News, Guide and About behind a Community button that opens a popover", () => {
    render(<SiteHeader brandName="XenoPhobiA" cta={null} />);

    const nav = screen.getByRole("navigation", { name: "主要導覽" });
    const community = within(nav).getByRole("button", { name: "Community" });
    const menu = document.getElementById(community.getAttribute("popovertarget") ?? "");
    expect(menu).toHaveAttribute("popover", "auto");
    expect(
      within(menu!)
        .getAllByRole("link")
        .map((a) => [a.textContent, a.getAttribute("href")]),
    ).toEqual([
      ["Legends", "/legends"],
      ["Clips", "/clips"],
      ["Wall", "/wall"],
      ["News", "/news"],
      ["Guide", "/guide"],
      ["About", "/about"],
    ]);
    expect(community.querySelector("[lang=en]")).toHaveTextContent("Community");
    expect(community).not.toHaveAttribute("data-current");
  });

  it.each([
    ["/legends", "Legends"],
    ["/news/abc", "News"],
  ])("marks the Community button current on %s, and the page's own link", (path, name) => {
    mockPathname.mockReturnValue(path);
    render(<SiteHeader brandName="XenoPhobiA" cta={null} />);

    const nav = screen.getByRole("navigation", { name: "主要導覽" });
    expect(within(nav).getByRole("button", { name: "Community" })).toHaveAttribute("data-current");
    expect(within(nav).getByRole("link", { name })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("button", { name: "Games" })).not.toHaveAttribute("data-current");
  });

  it("shows unread news beside the Community button and News", () => {
    render(<SiteHeader brandName="XenoPhobiA" cta={null} newsUnread={2} />);

    const nav = screen.getByRole("navigation", { name: "主要導覽" });
    expect(within(nav).getByRole("button", { name: /Community/ })).toHaveTextContent("（2 則未讀）");
    expect(within(nav).getByRole("link", { name: /News/ })).toHaveTextContent("（2 則未讀）");
  });

  it("puts a decorative icon before each nav label, underlining only the text", () => {
    mockPathname.mockReturnValue("/party");
    render(<SiteHeader brandName="XenoPhobiA" cta={null} />);

    const nav = screen.getByRole("navigation", { name: "主要導覽" });
    for (const link of within(nav).getAllByRole("link")) {
      const icon = link.querySelector("svg");
      expect(icon).toHaveAttribute("aria-hidden", "true");
      expect(link.firstElementChild).toBe(icon);
      expect(link.querySelector(".link-underline")).toHaveTextContent(link.textContent ?? "");
      expect(link).not.toHaveClass("link-underline");
    }
    expect(within(nav).getByRole("link", { name: "Party" })).toHaveAttribute("aria-current", "page");
  });

  it("shows the brand name with its uppercase letters in red", () => {
    render(<SiteHeader brandName="XenoPhobiA" cta={null} />);

    const home = screen.getByRole("link", { name: "XenoPhobiA" });
    expect(Array.from(home.querySelectorAll(".text-signal")).map((el) => el.textContent)).toEqual(["X", "P", "A"]);
  });

  it("hides the CTA when the backend has none", () => {
    render(<SiteHeader brandName="XenoPhobiA" cta={null} />);
    expect(screen.queryByRole("link", { name: /加入/ })).toBeNull();
  });

  it("shows the CTA when configured", () => {
    render(<SiteHeader brandName="XenoPhobiA" cta={{ label: "加入 Discord", href: "https://discord.gg/x" }} />);
    expect(screen.getByRole("link", { name: /加入 Discord/ })).toBeInTheDocument();
  });

  it("opens the mobile menu with focus inside, and Esc returns focus to the trigger", async () => {
    render(<SiteHeader brandName="XenoPhobiA" cta={null} />);

    const trigger = screen.getByRole("button", { name: "Menu" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    await act(async () => {
      trigger.focus();
      fireEvent.click(trigger);
    });
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    const dialog = screen.getByRole("dialog");
    await waitFor(() =>
      expect(document.activeElement).toBe(within(dialog).getByRole("link", { name: "Counter-Strike 2" })),
    );

    await act(async () => {
      fireEvent.keyDown(document.activeElement as HTMLElement, { key: "Escape" });
    });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    // Radix FocusScope restores focus in a setTimeout(0) after unmount.
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  });

  it("shows how many ice creams wait beside Member, in words for screen readers", async () => {
    render(<SiteHeader brandName="XenoPhobiA" cta={null} memberIceCreams={3} />);

    const nav = screen.getByRole("navigation", { name: "主要導覽" });
    const member = within(nav).getByRole("link", { name: /^Member/ });
    expect(member).toHaveTextContent("Member3（3 件待處理）");
    expect(within(member).getByText("3")).toHaveAttribute("aria-hidden", "true");
    // The count sits outside the underlined label.
    expect(member.querySelector(".link-underline")).toHaveTextContent(/^Member$/);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Menu" }));
    });
    expect(within(screen.getByRole("dialog")).getByRole("link", { name: /^Member/ })).toHaveTextContent(
      "（3 件待處理）",
    );
  });

  it("shows no count when nothing is waiting", () => {
    render(<SiteHeader brandName="XenoPhobiA" cta={null} memberIceCreams={0} />);

    const nav = screen.getByRole("navigation", { name: "主要導覽" });
    expect(within(nav).getByRole("link", { name: "Member" })).toHaveTextContent(/^Member$/);
  });

  it("sets the mobile menu's links in H2, sub-items too, and lets a tall menu scroll inside", async () => {
    render(<SiteHeader brandName="XenoPhobiA" cta={null} />);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Menu" }));
    });
    const dialog = screen.getByRole("dialog");
    for (const name of ["Counter-Strike 2", "Party", "Legends", "About", "Shop"]) {
      const link = within(dialog).getByRole("link", { name });
      expect(link).toHaveClass("text-h2");
      expect(link).not.toHaveClass("text-h1");
    }
    expect(dialog).toHaveClass("overflow-y-auto");
    // Sheet's own data-[side=top]:h-auto beats a plain h-dvh, so the height must use the same variant
    // (cn() then drops h-auto); otherwise the panel grows past the screen and cannot scroll.
    expect(dialog).toHaveClass("data-[side=top]:h-dvh");
    expect(dialog).not.toHaveClass("data-[side=top]:h-auto");
  });

  it("closes the mobile menu when a link is chosen", async () => {
    render(<SiteHeader brandName="XenoPhobiA" cta={null} />);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Menu" }));
    });
    const dialog = screen.getByRole("dialog");
    await act(async () => {
      fireEvent.click(within(dialog).getByRole("link", { name: "About" }));
    });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows the notification bell only with a summary", () => {
    const { rerender } = render(<SiteHeader brandName="XenoPhobiA" cta={null} />);
    expect(screen.queryByRole("button", { name: /^通知/ })).not.toBeInTheDocument();
    rerender(
      <SiteHeader
        brandName="XenoPhobiA"
        cta={null}
        notifications={{ unread: { total: 3, match: 3, social: 0, news: 0 }, latest: [] }}
      />,
    );
    expect(screen.getByRole("button", { name: "通知 （3 則未讀通知）" })).toBeInTheDocument();
  });

  it("shows the member badge instead of the Member link, and the Member link for visitors", () => {
    const badge = {
      points: 1234,
      avatar: {
        canvas: { size: 1024, face: { x: 312, y: 112, size: 400 } },
        layers: [{ slot: "base", imageUrl: "/media/images/face.png" }],
      },
    };
    mockPathname.mockReturnValue("/member");
    const { rerender } = render(<SiteHeader brandName="XenoPhobiA" cta={null} memberIceCreams={2} badge={badge} />);
    const nav = screen.getByRole("navigation", { name: "主要導覽" });
    expect(within(nav).queryByRole("link", { name: /^Member/ })).not.toBeInTheDocument();
    const link = screen.getByRole("link", { name: /^會員專區，\s*1,234 點\s*（2 件待處理）$/ });
    expect(link).toHaveAttribute("href", "/member");
    expect(link).toHaveAttribute("aria-current", "page");
    const avatar = link.querySelector('[data-avatar="face"]') as HTMLElement;
    expect(avatar).toHaveAttribute("aria-hidden", "true");
    expect(avatar.querySelectorAll("img")).toHaveLength(1);
    // The full-screen menu keeps its Member link.
    expect(screen.getByRole("button", { name: "Menu" })).toBeInTheDocument();

    mockPathname.mockReturnValue("/party");
    rerender(<SiteHeader brandName="XenoPhobiA" cta={null} badge={badge} />);
    expect(screen.getByRole("link", { name: /^會員專區，\s*1,234 點$/ })).not.toHaveAttribute("aria-current");

    rerender(<SiteHeader brandName="XenoPhobiA" cta={null} />);
    expect(screen.queryByRole("link", { name: /會員專區/ })).not.toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Member" })).toHaveAttribute("href", "/member");
  });

  it("shows the composed face thumbnail on the badge when the backend sends one", () => {
    const badge = {
      points: 5,
      avatar: {
        canvas: { size: 1024, face: { x: 312, y: 112, size: 400 } },
        layers: [{ slot: "base", imageUrl: "/media/images/face.png" }],
        faceUrl: "/api/avatar-thumbs/0123456789abcdef0123456789abcdef.webp",
      },
    };
    render(<SiteHeader brandName="XenoPhobiA" cta={null} badge={badge} />);
    const link = screen.getByRole("link", { name: /^會員專區，\s*5 點$/ });
    const thumb = link.querySelector("[data-face-thumb]") as HTMLImageElement;
    expect(thumb.getAttribute("src")).toMatch(/\/api\/avatar-thumbs\/0123456789abcdef0123456789abcdef\.webp$/);
    expect(thumb).toHaveAttribute("loading", "eager");
    expect(thumb.closest("[aria-hidden='true']")).not.toBeNull();
    expect(link.querySelector('[data-avatar="face"]')).toBeNull();
  });
});
