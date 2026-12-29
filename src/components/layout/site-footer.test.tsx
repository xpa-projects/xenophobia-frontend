jest.mock("@/app/cosmetic-motion-actions", () => ({ toggleCosmeticMotionAction: jest.fn() }));

import { render, screen, within } from "@testing-library/react";
import type { AboutContent } from "@/types/about";

/** Matches a link by its text: jsdom spaces the name around the `<wbr>` contact values carry, browsers do not. */
const textIs = (text: string) => (_: string, element: Element) => element.textContent === text;
import { SiteFooter } from "./site-footer";

const about = (
  contactInfo: AboutContent["contactInfo"],
  socialLinks: AboutContent["socialLinks"] = [],
): AboutContent => ({
  teamProfile: {
    name: "XenoPhobiA",
    introduction: "",
    mission: "",
    tagline: "",
    brandStatement: "",
    foundedYear: null,
    primaryCtaLabel: "",
    primaryCtaUrl: "",
    secondaryCtaLabel: "",
    secondaryCtaUrl: "",
  },
  milestones: [],
  contactInfo,
  highlights: [],
  games: [],
  roadmap: [],
  socialLinks,
  stats: { members: 0 },
});

describe("SiteFooter", () => {
  it("lists Home, Counter-Strike 2, Assetto Corsa, Party, Legends, Clips, Wall, News, Guide, About, Shop and Member in English, marked as English", () => {
    render(<SiteFooter brandName="XenoPhobiA" version="0.1.0" about={about([])} />);

    const links = within(screen.getByRole("navigation", { name: "Index" })).getAllByRole("link");
    expect(links.map((a) => [a.textContent, a.getAttribute("href"), a.getAttribute("lang")])).toEqual([
      ["Home", "/", "en"],
      ["Counter-Strike 2", "/matches", "en"],
      ["Assetto Corsa", "/games/assetto-corsa", "en"],
      ["Party", "/party", "en"],
      ["Legends", "/legends", "en"],
      ["Clips", "/clips", "en"],
      ["Wall", "/wall", "en"],
      ["News", "/news", "en"],
      ["Guide", "/guide", "en"],
      ["About", "/about", "en"],
      ["Shop", "/shop", "en"],
      ["Member", "/member", "en"],
    ]);
  });

  it("shows a placeholder when there are no social links", () => {
    const { container } = render(
      <SiteFooter
        brandName="XenoPhobiA"
        version="0.1.0"
        about={about([{ id: "1", label: "Email", type: "email", value: "team@x.team" }])}
      />,
    );

    expect(container.querySelector('[data-placeholder="contact.social"]')).not.toBeNull();
    expect(screen.getByText("待提供：社群連結")).toBeInTheDocument();
    const email = screen.getByRole("link", { name: textIs("team@x.team") });
    expect(email).toHaveAttribute("href", "mailto:team@x.team");
    // It may only wrap after @ and the dot; the text itself stays whole.
    expect(email.querySelectorAll("wbr")).toHaveLength(2);
  });

  it("lists social links in order with the platform icon and name, opening in a new tab", () => {
    const { container } = render(
      <SiteFooter
        brandName="XenoPhobiA"
        version="0.1.0"
        about={about(
          [],
          [
            { id: "s1", platform: "discord", label: "", url: "https://discord.gg/x" },
            { id: "s2", platform: "other", label: "官方部落格", url: "https://blog.x.team" },
          ],
        )}
      />,
    );

    expect(container.querySelector('[data-placeholder="contact.social"]')).toBeNull();
    const links = within(screen.getByRole("region", { name: "Social" })).getAllByRole("link");
    expect(
      links.map((a) => [a.textContent?.replace("（另開新視窗）", "").replace(" ↗", ""), a.getAttribute("href")]),
    ).toEqual([
      ["Discord", "https://discord.gg/x"],
      ["官方部落格", "https://blog.x.team"],
    ]);
    links.forEach((a) => {
      expect(a).toHaveAttribute("rel", "noopener noreferrer");
      expect(a.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    });
    expect(links[0].querySelector('svg[data-platform="discord"]')).not.toBeNull();
  });

  it("shows the build version and the buttons that open the legal dialogs, styled as links", () => {
    render(<SiteFooter brandName="XenoPhobiA" version="0.1.0" about={null} />);
    expect(screen.getByText(/Build 0\.1\.0/)).toBeInTheDocument();

    const privacy = screen.getByRole("button", { name: "隱私權政策" });
    const terms = screen.getByRole("button", { name: "使用條款" });
    expect(privacy).toHaveAttribute("popovertarget", "legal-privacy");
    expect(terms).toHaveAttribute("popovertarget", "legal-terms");
    expect(privacy).toHaveAttribute("type", "button");
    // Text links in the bottom row's mono metadata, not shadcn buttons.
    expect(privacy).toHaveClass("link-underline", "text-ink-secondary");
    expect(privacy.closest("p")).toHaveClass("font-mono", "text-meta");
    expect(privacy).not.toHaveAttribute("data-slot", "button");
    expect(screen.queryByText("待提供：隱私權政策")).not.toBeInTheDocument();
  });

  it("shows the brand name with its uppercase letters in red, and plain text in the copyright", () => {
    const { container } = render(<SiteFooter brandName="XenoPhobiA" version="0.1.0" about={null} />);

    const red = Array.from(container.querySelectorAll(".text-signal")).map((el) => el.textContent);
    // The brand's capitals, then the signal slash between the two legal links.
    expect(red).toEqual(["X", "P", "A", "/"]);
    expect(screen.getByText(/© [0-9]{4} XenoPhobiA/)).toBeInTheDocument();
  });

  it("offers to pause cosmetic animations, or to play them again once paused (spec visual-design-system)", () => {
    const { rerender } = render(<SiteFooter brandName="XenoPhobiA" version="0.1.0" about={null} />);
    const pause = screen.getByRole("button", { name: "暫停外觀動畫" });
    expect(pause.closest("form")?.querySelector('input[name="motion"]')).toHaveValue("paused");
    rerender(<SiteFooter brandName="XenoPhobiA" version="0.1.0" about={null} motionPaused />);
    const play = screen.getByRole("button", { name: "播放外觀動畫" });
    expect(play.closest("form")?.querySelector('input[name="motion"]')).toHaveValue("playing");
  });
});
