import { render, screen, within } from "@testing-library/react";
import RaceChampionshipsPage from "./page";
import RaceChampionshipPage from "./[id]/page";
import { fetchMemberProfile } from "@/lib/member-session";
import { fetchRaceChampionship, fetchRaceChampionships } from "@/lib/public-content-client";
import type { RaceChampionshipDetail } from "@/types/race-championship";
import { removePlayerCards } from "@/test-fixtures/player-cards";

const NOT_FOUND = new Error("NEXT_NOT_FOUND");
jest.mock("next/navigation", () => ({
  notFound: () => {
    throw NOT_FOUND;
  },
}));
jest.mock("@/lib/member-session", () => ({ fetchMemberProfile: jest.fn() }));
jest.mock("@/lib/public-content-client", () => ({
  fetchRaceChampionships: jest.fn(),
  fetchRaceChampionship: jest.fn(),
}));

const detail: RaceChampionshipDetail = {
  id: "c1",
  title: "2026 冬季 GT3 盃",
  description: "每週五晚上。",
  endedAt: null,
  rounds: [
    {
      round: 1,
      eventId: "e15",
      code: "R15",
      title: "開幕戰",
      trackName: "Spa",
      startsAt: "2026-11-28T12:00:00.000Z",
      status: "finished",
    },
    {
      round: 2,
      eventId: "e16",
      code: "R16",
      title: "第二戰",
      trackName: "Monza",
      startsAt: null,
      status: "registering",
    },
  ],
  standings: [
    {
      place: 1,
      nickname: "阿明",
      total: 28.5,
      perRound: [28.5, null],
      member: true,
      memberTitle: null,
      frame: { template: "frame.line", params: { mainColor: "#00e5ff", borderStyle: "solid" }, imageUrl: null },
      helmet: { template: "helmet.pattern", params: { lineColor: "#f4f4f5", pattern: "checker" }, imageUrl: null },
      identity: {
        kind: "member",
        nickname: "阿明",
        faceUrl: "/api/avatar-thumbs/0123456789abcdef0123456789abcdef.webp",
        memberTitle: null,
        frame: null,
        cardRef: "c",
      },
    },
    { place: 2, nickname: "小華", total: 12, perRound: [12, null] },
  ],
};

beforeEach(() => {
  jest.clearAllMocks();
  (fetchMemberProfile as jest.Mock).mockResolvedValue(null);
});

describe("/games/assetto-corsa/championships", () => {
  it("lists championships with their leader, or says there are none", async () => {
    (fetchRaceChampionships as jest.Mock).mockResolvedValue([
      {
        id: "c1",
        title: "2026 冬季 GT3 盃",
        roundCount: 2,
        finishedCount: 1,
        leader: { nickname: "阿明", total: 28.5 },
        createdAt: "2026-11-01T00:00:00.000Z",
      },
    ]);
    const { unmount } = render(await RaceChampionshipsPage());
    expect(screen.getByRole("link", { name: "2026 冬季 GT3 盃" })).toHaveAttribute(
      "href",
      "/games/assetto-corsa/championships/c1",
    );
    expect(screen.getByText("目前領先：阿明（28.5 分）")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "盃賽" })).toHaveAttribute("aria-current", "page");
    unmount();
    (fetchRaceChampionships as jest.Mock).mockResolvedValue([]);
    render(await RaceChampionshipsPage());
    expect(screen.getByText("目前還沒有盃賽。")).toBeInTheDocument();
  });
});

describe("/games/assetto-corsa/championships/[id]", () => {
  const page = () => RaceChampionshipPage({ params: Promise.resolve({ id: "c1" }) });

  it("shows the standings as driver rows with looks, then the round points as a scrollable table without them", async () => {
    (fetchRaceChampionship as jest.Mock).mockResolvedValue(detail);
    render(await page());
    expect(screen.getByRole("link", { name: "R15 開幕戰" })).toHaveAttribute("href", "/games/assetto-corsa/events/e15");
    expect(screen.getByText("每週五晚上。")).toBeInTheDocument();
    removePlayerCards();
    const standings = within(screen.getByRole("list", { name: "車手排名" })).getAllByRole("listitem");
    expect(standings[0]).toHaveTextContent("名次 1阿明總積分 28.5");
    expect(standings[0]).toHaveAttribute("data-frame", "frame.line");
    expect(standings[0].querySelector("[data-driver-face] [data-face-thumb]")).not.toBeNull();
    expect(standings[1].querySelector("[data-driver-face] [data-face-fallback]")).not.toBeNull();
    expect(screen.queryByRole("button", { name: /的頭盔$/ })).not.toBeInTheDocument();
    expect(standings[0].querySelector("[data-driver-place] svg")).not.toBeNull();
    const region = screen.getByRole("region", { name: "各站積分表" });
    expect(region.querySelector("[data-face-thumb], [data-frame]")).toBeNull();
    expect(region).toHaveClass("relative", "overflow-x-auto");
    const rows = within(region).getAllByRole("row");
    expect(within(rows[1]).getByRole("rowheader")).toHaveTextContent("阿明");
    expect(rows[1]).toHaveTextContent("28.5");
    expect(within(rows[1]).getByRole("rowheader")).toHaveClass("sticky");
    expect(within(rows[1]).getAllByText("沒有積分")).toHaveLength(1);
    expect(within(rows[0]).getByText("（R16）")).toHaveClass("sr-only");
  });

  it("marks an ended championship with its date", async () => {
    (fetchRaceChampionship as jest.Mock).mockResolvedValue({ ...detail, endedAt: "2026-12-20T12:00:00.000Z" });
    render(await page());
    expect(screen.getByText(/已結束（2026-12-20）/)).toBeInTheDocument();
  });

  it("says there are no points yet, and is a real 404 when unknown", async () => {
    (fetchRaceChampionship as jest.Mock).mockResolvedValue({ ...detail, standings: [] });
    render(await page());
    expect(screen.getByText("還沒有積分。完賽的正賽才會計分。")).toBeInTheDocument();
    (fetchRaceChampionship as jest.Mock).mockResolvedValue(null);
    await expect(page()).rejects.toBe(NOT_FOUND);
  });
});

describe("the guide hint (spec member-guides 賽車頁面指向使用手冊)", () => {
  it("points at 「賽車盃賽與排行」 in the guide, published or not", async () => {
    (fetchRaceChampionships as jest.Mock).mockResolvedValue([]);
    render(await RaceChampionshipsPage());
    const button = screen.getByRole("button", { name: "「賽車盃賽」說明" });
    const dialog = document.getElementById(button.getAttribute("popovertarget") ?? "") as HTMLElement;
    expect(dialog).toHaveTextContent("使用手冊的「賽車盃賽與排行」");
    expect(dialog).toHaveTextContent("積分");
    expect(within(dialog).getByRole("link", { name: "前往使用手冊" })).toHaveAttribute("href", "/guide");
  });
});
