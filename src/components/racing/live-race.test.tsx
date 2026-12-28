import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import type { RaceLiveLine, RaceLiveView } from "@/types/race-event";
import { identity } from "@/test-fixtures/identity";
import { LiveRaceSection } from "./live-race";

const line = (over: Partial<RaceLiveLine>): RaceLiveLine => ({
  identity: identity(over.name ?? "阿明"),
  position: 1,
  name: "阿明",
  carName: "Mazda MX-5 Cup",
  skinName: null,
  laps: 7,
  gap: "領先",
  lastLapMs: 140_000,
  lastLapCut: false,
  bestLapMs: 139_000,
  fastest: false,
  status: "running",
  ...over,
});

const view = (over: Partial<RaceLiveView> = {}): RaceLiveView => ({
  stale: false,
  waiting: false,
  session: { type: "RACE", label: "正賽・第 8 / 12 圈" },
  standings: [],
  map: {
    viewBox: [1000, 530],
    outline: [
      [30, 30],
      [970, 30],
      [970, 500],
      [30, 500],
    ],
    cars: [
      { position: 2, x: 30, y: 30 },
      { position: 1, x: 970, y: 500 },
    ],
  },
  ...over,
});

describe("LiveRaceSection (spec race-live-timing)", () => {
  it("lists a race's order with the gap, last and best lap and the state in words", () => {
    render(
      <LiveRaceSection
        live={view({
          standings: [
            line({ fastest: true, skinName: "XPA 紅" }),
            line({ position: 2, name: "小華", gap: "+1.2", lastLapCut: true }),
            line({
              position: 3,
              name: "非會員車手",
              identity: identity("非會員車手", { kind: "nonmember" }),
              laps: 6,
              gap: "+1 圈",
              status: "finished",
            }),
            line({ position: 4, name: "小美", gap: "—", status: "disconnected" }),
          ],
        })}
      />,
    );
    const section = screen.getByRole("region", { name: "即時賽況" });
    expect(within(section).getByText("正賽・第 8 / 12 圈")).toBeInTheDocument();
    const rows = within(screen.getByRole("list", { name: "即時排行" })).getAllByRole("listitem");
    expect(rows).toHaveLength(4);
    expect(rows[0]).toHaveTextContent("Mazda MX-5 Cup・XPA 紅");
    expect(rows[0]).toHaveTextContent("領先");
    expect(rows[0]).toHaveTextContent("全場最快");
    expect(rows[1]).toHaveTextContent("+1.2");
    expect(rows[1]).toHaveTextContent("切彎");
    expect(rows[2]).toHaveTextContent("+1 圈");
    expect(rows[2]).toHaveTextContent("已完賽");
    expect(rows[3]).toHaveTextContent("斷線");
    expect(rows[3]).toHaveTextContent("—");
  });

  it("lists practice and qualifying by the best lap, gaps to the millisecond", () => {
    render(
      <LiveRaceSection
        live={view({
          session: { type: "QUALIFY", label: "排位・剩 6 分" },
          standings: [line({}), line({ position: 2, name: "小華", gap: "+0.515", bestLapMs: 139_515 })],
        })}
      />,
    );
    const rows = within(screen.getByRole("list", { name: "即時排行" })).getAllByRole("listitem");
    expect(rows[1]).toHaveTextContent("2:19.515");
    expect(rows[1]).toHaveTextContent("+0.515");
    expect(rows[1]).not.toHaveTextContent("比賽中");
  });

  it("draws the map hidden from assistive tech, a numbered dot per car", () => {
    render(<LiveRaceSection live={view()} />);
    const map = document.querySelector("[data-live-map]")!;
    expect(map).toHaveAttribute("aria-hidden", "true");
    expect(map.getAttribute("viewBox")).toBe("0 0 1000 530");
    expect([...map.querySelectorAll("[data-live-car] text")].map((t) => t.textContent)).toEqual(["2", "1"]);
  });

  it("says when the track has no map yet, while a timed event has only the map", () => {
    render(
      <LiveRaceSection live={view({ standings: null, map: { viewBox: [1000, 1000], outline: null, cars: [] } })} />,
    );
    expect(screen.getByText("這條賽道還沒有地圖，有人跑完一圈沒切彎的圈後就會出現")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "即時排行" })).toBeNull();
  });

  it("says it is waiting, or that the data stopped", () => {
    const { rerender } = render(
      <LiveRaceSection live={{ stale: false, waiting: true, session: null, standings: null, map: null }} />,
    );
    expect(screen.getByText("等待伺服器的即時資料")).toBeInTheDocument();
    rerender(<LiveRaceSection live={view({ stale: true })} />);
    expect(screen.getByText(/即時資料中斷/)).toHaveAttribute("role", "status");
  });
});

describe("LiveRaceSection updates (spec race-live-timing 即時排行的穩定身分與朗讀)", () => {
  const driver = (name: string, position: number, over: Partial<RaceLiveLine> = {}) =>
    line({
      name,
      position,
      lineKey: `k-${name}`,
      identity: {
        kind: "member",
        nickname: name,
        faceUrl: `/api/avatar-thumbs/${name}.webp`,
        memberTitle: null,
        frame: null,
        cardRef: `card-${name}`,
      },
      ...over,
    });
  const race = (names: string[], over: Partial<RaceLiveView> = {}) =>
    view({ updatedAt: "2026-12-28T12:15:42.000Z", standings: names.map((name, i) => driver(name, i + 1)), ...over });
  const names = () =>
    within(screen.getByRole("list", { name: "即時排行" }))
      .getAllByRole("listitem")
      .map((row) => row.getAttribute("data-line-key"));
  const announced = () => document.querySelector("[data-live-announce]")!.textContent!.replace(/\u200b/g, "");

  it("shows when the last snapshot came; the server HTML has no pause button", () => {
    const html = renderToString(<LiveRaceSection live={race(["AKIRA"])} />);
    expect(html).toContain("最後更新 20:15:42");
    expect(html).not.toContain("暫停更新");
    render(<LiveRaceSection live={race(["AKIRA"])} />);
    expect(screen.getByRole("button", { name: "暫停更新" })).toHaveAttribute("aria-pressed", "false");
  });

  it("keeps a driver's row (and face) when the order changes, and says the new leader", () => {
    const { rerender } = render(<LiveRaceSection live={race(["AKIRA", "Rei", "Nova"])} />);
    expect(announced()).toBe("");
    const face = document.querySelector('[data-line-key="k-Rei"] img');
    rerender(<LiveRaceSection live={race(["Rei", "AKIRA", "Nova"])} />);
    expect(names()).toEqual(["k-Rei", "k-AKIRA", "k-Nova"]);
    expect(document.querySelector('[data-line-key="k-Rei"] img')).toBe(face);
    expect(announced()).toBe("Rei 取得領先");
  });

  it("gives focus back to the same driver after a move", () => {
    const { rerender } = render(<LiveRaceSection live={race(["AKIRA", "Rei", "Nova", "Kai"])} />);
    const trigger = screen.getByRole("button", { name: "查看 Kai 的玩家名片" });
    trigger.focus();
    // A moved row loses focus in a browser; jsdom does not move it, so blur it as the browser would.
    trigger.blur();
    rerender(<LiveRaceSection live={race(["AKIRA", "Rei", "Kai", "Nova"])} />);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "查看 Kai 的玩家名片" }));
  });

  it("holds while paused and shows the latest at once on resume, without announcing it", () => {
    const { rerender } = render(<LiveRaceSection live={race(["AKIRA", "Rei"])} />);
    fireEvent.click(screen.getByRole("button", { name: "暫停更新" }));
    expect(screen.getByRole("button", { name: "恢復更新" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("已暫停更新")).toBeInTheDocument();
    rerender(<LiveRaceSection live={race(["Rei", "AKIRA"], { updatedAt: "2026-12-28T12:16:30.000Z" })} />);
    expect(names()).toEqual(["k-AKIRA", "k-Rei"]);
    expect(screen.getByText("最後更新 20:15:42")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "恢復更新" }));
    expect(names()).toEqual(["k-Rei", "k-AKIRA"]);
    expect(screen.getByText("最後更新 20:16:30")).toBeInTheDocument();
    expect(announced()).toBe("");
    expect(screen.queryByText("已暫停更新")).toBeNull();
  });

  it("holds while a player card in the standings is open", () => {
    const { rerender } = render(<LiveRaceSection live={race(["AKIRA", "Rei"])} />);
    const card = document.querySelector('[data-line-key="k-Rei"] [data-player-card]')!;
    const toggle = (newState: string) => {
      const event = new Event("toggle");
      Object.defineProperty(event, "newState", { value: newState });
      act(() => {
        card.dispatchEvent(event);
      });
    };
    toggle("open");
    expect(screen.getByText("名片開著，暫停更新")).toBeInTheDocument();
    rerender(<LiveRaceSection live={race(["Rei", "AKIRA"])} />);
    expect(names()).toEqual(["k-AKIRA", "k-Rei"]);
    toggle("closed");
    expect(names()).toEqual(["k-Rei", "k-AKIRA"]);
    expect(announced()).toBe("");
  });
});
