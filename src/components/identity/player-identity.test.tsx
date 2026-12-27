import { fireEvent, render, screen } from "@testing-library/react";
import { frameProps } from "@/components/cosmetics/frame";
import { FaceThumb } from "@/components/identity/face-thumb";
import { PlayerIdentity } from "@/components/identity/player-identity";
import type { CosmeticLook, CosmeticParams } from "@/types/cosmetic";
import type { PlayerIdentityView } from "@/types/identity";
import { removePlayerCards } from "@/test-fixtures/player-cards";

const look = (template: string, params: CosmeticParams): CosmeticLook => ({ template, params, imageUrl: null });
const title = look("title.basic", { text: "戰場支配者", color: "#ffffff" });
const flame = look("frame.flame", { mainColor: "#ff5a1f", position: "all" });

const member = (extra: Partial<PlayerIdentityView> = {}): PlayerIdentityView => ({
  kind: "member",
  nickname: "阿明",
  faceUrl: "/api/avatar-thumbs/0123456789abcdef0123456789abcdef.webp",
  memberTitle: title,
  frame: flame,
  cardRef: "card",
  ...extra,
});

const unit = (container: HTMLElement) => container.querySelector("[data-identity]") as HTMLElement;

describe("PlayerIdentity (spec player-identity-display)", () => {
  it("hides the avatar from assistive tech and gives the nickname as text", () => {
    const { container } = render(<PlayerIdentity identity={member()} density="M" setting="community" />);
    removePlayerCards();
    expect(screen.getByText("阿明")).toBeInTheDocument();
    expect(container.querySelector("[data-face-thumb]")?.closest("[aria-hidden='true']")).not.toBeNull();
    expect(container.querySelector("[data-face-thumb]")).toHaveAttribute("alt", "");
  });

  it("draws the title and the whole frame on an M roster row", () => {
    const { container } = render(<PlayerIdentity identity={member()} density="M" setting="community" />);
    removePlayerCards();
    expect(screen.getByText("戰場支配者")).toBeInTheDocument();
    expect(unit(container)).toHaveAttribute("data-frame", "frame.flame");
    expect(unit(container).className).toContain("frame-flame");
  });

  it("keeps the title and frame on Assetto Corsa S rows", () => {
    const { container } = render(<PlayerIdentity identity={member()} density="S" setting="ac-dense" />);
    removePlayerCards();
    expect(screen.getByText("戰場支配者")).toBeInTheDocument();
    expect(unit(container)).toHaveAttribute("data-frame", "frame.flame");
  });

  it("draws no title and no frame at all on the CS2 scoreboard or in a mention", () => {
    for (const [density, setting] of [
      ["S", "cs2-table"],
      ["XS", "inline"],
    ] as const) {
      const { container, unmount } = render(<PlayerIdentity identity={member()} density={density} setting={setting} />);
      removePlayerCards();
      expect(screen.queryByText("戰場支配者")).toBeNull();
      expect(container.querySelector("[data-frame]")).toBeNull();
      expect(container.innerHTML).not.toContain("frame-");
      unmount();
    }
  });

  it("keeps the same room around every row that may show a frame, worn or not", () => {
    const worn = render(<PlayerIdentity identity={member()} density="M" setting="community" />);
    const bare = render(<PlayerIdentity identity={member({ frame: null })} density="M" setting="community" />);
    expect(unit(worn.container).className).toContain("my-3");
    expect(unit(bare.container).className).toContain("my-3");
    const line = render(
      <PlayerIdentity
        identity={member({ frame: look("frame.line", { mainColor: "#e63946" }) })}
        density="M"
        setting="community"
      />,
    );
    expect(unit(line.container).className).toContain("my-3");
    expect(unit(line.container).className).not.toContain("my-1");
  });

  it("draws ten different moving frames with their own classes, none replaced", () => {
    const frames = [
      look("frame.pulse", { mainColor: "#e63946", speed: "slow" }),
      look("frame.pulse", { mainColor: "#2a9d8f", speed: "medium" }),
      look("frame.corners", { mainColor: "#e63946", ornament: "snowflake" }),
      look("frame.flame", { mainColor: "#ff5a1f", position: "bottom", intensity: "high" }),
      look("frame.flame", { mainColor: "#ff5a1f", position: "corners" }),
      look("frame.defuse", { progressColor: "#00e5ff", cancelColor: "#ffb020", successColor: "#38d996" }),
      look("frame.countdown", { warningColor: "#ff3b30", burstColor: "#ffffff" }),
      look("frame.orbit", { trailColor: "#00e5ff", count: "1" }),
      look("frame.orbit", { trailColor: "#ffd60a", count: "4", direction: "counterclockwise" }),
      look("frame.line", { mainColor: "#e63946", glow: true }),
    ];
    for (const frame of frames) {
      const { container, unmount } = render(
        <PlayerIdentity identity={member({ frame })} density="M" setting="community" />,
      );
      const expected = frameProps(frame);
      expect(unit(container)).toHaveAttribute("data-frame", frame.template);
      for (const name of (expected.className ?? "").split(" ").filter(Boolean)) {
        expect(unit(container).className).toContain(name);
      }
      unmount();
    }
  });

  it("puts trailing values and states above the frame", () => {
    render(
      <PlayerIdentity
        identity={member()}
        density="M"
        setting="community"
        trailing={<button type="button">移出</button>}
        below={<span>隊長</span>}
      />,
    );
    expect(screen.getByRole("button", { name: "移出" }).parentElement?.className).toContain("z-10");
    expect(screen.getByText("隊長")).toBeInTheDocument();
  });

  it("shows ice creams only on community M rows", () => {
    const showcase = <span>冰炫風展示</span>;
    const room = render(<PlayerIdentity identity={member()} density="M" setting="community" showcase={showcase} />);
    expect(room.getByText("冰炫風展示")).toBeInTheDocument();
    room.unmount();
    render(<PlayerIdentity identity={member()} density="S" setting="ac-dense" showcase={showcase} />);
    expect(screen.queryByText("冰炫風展示")).toBeNull();
  });

  it("marks a Steam guest and a non-member driver in words, with the person outline", () => {
    const guest: PlayerIdentityView = {
      kind: "guest",
      nickname: "路人",
      faceUrl: null,
      memberTitle: null,
      frame: null,
      cardRef: null,
    };
    const { container } = render(<PlayerIdentity identity={guest} density="M" setting="community" />);
    expect(screen.getByText("訪客")).toBeInTheDocument();
    expect(container.querySelector("[data-face-fallback]")).not.toBeNull();
    const driver = { ...guest, kind: "nonmember" as const, nickname: "非會員車手" };
    render(<PlayerIdentity identity={driver} density="S" setting="ac-dense" />);
    expect(screen.getAllByText("非會員車手")).toHaveLength(1);
  });

  it("keeps an XS mention on one line", () => {
    const { container } = render(<PlayerIdentity identity={member()} density="XS" setting="inline" />);
    expect(unit(container).tagName).toBe("SPAN");
    expect(unit(container).className).toContain("whitespace-nowrap");
  });
});

describe("FaceThumb", () => {
  it("swaps a thumbnail that fails to load for the person outline", () => {
    const { container } = render(<FaceThumb src="/api/avatar-thumbs/x.webp" size={44} />);
    fireEvent.error(container.querySelector("img")!);
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("[data-face-fallback]")).not.toBeNull();
  });

  it("shows the outline without a thumbnail", () => {
    const { container } = render(<FaceThumb src={null} size={20} />);
    expect(container.querySelector("[data-face-fallback]")).not.toBeNull();
  });

  it("links the nickname when given a page, the only link in the unit", () => {
    render(<PlayerIdentity identity={member()} density="M" setting="community" href="/member/friends/x" />);
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "阿明" })).toHaveAttribute("href", "/member/friends/x");
  });

  it("names a party's non-member in the list's own words, once", () => {
    const guest: PlayerIdentityView = {
      kind: "nonmember",
      nickname: "小胖",
      faceUrl: null,
      memberTitle: null,
      frame: null,
      cardRef: null,
    };
    render(<PlayerIdentity identity={guest} density="M" setting="community" kindLabel="非會員" />);
    expect(screen.getAllByText("非會員")).toHaveLength(1);
    expect(screen.queryByText("非會員車手")).not.toBeInTheDocument();
  });

  it("never labels a member, whatever label the list passes", () => {
    render(<PlayerIdentity identity={member()} density="M" setting="community" kindLabel="非會員" />);
    expect(screen.queryByText("非會員")).not.toBeInTheDocument();
  });
});
