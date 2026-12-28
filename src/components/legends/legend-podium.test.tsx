import { render, screen, within } from "@testing-library/react";
import { LegendPodium } from "./legend-podium";
import { identity } from "@/test-fixtures/identity";

const entries = [
  { rank: 1, nickname: "阿明", identity: identity("阿明"), points: 29 },
  { rank: 2, nickname: "小華", identity: identity("小華"), points: 18 },
  { rank: 3, nickname: "小美", identity: identity("小美"), points: 12 },
];

const stepOf = (name: string) => screen.getByText(name).closest("li") as HTMLElement;

describe("LegendPodium", () => {
  it("lists places in order but lays them out 2-1-3 with gold, silver and bronze trophies, large to small", () => {
    render(<LegendPodium title="傳奇總榜" entries={entries} />);

    const steps = within(screen.getByRole("list", { name: "傳奇總榜前三名" })).getAllByRole("listitem");
    expect(steps.map((step) => step.textContent)).toEqual([
      "第 1 名阿明29 PTS01",
      "第 2 名小華18 PTS02",
      "第 3 名小美12 PTS03",
    ]);
    expect(stepOf("小華")).toHaveClass("col-start-1");
    expect(stepOf("阿明")).toHaveClass("col-start-2");
    expect(stepOf("小美")).toHaveClass("col-start-3");

    // The trophy sits in the pedestal beside the place, the avatar leads the step.
    const trophy = (name: string) => stepOf(name).querySelector(".podium-pedestal .lucide-trophy") as SVGElement;
    expect(trophy("阿明")).toHaveClass("text-gold", "size-7");
    expect(trophy("小華")).toHaveClass("text-silver", "size-6");
    expect(trophy("小美")).toHaveClass("text-bronze", "size-5");
    expect(trophy("阿明")).toHaveAttribute("aria-hidden", "true");
  });

  it("pops the trophies up in place order", () => {
    render(<LegendPodium title="傳奇總榜" entries={entries} />);

    expect(stepOf("阿明").style.getPropertyValue("--pop-order")).toBe("0");
    expect(stepOf("小華").style.getPropertyValue("--pop-order")).toBe("1");
    expect(stepOf("小美").style.getPropertyValue("--pop-order")).toBe("2");
  });

  it("puts tied members on one step and leaves the skipped place empty", () => {
    render(
      <LegendPodium
        title="傳奇總榜"
        entries={[
          { rank: 1, nickname: "阿明", identity: identity("阿明"), points: 20 },
          { rank: 1, nickname: "小華", identity: identity("小華"), points: 20 },
          { rank: 3, nickname: "小美", identity: identity("小美"), points: 12 },
        ]}
      />,
    );

    const steps = within(screen.getByRole("list", { name: "傳奇總榜前三名" })).getAllByRole("listitem");
    expect(steps.map((step) => step.textContent)).toEqual(["第 1 名阿明、小華20 PTS01", "第 3 名小美12 PTS03"]);
    expect(steps[1]).toHaveClass("col-start-3");
  });
});

describe("LegendPodium titles", () => {
  it("shows a member's equipped title under their nickname", () => {
    render(
      <LegendPodium
        title="傳奇總榜"
        entries={[
          {
            rank: 1,
            nickname: "阿明",
            identity: identity("阿明", {
              memberTitle: {
                template: "title.basic",
                params: { text: "派對常客", textColor: "#ffd166" },
                imageUrl: null,
              },
            }),
            points: 29,
          },
          { rank: 2, nickname: "小華", identity: identity("小華"), points: 18 },
        ]}
      />,
    );
    expect(stepOf("阿明")).toHaveTextContent("稱號：派對常客");
    expect(stepOf("小華")).not.toHaveTextContent("稱號");
  });
});

describe("LegendPodium avatars (spec player-identity-display 頒獎台的整個頭像)", () => {
  const avatar = {
    canvas: { size: 1024, face: { x: 256, y: 192, size: 448 } },
    layers: [{ slot: "base" as const, imageUrl: "/media/images/base.png" }],
    helmet: null,
  };
  const frame = { template: "frame.pulse", params: { mainColor: "#ff0000", speed: "slow" }, imageUrl: null };
  const identity = (nickname: string) => ({
    kind: "member" as const,
    nickname,
    faceUrl: null,
    memberTitle: null,
    frame: nickname === "阿明" ? frame : null,
    cardRef: null,
  });
  const dressed = entries.map((entry) => ({ ...entry, identity: identity(entry.nickname), avatar }));

  it("draws each place's whole avatar and frame, the trophy and pedestal outside the frame", () => {
    render(<LegendPodium title="傳奇總榜" entries={dressed} />);
    const first = stepOf("阿明");
    expect(first.querySelector("[data-avatar='full'] img")).toHaveAttribute("src", expect.stringContaining("base.png"));
    const unit = first.querySelector("[data-identity='L']") as HTMLElement;
    expect(unit).toHaveAttribute("data-frame", "frame.pulse");
    expect(unit.querySelector(".lucide-trophy")).toBeNull();
    expect(unit.querySelector(".podium-pedestal")).toBeNull();
    // Stacked and centred, the title tag only as wide as its text.
    expect(unit).toHaveClass("flex-col", "text-center");
    expect(unit.querySelector("div")).toHaveClass("items-center");
    expect(first.querySelector("[data-ice-showcase]")).toBeNull();
  });

  it("shrinks the 2nd and 3rd places' avatars on phones, not the 1st", () => {
    render(<LegendPodium title="傳奇總榜" entries={dressed} />);
    const box = (name: string) => stepOf(name).querySelector("[data-avatar]") as HTMLElement;
    expect(box("阿明").className).not.toContain("max-sm:size-18");
    expect(box("小華").className).toContain("max-sm:size-18");
    expect(box("小美").className).toContain("max-sm:size-18");
  });

  it("shows the outline for an older backend's entry without an avatar", () => {
    render(<LegendPodium title="傳奇總榜" entries={entries} />);
    expect(stepOf("阿明").querySelector(".lucide-user-round")).not.toBeNull();
  });
});
