import { render, screen, within } from "@testing-library/react";
import LapBoardsPage from "./page";
import LapBoardPage from "./[id]/page";
import { fetchMemberProfile } from "@/lib/member-session";
import { fetchRaceTrack, fetchRaceTracks } from "@/lib/public-content-client";
import type { LapBoard } from "@/types/race-leaderboard";
import { removePlayerCards } from "@/test-fixtures/player-cards";

const NOT_FOUND = new Error("NEXT_NOT_FOUND");
jest.mock("next/navigation", () => ({
  notFound: () => {
    throw NOT_FOUND;
  },
}));
jest.mock("@/lib/member-session", () => ({ fetchMemberProfile: jest.fn() }));
jest.mock("@/lib/public-content-client", () => ({ fetchRaceTracks: jest.fn(), fetchRaceTrack: jest.fn() }));

const board: LapBoard = {
  track: { id: "spa", name: "Spa", download: null },
  downloadLocked: false,
  cars: [
    { folder: "ks_mazda_mx5_cup", name: "Mazda MX-5 Cup" },
    { folder: "urd_bayro_gt3_v2", name: "URD Bayro GT3" },
  ],
  filtered: false,
  entries: [
    {
      place: 1,
      nickname: "小華",
      carFolder: "urd_bayro_gt3_v2",
      carName: "URD Bayro GT3",
      lapMs: 138_900,
      lapAt: "2026-12-05T13:10:00.000Z",
      event: { id: "e1", code: "R12", title: "週五 GT3" },
      sessionType: "QUALIFY",
      member: true,
      memberTitle: { template: "title.basic", params: { text: "銀河車神", textColor: "#ffffff" }, imageUrl: null },
      frame: { template: "frame.line", params: { mainColor: "#00e5ff", borderStyle: "solid" }, imageUrl: null },
      helmet: { template: "helmet.pattern", params: { lineColor: "#f4f4f5", pattern: "checker" }, imageUrl: null },
      identity: {
        kind: "member",
        nickname: "小華",
        faceUrl: "/api/avatar-thumbs/0123456789abcdef0123456789abcdef.webp",
        memberTitle: null,
        frame: null,
        cardRef: "c",
      },
    },
    {
      place: 2,
      nickname: "阿明",
      carFolder: "urd_bayro_gt3_v2",
      carName: "URD Bayro GT3",
      lapMs: 139_400,
      lapAt: null,
      event: null,
      sessionType: "RACE",
      member: true,
      memberTitle: null,
      frame: null,
      helmet: null,
    },
  ],
};

const page = (query: Record<string, string> = {}) =>
  LapBoardPage({ params: Promise.resolve({ id: "spa" }), searchParams: Promise.resolve(query) });

beforeEach(() => {
  jest.clearAllMocks();
  (fetchMemberProfile as jest.Mock).mockResolvedValue(null);
});

describe("/games/assetto-corsa/tracks", () => {
  it("lists tracks with their record, or says there are no lap times", async () => {
    (fetchRaceTracks as jest.Mock).mockResolvedValue([
      { id: "spa", name: "Spa", record: { nickname: "小華", lapMs: 138_900, carName: "URD Bayro GT3" }, lineCount: 3 },
    ]);
    const { unmount } = render(await LapBoardsPage());
    expect(screen.getByRole("link", { name: "Spa" })).toHaveAttribute("href", "/games/assetto-corsa/tracks/spa");
    expect(screen.getByText(/紀錄：小華/)).toHaveTextContent("2:18.900");
    expect(screen.getByRole("link", { name: "計時排行" })).toHaveAttribute("aria-current", "page");
    unmount();
    (fetchRaceTracks as jest.Mock).mockResolvedValue([]);
    render(await LapBoardsPage());
    expect(screen.getByText("目前還沒有圈速。")).toBeInTheDocument();
  });
});

describe("/games/assetto-corsa/tracks/[id]", () => {
  it("shows the board as driver rows (no sideways scroll), each row's source, and car filter links", async () => {
    (fetchRaceTrack as jest.Mock).mockResolvedValue(board);
    render(await page());
    expect(screen.queryByRole("region", { name: "Spa計時排行" })).not.toBeInTheDocument();
    const list = screen.getByRole("list", { name: "Spa計時排行" });
    expect(list.tagName).toBe("OL");
    // rows[0] stands for the header row of the old table, so the numbering below stays readable.
    const rows = [null, ...within(list).getAllByRole("listitem")] as HTMLElement[];
    removePlayerCards();
    expect(rows[1]).toHaveTextContent("名次 1小華稱號：銀河車神圈速 2:18.900");
    expect(rows[1]).toHaveAttribute("data-frame", "frame.line");
    expect(rows[1].querySelector("[data-driver-face] [data-face-thumb]")).not.toBeNull();
    expect(screen.queryByRole("button", { name: /的頭盔$/ })).not.toBeInTheDocument();
    expect(rows[2]).not.toHaveAttribute("data-frame");
    expect(rows[1]).toHaveTextContent("2:18.900");
    expect(within(rows[1]).getByRole("link", { name: "R12 週五 GT3" })).toHaveAttribute(
      "href",
      "/games/assetto-corsa/events/e1",
    );
    expect(rows[1]).toHaveTextContent("排位");
    expect(rows[2]).toHaveTextContent("已刪除的賽事");
    expect(within(rows[2]).getByRole("link", { name: "阿明" })).toHaveAttribute(
      "href",
      `/games/assetto-corsa/tracks/spa?driver=${encodeURIComponent("阿明")}`,
    );
    const filters = screen.getByRole("navigation", { name: "車種篩選" });
    expect(within(filters).getByRole("link", { name: "全部車種" })).toHaveAttribute("aria-current", "page");
    expect(within(filters).getByRole("link", { name: "URD Bayro GT3" })).toHaveAttribute(
      "href",
      "/games/assetto-corsa/tracks/spa?car=urd_bayro_gt3_v2",
    );
  });

  it("passes the filters on, offers to clear them, and says when nothing matches", async () => {
    (fetchRaceTrack as jest.Mock).mockResolvedValue({ ...board, filtered: true, entries: [] });
    render(await page({ car: "urd_bayro_gt3_v2", driver: "阿明" }));
    expect(fetchRaceTrack).toHaveBeenCalledWith("spa", "urd_bayro_gt3_v2", "阿明");
    expect(screen.getByText(/沒有符合的成績/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "清除篩選" })).toHaveAttribute("href", "/games/assetto-corsa/tracks/spa");
    expect(screen.getByRole("link", { name: "清除車手篩選" })).toHaveAttribute(
      "href",
      "/games/assetto-corsa/tracks/spa?car=urd_bayro_gt3_v2",
    );
  });

  it("says a track has no lap times yet, and is a real 404 when unknown", async () => {
    (fetchRaceTrack as jest.Mock).mockResolvedValue({ ...board, cars: [], entries: [] });
    render(await page());
    expect(screen.getByText("這條賽道還沒有圈速。")).toBeInTheDocument();
    (fetchRaceTrack as jest.Mock).mockResolvedValue(null);
    await expect(page()).rejects.toBe(NOT_FOUND);
  });
});

describe("/games/assetto-corsa/tracks/[id] download", () => {
  it("gives a member the track's link", async () => {
    (fetchRaceTrack as jest.Mock).mockResolvedValue({
      ...board,
      track: { ...board.track, download: { url: "https://example.com/spa.zip" } },
    });
    render(await page());
    expect(screen.getByRole("link", { name: /下載Spa/ })).toHaveAttribute("href", "https://example.com/spa.zip");
  });

  it("sends visitors to sign in", async () => {
    (fetchRaceTrack as jest.Mock).mockResolvedValue({
      ...board,
      track: { ...board.track, download: { url: null } },
      downloadLocked: true,
    });
    render(await page());
    expect(screen.getByRole("link", { name: "登入會員後即可下載" })).toHaveAttribute("href", "/member/login");
  });

  it("says nothing about downloads for a stock track", async () => {
    (fetchRaceTrack as jest.Mock).mockResolvedValue(board);
    render(await page());
    expect(document.querySelector("[data-track-download]")).toBeNull();
    expect(screen.queryByText("原廠內容")).toBeNull();
  });
});

describe("the guide hint (spec member-guides 賽車頁面指向使用手冊)", () => {
  it("points at 「賽車盃賽與排行」 in the guide, published or not", async () => {
    (fetchRaceTracks as jest.Mock).mockResolvedValue([]);
    render(await LapBoardsPage());
    const button = screen.getByRole("button", { name: "「計時排行」說明" });
    const dialog = document.getElementById(button.getAttribute("popovertarget") ?? "") as HTMLElement;
    expect(dialog).toHaveTextContent("使用手冊的「賽車盃賽與排行」");
    expect(dialog).toHaveTextContent("切彎的圈不算");
    expect(within(dialog).getByRole("link", { name: "前往使用手冊" })).toHaveAttribute("href", "/guide");
  });
});
