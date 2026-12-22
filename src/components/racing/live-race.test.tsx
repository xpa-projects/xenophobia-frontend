import { render, screen, within } from "@testing-library/react";
import type { RaceLiveLine, RaceLiveView } from "@/types/race-event";
import { LiveRaceSection } from "./live-race";

const line = (over: Partial<RaceLiveLine>): RaceLiveLine => ({
  member: true,
  memberTitle: null,
  frame: null,
  helmet: null,
  helmetName: null,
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
            line({ position: 3, name: "非會員車手", member: false, laps: 6, gap: "+1 圈", status: "finished" }),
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
    expect(screen.getByRole("status")).toHaveTextContent("即時資料中斷");
  });
});
