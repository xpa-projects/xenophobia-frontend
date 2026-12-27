import { render, screen } from "@testing-library/react";
import { PlayerLineItems } from "./player-line";

describe("PlayerLineItems", () => {
  it("draws an M identity: name over title, captain under it, ice creams beside, the rating last", () => {
    const { container } = render(
      <PlayerLineItems
        player={{
          name: "Dragonfly",
          isCaptain: true,
          memberTitle: { template: "title.basic", params: { text: "手槍俠", textColor: "#ffffff" }, imageUrl: null },
          iceShowcase: [{ id: "i1", serial: 1, cup: null, issuerName: "管理員" }],
          identity: {
            kind: "member",
            nickname: "Dragonfly",
            faceUrl: `/api/avatar-thumbs/${"b".repeat(32)}.webp`,
            memberTitle: { template: "title.basic", params: { text: "手槍俠", textColor: "#ffffff" }, imageUrl: null },
            frame: null,
            cardRef: "c",
          },
        }}
        rating={976}
        below={<span>3 / 1 / 2</span>}
      />,
    );

    const unit = container.querySelector("[data-identity='M']") as HTMLElement;
    expect(unit).toHaveTextContent(/Dragonfly.*手槍俠.*隊長.*3 \/ 1 \/ 2.*976$/);
    expect(unit.querySelector("[data-face-thumb]")).not.toBeNull();
    expect(screen.getByText("976")).toHaveClass("whitespace-nowrap");
    expect(screen.getByRole("button", { name: "冰炫風 #1" })).toBeInTheDocument();
  });

  it("names a Steam guest as 訪客", () => {
    render(
      <PlayerLineItems
        player={{
          name: "路人",
          identity: { kind: "guest", nickname: "路人", faceUrl: null, memberTitle: null, frame: null, cardRef: null },
        }}
      />,
    );
    expect(screen.getByText("訪客")).toBeInTheDocument();
  });

  it("leaves the rating out for visitors", () => {
    render(<PlayerLineItems player={{ name: "訪客甲" }} />);
    expect(screen.getByText("訪客甲").closest("[data-identity]")).not.toHaveTextContent(/\d/);
  });
});
