import { render, screen, within } from "@testing-library/react";
import { MobileTabBar } from "./mobile-tab-bar";

let pathname = "/party";
jest.mock("next/navigation", () => ({ usePathname: () => pathname }));

function tabs() {
  const nav = screen.getByRole("navigation", { name: "快捷導覽" });
  return within(nav)
    .getAllByRole("listitem")
    .filter((li) => li.parentElement?.parentElement === nav)
    .map((li) => li.querySelector("a, button")!);
}

function menuOf(button: HTMLElement) {
  return document.getElementById(button.getAttribute("popovertarget")!)!;
}

describe("MobileTabBar", () => {
  it("offers Games, Party, Community, Shop and Member in English, without Home, hidden from 768px", () => {
    pathname = "/party";
    render(<MobileTabBar />);
    const nav = screen.getByRole("navigation", { name: "快捷導覽" });
    expect(nav).toHaveClass("md:hidden", "fixed");
    expect(tabs().map((tab) => tab.textContent)).toEqual(["Games", "Party", "Community", "Shop", "Member"]);
    expect(within(nav).queryByRole("link", { name: "Home" })).not.toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Party" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Shop" })).toHaveAttribute("href", "/shop");
    for (const label of within(nav).getAllByText(/^(Games|Party|Community|Shop|Member)$/)) {
      expect(label).toHaveAttribute("lang", "en");
    }
  });

  it("marks no tab on the home page", () => {
    pathname = "/";
    render(<MobileTabBar />);
    for (const tab of tabs()) {
      expect(tab).not.toHaveAttribute("data-current");
      expect(tab).not.toHaveAttribute("aria-current");
    }
  });

  it("opens the games in a popover and marks Games on a game's page", () => {
    pathname = "/games/cs2/queue";
    render(<MobileTabBar />);
    const games = screen.getByRole("button", { name: "Games" });
    expect(games).toHaveAttribute("data-current", "true");
    const menu = menuOf(games);
    expect(menu).toHaveAttribute("popover", "auto");
    const links = within(menu).getAllByRole("link");
    expect(links.map((a) => [a.textContent, a.getAttribute("href")])).toEqual([
      ["Counter-Strike 2", "/matches"],
      ["Assetto Corsa", "/games/assetto-corsa"],
    ]);
    expect(links[0]).toHaveAttribute("aria-current", "page");
  });

  it("opens Community's pages in their own popover and marks Community on one of them", () => {
    pathname = "/guide/checkin";
    render(<MobileTabBar />);
    const community = screen.getByRole("button", { name: "Community" });
    expect(community).toHaveAttribute("data-current", "true");
    expect(screen.getByRole("button", { name: "Games" })).not.toHaveAttribute("data-current");
    const menu = menuOf(community);
    expect(menu).toHaveAttribute("popover", "auto");
    expect(menu.id).not.toBe(menuOf(screen.getByRole("button", { name: "Games" })).id);
    const links = within(menu).getAllByRole("link");
    expect(links.map((a) => [a.textContent, a.getAttribute("href")])).toEqual([
      ["Legends", "/legends"],
      ["Clips", "/clips"],
      ["Wall", "/wall"],
      ["News", "/news"],
      ["Guide", "/guide"],
      ["About", "/about"],
    ]);
    expect(within(menu).getByRole("link", { name: "Guide" })).toHaveAttribute("aria-current", "page");
    expect(community.style.getPropertyValue("anchor-name")).toBe("--tab-bar-nav-community");
    expect(menu.style.getPropertyValue("position-anchor")).toBe("--tab-bar-nav-community");
  });

  it("shows unread news beside Community and News", () => {
    pathname = "/party";
    render(<MobileTabBar newsUnread={2} />);
    const community = screen.getByRole("button", { name: /Community/ });
    expect(community).toHaveTextContent("（2 則未讀）");
    expect(within(menuOf(community)).getByRole("link", { name: /News/ })).toHaveTextContent("（2 則未讀）");
  });

  it("shows the member's waiting ice creams beside Member", () => {
    pathname = "/";
    render(<MobileTabBar memberIceCreams={2} />);
    expect(screen.getByRole("link", { name: /Member/ })).toHaveTextContent("（2 件待處理）");
  });
});
