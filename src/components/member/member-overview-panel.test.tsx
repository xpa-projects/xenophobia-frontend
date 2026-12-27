import { render, screen, within } from "@testing-library/react";
import type { MemberLegendStanding } from "@/types/legends";
import type { MemberMatches } from "@/types/match";
import type { MemberPoints, MemberProfile } from "@/types/member";
import type { PlayerCard } from "@/types/player-card";
import type { Quest } from "@/types/quest";
import type { MemberRaceEntry } from "@/types/race-event";
import { MemberOverviewPanel, type OverviewData } from "./member-overview-panel";

jest.mock("@/app/member/actions", () => ({ checkInAction: jest.fn(), claimQuestAction: jest.fn() }));
jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh: jest.fn(), push: jest.fn() }) }));

const profile = {
  nickname: "小明",
  parties: [
    {
      id: "p1",
      title: "冬季聚會",
      startDate: "2026-11-22",
      startTime: "19:00",
      endDate: "",
      endTime: "",
      status: "active",
      upcoming: true,
      registeredAt: "",
      subParties: [],
    },
    {
      id: "p0",
      title: "秋季聚會",
      startDate: "2026-10-01",
      startTime: "",
      endDate: "",
      endTime: "",
      status: "active",
      upcoming: false,
      registeredAt: "",
      subParties: [],
    },
  ],
} as unknown as MemberProfile;

const points: MemberPoints = {
  balance: 7,
  checkedInToday: false,
  campaign: null,
  entries: { items: [], total: 0, page: 1, pageSize: 20 },
};

const quest = (code: string, title: string, state: Quest["state"]): Quest =>
  ({ code, title, description: "", points: 1, state }) as Quest;

const race: MemberRaceEntry = {
  eventId: "e12",
  code: "R12",
  title: "週五 GT3",
  kind: "race",
  status: "registering",
  // 11/20 20:00 in Taiwan, before the party.
  startsAt: "2026-11-20T12:00:00.000Z",
  trackName: "Spa",
  car: { id: "c1", name: "BMW M4 GT3" },
  skinName: null,
  party: null,
};

const matches = {
  steamLinked: true,
  rating: 1042,
  items: [
    {
      id: "m1",
      title: "週五內戰",
      finalMap: { name: "Mirage", imageUrl: null },
      team: "A",
      isCaptain: false,
      unscored: false,
      scoreA: 13,
      scoreB: 8,
      winner: "A",
      ratingChange: { delta: 28 },
    },
  ],
  adjustments: [],
} as unknown as MemberMatches;

const legends: MemberLegendStanding = {
  inLegends: true,
  overall: { title: "傳奇總榜", rank: 12, points: 9, gapToPrevious: 3 },
  boards: [
    {
      code: "party-attendance",
      title: "派對常客",
      metric: "參加活動次數",
      unit: "次",
      countsTowardOverall: true,
      rank: 4,
      value: 12,
      gapToTop: null,
    },
    {
      code: "scrim-matches",
      title: "內戰鐵人",
      metric: "參加內戰次數",
      unit: "場",
      countsTowardOverall: true,
      rank: 14,
      value: 8,
      gapToTop: 2,
    },
  ],
};

const playerCard: PlayerCard = {
  identity: {
    kind: "member",
    nickname: "小明",
    faceUrl: null,
    memberTitle: null,
    frame: null,
    cardRef: "11111111-1111-4111-8111-111111111111",
  },
  avatar: { canvas: { size: 1024, face: { x: 256, y: 192, size: 448 } }, layers: [] },
  iceShowcase: [],
  stats: { cs2: { rating: 1042, matches: 1, wins: 1 }, ac: null, legends: null },
  viewer: { relation: "self", friendHref: null },
};

const data = (overrides: Partial<OverviewData> = {}): OverviewData => ({
  profile,
  pending: { iceCreams: 0, friends: 0, newsUnread: 0, queue: null },
  points,
  quests: [
    quest("steam", "綁定 Steam", "claimable"),
    quest("friend", "加好友", "todo"),
    quest("checkin", "簽到", "claimed"),
  ],
  raceEntries: [race],
  matches,
  legends,
  cosmetics: [],
  playerCard,
  ...overrides,
});

const block = (name: string) => screen.getByRole("region", { name });
const headings = () =>
  within(block("總覽"))
    .getAllByRole("heading", { level: 2 })
    .map((h) => h.textContent);

describe("MemberOverviewPanel", () => {
  it("shows the blocks in order, leaving out 待處理 when nothing waits", () => {
    render(<MemberOverviewPanel data={data()} />);
    expect(headings()).toEqual(["今日簽到", "新手任務", "接下來", "戰績", "我的傳奇榜", "我的玩家名片", "目前裝備"]);
  });

  it("lists what waits, each written out", () => {
    render(
      <MemberOverviewPanel
        data={data({
          pending: {
            iceCreams: 2,
            friends: 1,
            newsUnread: 3,
            queue: { state: "match", match: { id: "m9", title: "排隊對戰" } },
          },
        })}
      />,
    );
    expect(headings()[0]).toBe("待處理");
    const pending = block("待處理");
    expect(within(pending).getByRole("link", { name: "冰炫風 2 件" })).toHaveAttribute(
      "href",
      "/member?tab=ice-creams",
    );
    expect(within(pending).getByRole("button", { name: "好友邀請 1 件" })).toHaveAttribute("popovertarget");
    expect(within(pending).getByRole("link", { name: "未讀消息 3 則" })).toHaveAttribute("href", "/news");
    expect(within(pending).getByRole("link", { name: "對戰已成立：排隊對戰" })).toHaveAttribute("href", "/matches/m9");
  });

  it("links a popped queue to the queue page", () => {
    render(
      <MemberOverviewPanel
        data={data({
          pending: {
            iceCreams: 0,
            friends: 0,
            newsUnread: 0,
            queue: { state: "pop", expiresAt: "2026-11-20T12:00:40.000Z", accepted: false },
          },
        })}
      />,
    );
    expect(within(block("待處理")).getByRole("link", { name: "找到對戰了，快去接受" })).toHaveAttribute(
      "href",
      "/games/cs2/queue",
    );
  });

  it("offers today's check-in, or 今天已簽到, with the ledger link", () => {
    const { unmount } = render(<MemberOverviewPanel data={data()} />);
    const checkIn = block("今日簽到");
    expect(within(checkIn).getByRole("button", { name: "簽到 +1" })).toBeInTheDocument();
    expect(within(checkIn).getByRole("link", { name: "看點數紀錄" })).toHaveAttribute("href", "/member?tab=points");
    unmount();

    render(<MemberOverviewPanel data={data({ points: { ...points, checkedInToday: true } })} />);
    expect(block("今日簽到")).toHaveTextContent("今天已簽到");
    expect(within(block("今日簽到")).queryByRole("button")).not.toBeInTheDocument();
  });

  it("shows the quest progress and what is left, and nothing once all are claimed", () => {
    const { unmount } = render(<MemberOverviewPanel data={data()} />);
    const quests = block("新手任務");
    expect(quests).toHaveTextContent("已領取 1 / 3");
    expect(within(quests).getByRole("button", { name: "領取" })).toBeInTheDocument();
    expect(quests).toHaveTextContent("加好友");
    expect(quests).not.toHaveTextContent("簽到+1");
    unmount();

    render(<MemberOverviewPanel data={data({ quests: [quest("checkin", "簽到", "claimed")] })} />);
    expect(screen.queryByRole("region", { name: "新手任務" })).not.toBeInTheDocument();
  });

  it("lists races and parties not over yet, soonest first", () => {
    render(<MemberOverviewPanel data={data()} />);
    const items = within(block("接下來")).getAllByRole("link");
    expect(items.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["R12 週五 GT3", "/games/assetto-corsa/events/e12"],
      ["冬季聚會", "/party/p1"],
    ]);
    expect(block("接下來")).toHaveTextContent("BMW M4 GT3・自選");
    expect(block("接下來")).not.toHaveTextContent("秋季聚會");
  });

  it("says when nothing is next, and when the races could not be read", () => {
    render(
      <MemberOverviewPanel data={data({ profile: { ...profile, parties: [] } as MemberProfile, raceEntries: null })} />,
    );
    const upcoming = block("接下來");
    expect(upcoming).toHaveTextContent("接下來沒有報名的活動");
    expect(within(upcoming).getByRole("link", { name: "看看派對" })).toHaveAttribute("href", "/party");
    expect(upcoming).toHaveTextContent("賽車報名暫時無法載入");
  });

  it("shows the rating and the latest match with its score", () => {
    render(<MemberOverviewPanel data={data()} />);
    const record = block("戰績");
    expect(record).toHaveTextContent("1042");
    expect(within(record).getByRole("link", { name: "週五內戰" })).toHaveAttribute("href", "/matches/m1");
    expect(record).toHaveTextContent("Mirage・A 隊・13 : 8・勝・評分 +28");
  });

  it("explains the record without Steam or without matches", () => {
    const { unmount } = render(
      <MemberOverviewPanel data={data({ matches: { ...matches, steamLinked: false, rating: null, items: [] } })} />,
    );
    expect(block("戰績")).toHaveTextContent("綁定 Steam 之後才有內戰評分");
    unmount();

    render(<MemberOverviewPanel data={data({ matches: { ...matches, items: [] } })} />);
    expect(within(block("戰績")).getByRole("link", { name: "去排隊" })).toHaveAttribute("href", "/games/cs2/queue");
  });

  it("shows the overall place and each board with the gap to the first 10", () => {
    render(<MemberOverviewPanel data={data()} />);
    const mine = block("我的傳奇榜");
    expect(mine).toHaveTextContent("總排行 第 12 名・距上一名 3 分");
    const rows = within(within(mine).getByRole("list", { name: "我在各排行榜的名次" })).getAllByRole("listitem");
    expect(rows.map((row) => row.textContent)).toEqual([
      "派對常客第 4 名・12 次",
      "內戰鐵人第 14 名・8 場・再 2 場進前 10",
    ]);
    expect(within(mine).getByRole("link", { name: "派對常客" })).toHaveAttribute(
      "href",
      "/legends?tab=party#board-party-attendance",
    );
  });

  it("shows no places for a member taken off the boards, and 尚未進總排行 for a new one", () => {
    const { unmount } = render(
      <MemberOverviewPanel data={data({ legends: { inLegends: false, overall: null, boards: [] } })} />,
    );
    expect(block("我的傳奇榜")).toHaveTextContent("你目前不在傳奇榜");
    expect(block("我的傳奇榜")).not.toHaveTextContent("總排行");
    unmount();

    render(
      <MemberOverviewPanel
        data={data({
          legends: {
            inLegends: true,
            overall: { title: "傳奇總榜", rank: null, points: 0, gapToPrevious: null },
            boards: [],
          },
        })}
      />,
    );
    expect(block("我的傳奇榜")).toHaveTextContent("總排行 尚未進總排行");
  });

  it("shows the looks worn now, 未裝備 linking to the kind", () => {
    render(<MemberOverviewPanel data={data()} />);
    expect(within(block("目前裝備")).getByRole("link", { name: "玩家框：未裝備" })).toHaveAttribute(
      "href",
      "/member?tab=cosmetics&kind=frame#collection-items",
    );
  });

  it("says a block could not be loaded while the others still show", () => {
    render(
      <MemberOverviewPanel
        data={data({ points: null, matches: null, legends: null, cosmetics: null, playerCard: null })}
      />,
    );
    for (const name of ["今日簽到", "戰績", "我的傳奇榜", "我的玩家名片", "目前裝備"]) {
      expect(block(name)).toHaveTextContent("暫時無法載入");
    }
    expect(within(block("接下來")).getByRole("link", { name: "冬季聚會" })).toBeInTheDocument();
  });

  it("shows the member's own player card as others see it, without the card's own links", () => {
    render(<MemberOverviewPanel data={data()} />);
    const card = block("我的玩家名片");
    expect(card).toHaveTextContent("其他會員點你的頭像時，看到的就是這張名片。");
    expect(card).toHaveTextContent("1042");
    expect(within(card).queryByRole("link", { name: "前往會員頁" })).toBeNull();
  });
});
