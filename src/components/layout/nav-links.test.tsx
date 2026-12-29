import { render, screen, within } from "@testing-library/react";
import { NavLinks } from "./nav-links";
import { flatNavLinks } from "./nav-items";

jest.mock("next/navigation", () => ({ usePathname: () => "/about" }));

describe("NavLinks as headings (the full-screen menu)", () => {
  it("lists a group under its heading, with nothing to open", () => {
    render(<NavLinks groups="heading" newsUnread={1} />);

    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getAllByRole("link").map((a) => a.textContent?.replace(/（.*）|(?<=News)\d+/g, ""))).toEqual([
      "Counter-Strike 2",
      "Assetto Corsa",
      "Party",
      "Legends",
      "Clips",
      "Wall",
      "News",
      "Guide",
      "About",
      "Shop",
      "Member",
    ]);
    const heading = screen.getByText("Community");
    expect(heading).toHaveAttribute("lang", "en");
    expect(heading.closest("a")).toBeNull();
    const group = heading.closest("li") as HTMLElement;
    expect(within(group).getByRole("link", { name: "About" })).toHaveAttribute("aria-current", "page");
    expect(within(group).getByRole("link", { name: /News/ })).toHaveTextContent("（1 則未讀）");

    const games = screen.getByText("Games");
    expect(games.closest("a")).toBeNull();
    expect(within(games.closest("li") as HTMLElement).getByRole("link", { name: "Counter-Strike 2" })).toHaveAttribute(
      "href",
      "/matches",
    );
  });
});

describe("NavLinks icons in the full-screen menu", () => {
  it("puts a decorative icon before both group headings and every link", () => {
    render(<NavLinks groups="heading" />);

    for (const name of ["Games", "Community"]) {
      const label = screen.getByText(name);
      expect(label.parentElement?.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    }
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(11);
    for (const link of links) {
      expect(link.firstElementChild?.tagName.toLowerCase()).toBe("svg");
      expect(link.firstElementChild).toHaveAttribute("aria-hidden", "true");
    }
  });
});

describe("flatNavLinks", () => {
  it("opens the groups up in order", () => {
    expect(flatNavLinks().map((item) => item.href)).toEqual([
      "/matches",
      "/games/assetto-corsa",
      "/party",
      "/legends",
      "/clips",
      "/wall",
      "/news",
      "/guide",
      "/about",
      "/shop",
      "/member",
    ]);
  });
});
