import { render, screen, within } from "@testing-library/react";
import { LegendRows } from "./legend-board";
import { LegendLeaders } from "./legend-leaders";
import type { LegendEntry } from "@/types/legends";
import type { PlayerIdentityView } from "@/types/identity";
import { removePlayerCards } from "@/test-fixtures/player-cards";

const identity = (nickname: string, extra: Partial<PlayerIdentityView> = {}): PlayerIdentityView => ({
  kind: "member",
  nickname,
  faceUrl: `/api/avatar-thumbs/${"a".repeat(32)}.webp`,
  memberTitle: null,
  frame: null,
  cardRef: "c",
  ...extra,
});
const flame = { template: "frame.flame", params: { mainColor: "#ff5a1f", position: "all" }, imageUrl: null };
const title = { template: "title.basic", params: { text: "派對常客", color: "#ffffff" }, imageUrl: null };

const entries: LegendEntry[] = [
  { rank: 4, nickname: "阿明", identity: identity("阿明", { frame: flame, memberTitle: title }), value: 9 },
  { rank: 5, nickname: "小華", identity: identity("小華"), value: 8 },
];

describe("LegendRows (spec player-identity-display 社群名單的身分單元)", () => {
  it("draws each member as an M identity, frames whole, the same room for every row", () => {
    const { container } = render(<LegendRows label="派對常客" unit="次" entries={entries} />);
    removePlayerCards();
    const units = [...container.querySelectorAll("[data-identity='M']")];
    expect(units).toHaveLength(2);
    expect(units[0]).toHaveAttribute("data-frame", "frame.flame");
    expect(units[1]).not.toHaveAttribute("data-frame");
    for (const unit of units) expect(unit.className).toContain("my-3");
    expect(container.querySelectorAll("[data-face-thumb]")).toHaveLength(2);
    const [first] = within(screen.getByRole("list", { name: "派對常客" })).getAllByRole("listitem");
    expect(first).toHaveTextContent("第 4 名");
    expect(first).toHaveTextContent("派對常客");
    expect(first).toHaveTextContent("9 次");
  });

  it("still draws a row from an older backend without identities", () => {
    render(<LegendRows label="派對常客" unit="次" entries={[{ rank: 1, nickname: "舊資料", value: 3 }]} />);
    expect(screen.getByText("舊資料")).toBeInTheDocument();
  });
});

describe("LegendLeaders", () => {
  it("lists every first place as an identity under the value", () => {
    const { container } = render(
      <LegendLeaders
        boards={[
          {
            code: "party-attendance",
            title: "派對常客",
            metric: "參加活動次數",
            unit: "次",
            countsTowardOverall: true,
            entries: [
              { rank: 1, nickname: "阿明", identity: identity("阿明", { frame: flame }), value: 9 },
              { rank: 1, nickname: "小華", identity: identity("小華"), value: 9 },
            ],
          },
        ]}
      />,
    );
    expect(container.querySelectorAll("[data-identity='M']")).toHaveLength(2);
    expect(container.querySelector("[data-frame='frame.flame']")).not.toBeNull();
    expect(screen.getByRole("link")).toHaveTextContent("9 次");
  });
});
