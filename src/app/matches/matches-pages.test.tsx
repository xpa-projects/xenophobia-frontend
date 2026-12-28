import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import MatchesPage from "./page";
import MatchPage from "./[id]/page";
import NewMatchPage from "./new/page";
import { fetchManagedMatch, fetchMatchFriends, fetchMatchServers, fetchViewerMatch } from "@/lib/player-actor";
import { fetchGuide, fetchMatchDetail, fetchMatches, fetchPartyList } from "@/lib/public-content-client";
import { fetchMemberProfile } from "@/lib/member-session";
import type { ManagedMatch, MatchDetail, MatchPlayer, MatchVeto, ViewerMatch } from "@/types/match";
import { identity } from "@/test-fixtures/identity";

const NOT_FOUND = new Error("NEXT_NOT_FOUND");
jest.mock("next/navigation", () => ({
  notFound: () => {
    throw NOT_FOUND;
  },
  useRouter: () => ({ refresh: mockRefresh }),
}));
const mockRefresh = jest.fn();
jest.mock("@/lib/player-actor", () => ({
  fetchViewerMatch: jest.fn(),
  fetchManagedMatch: jest.fn(),
  fetchMatchFriends: jest.fn(),
  fetchMatchServers: jest.fn(),
}));
jest.mock("@/lib/public-content-client", () => ({
  fetchGuide: jest.fn(),
  fetchMatches: jest.fn(),
  fetchMatchDetail: jest.fn(),
  fetchPartyList: jest.fn(),
}));
jest.mock("@/lib/member-session", () => ({ fetchMemberProfile: jest.fn() }));
// The forms post to Server Actions; the pages only need them to exist.
jest.mock("@/app/matches/actions", () =>
  Object.fromEntries(
    [
      "cancelMatchAction",
      "captainHandOverAction",
      "confirmTeamsAction",
      "createMatchAction",
      "generateTeamsAction",
      "importPartyAction",
      "joinGroupAction",
      "leaveAction",
      "lockAction",
      "removePlayerAction",
      "signUpAction",
      "unconfirmTeamsAction",
      "unlockAction",
      "captainBanAction",
      "managerBanAction",
      "vetoStartAction",
      "vetoUndoAction",
      "vetoResetAction",
      "inviteFriendAction",
      "serverStartAction",
      "serverAbortAction",
      "matchResultAction",
      "matchTitleAction",
      "matchCloseAction",
      "teamNameAction",
      "managerTeamNameAction",
    ].map((name) => [name, jest.fn()]),
  ),
);

const player = (id: string, name: string, rating = 1000, extra: object = {}) => ({
  playerId: id,
  name,
  team: null,
  isCaptain: false,
  joinedAt: "2026-10-25T10:00:00.000Z",
  rating,
  identity: identity(name),
  ...extra,
});

const base: MatchDetail = {
  id: "m1",
  title: "週五晚場",
  status: "lobby",
  game: { id: "cs2", name: "CS2" },
  party: { id: "p1", title: "週末對戰夜" },
  playerCount: 3,
  capacity: 10,
  createdAt: "2026-10-25T00:00:00.000Z",
  createdBy: "阿強",
  entries: [
    { id: "e1", isGroup: true, ownerPlayerId: "a", players: [player("a", "阿強"), player("b", "小明")] },
    { id: "e2", isGroup: false, ownerPlayerId: "c", players: [player("c", "訪客C")] },
  ],
  teams: null,
  lockedAt: null,
  confirmedAt: null,
  cancelledAt: null,
  veto: null,
  server: null,
  candidates: null,
  teamNamesOpen: false,
  stats: [],
  statsDetail: "full",
};

/** The match with confirmed teams: 阿強 (captain) on A, 小明 (captain) and 訪客C on B. */
const teamed = (match: MatchDetail = base, names = { A: "A 隊", B: "B 隊" }): MatchDetail => ({
  ...match,
  entries: [
    {
      id: "e1",
      isGroup: false,
      ownerPlayerId: "a",
      players: [
        player("a", "阿強", undefined, { team: "A", isCaptain: true }),
        player("b", "小明", undefined, { team: "B", isCaptain: true }),
      ],
    },
    { id: "e2", isGroup: false, ownerPlayerId: "c", players: [player("c", "訪客C", undefined, { team: "B" })] },
  ],
  teams: {
    A: { name: names.A, playerIds: ["a"], captainId: "a", total: 1500, average: 1500 },
    B: { name: names.B, playerIds: ["c", "b"], captainId: "b", total: 2400, average: 1200 },
    difference: 900,
  },
});

const withRatings = (match: MatchDetail): MatchDetail => ({
  ...match,
  entries: match.entries.map((entry) => ({
    ...entry,
    players: entry.players.map((p, i) => ({ ...p, rating: 1000 + i * 100 })),
  })),
});

const viewer = (overrides: Partial<ViewerMatch["viewer"]> = {}, match: MatchDetail = base): ViewerMatch => ({
  ...withRatings(match),
  viewer: {
    playerId: "z",
    entryId: null,
    inviteCode: null,
    canManage: false,
    canBan: false,
    captainOf: null,
    connect: null,
    canDownloadDemo: false,
    ...overrides,
  },
});

const renderMatch = async (search: Record<string, string> = {}) =>
  render(await MatchPage({ params: Promise.resolve({ id: "m1" }), searchParams: Promise.resolve(search) }));

beforeEach(() => {
  jest.clearAllMocks();
  (fetchViewerMatch as jest.Mock).mockResolvedValue(null);
  (fetchManagedMatch as jest.Mock).mockResolvedValue(null);
  (fetchMatchDetail as jest.Mock).mockResolvedValue(base);
  (fetchMemberProfile as jest.Mock).mockResolvedValue(null);
  (fetchGuide as jest.Mock).mockResolvedValue(null);
});

describe("/matches", () => {
  beforeEach(() => {
    (fetchMatches as jest.Mock).mockResolvedValue({ items: [base], total: 1, page: 1, pageSize: 50 });
  });

  it("lists matches with status, head count, creator and creation time", async () => {
    render(await MatchesPage());
    const row = screen.getByRole("link", { name: /週五晚場/ });
    expect(row).toHaveAttribute("href", "/matches/m1");
    // 00:00 UTC is 08:00 in Taiwan.
    expect(within(row).getByText("阿強・2026/10/25 08:00")).toBeInTheDocument();
    expect(within(row).getByText("3 / 10")).toBeInTheDocument();
    expect(within(row).getByText("報名中")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /建立場次/ })).not.toBeInTheDocument();
  });

  it("offers 建立場次 only to a member the backend allows", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue({ canCreateMatch: true });
    render(await MatchesPage());
    expect(screen.getByRole("link", { name: /建立場次/ })).toHaveAttribute("href", "/matches/new");
  });
});

describe("/matches/[id]", () => {
  it("shows a visitor the roster by group with everyone's rating, and the Steam sign-in", async () => {
    await renderMatch();
    expect(screen.getByRole("heading", { name: "小隊 1（2 人）" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "單人報名（1 人）" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /以 Steam 登入/ })).toHaveAttribute("href", "/steam/login?intent=guest");
    expect(screen.queryByText(/登入後可看到/)).not.toBeInTheDocument();
    expect(screen.getAllByText("1000")).toHaveLength(3);
    expect(screen.queryByRole("button", { name: "單人報名" })).not.toBeInTheDocument();
  });

  it("calls notFound() for an unknown match", async () => {
    (fetchMatchDetail as jest.Mock).mockResolvedValue(null);
    await expect(renderMatch()).rejects.toBe(NOT_FOUND);
  });

  it("gives a signed-in player the sign-up choices and everyone's ratings", async () => {
    (fetchViewerMatch as jest.Mock).mockResolvedValue(viewer());
    await renderMatch();
    expect(screen.getByRole("button", { name: "單人報名" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "建立小隊" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "邀請碼" })).toBeInTheDocument();
    expect(screen.getByText("1100")).toBeInTheDocument();
    expect(screen.queryByText("登入後可看到每位玩家的評分")).not.toBeInTheDocument();
  });

  it("tells a member without Steam to link it first", async () => {
    (fetchViewerMatch as jest.Mock).mockResolvedValue(viewer({ playerId: null }));
    await renderMatch();
    expect(screen.getByRole("link", { name: "到會員頁綁定 Steam" })).toHaveAttribute("href", "/member");
    expect(screen.queryByRole("button", { name: "單人報名" })).not.toBeInTheDocument();
  });

  it("shows a group member their own invite code and 退出報名", async () => {
    (fetchViewerMatch as jest.Mock).mockResolvedValue(viewer({ playerId: "a", entryId: "e1", inviteCode: "K7P2QM" }));
    await renderMatch();
    expect(screen.getByText("K7P2QM")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "退出報名" })).toBeInTheDocument();
  });

  describe("邀請好友", () => {
    const friend = (memberId: string, nickname: string, extra: object = {}) => ({
      memberId,
      nickname,
      memberCode: null,
      hasSteam: true,
      identity: identity(nickname),
      seated: false,
      invited: { group: false, signup: false },
      note: null,
      ...extra,
    });

    it("lists each friend with their state, offering 邀進小隊 only when the member has a group with room", async () => {
      (fetchViewerMatch as jest.Mock).mockResolvedValue(viewer({ playerId: "a", entryId: "e1", inviteCode: "K7P2QM" }));
      (fetchMatchFriends as jest.Mock).mockResolvedValue({
        canInviteToGroup: true,
        friends: [
          friend("m1", "小華", { note: "大學室友" }),
          friend("m2", "小美", { hasSteam: false, invited: { group: true, signup: false } }),
          friend("m3", "阿強", { seated: true }),
        ],
      });
      await renderMatch();

      const block = screen.getByRole("region", { name: "邀請好友" });
      const [hua, mei, keung] = within(within(block).getByRole("list", { name: "好友" })).getAllByRole("listitem");
      // The member's own note follows the nickname, which opens the friend's page.
      expect(hua).toHaveTextContent("備註：大學室友");
      expect(within(hua).getByRole("link", { name: "小華" })).toHaveAttribute("href", "/member/friends/m1");
      expect(mei).not.toHaveTextContent("備註");
      expect(within(hua).getByRole("button", { name: "邀進小隊" })).toBeInTheDocument();
      expect(within(hua).getByRole("button", { name: "邀請報名" })).toBeInTheDocument();
      expect(mei).toHaveTextContent("已邀請進小隊");
      expect(mei).toHaveTextContent("尚未綁定 Steam");
      expect(within(mei).queryByRole("button", { name: "邀進小隊" })).not.toBeInTheDocument();
      expect(keung).toHaveTextContent("已在名單");
      expect(within(keung).queryByRole("button")).not.toBeInTheDocument();
    });

    it("offers only 邀請報名 without a group, and points to the 好友 tab without friends", async () => {
      (fetchViewerMatch as jest.Mock).mockResolvedValue(viewer());
      (fetchMatchFriends as jest.Mock).mockResolvedValue({ canInviteToGroup: false, friends: [friend("m1", "小華")] });
      await renderMatch();
      const block = screen.getByRole("region", { name: "邀請好友" });
      expect(within(block).queryByRole("button", { name: "邀進小隊" })).not.toBeInTheDocument();
      expect(within(block).getByRole("button", { name: "邀請報名" })).toBeInTheDocument();
    });

    it("opens the friends sidebar for a member without friends, on the match page", async () => {
      (fetchViewerMatch as jest.Mock).mockResolvedValue(viewer());
      (fetchMatchFriends as jest.Mock).mockResolvedValue({ canInviteToGroup: false, friends: [] });
      await renderMatch();
      expect(screen.getByRole("button", { name: "打開好友側欄加好友" })).toHaveAttribute(
        "popovertarget",
        "friends-panel",
      );
    });

    it("is not shown to visitors, guests or once sign-up has closed", async () => {
      await renderMatch();
      expect(fetchMatchFriends).not.toHaveBeenCalled();

      (fetchViewerMatch as jest.Mock).mockResolvedValue(viewer());
      (fetchMatchFriends as jest.Mock).mockResolvedValue(null);
      await renderMatch();
      expect(screen.queryByRole("region", { name: "邀請好友" })).not.toBeInTheDocument();

      jest.clearAllMocks();
      (fetchViewerMatch as jest.Mock).mockResolvedValue(viewer({}, { ...base, status: "roster_locked" }));
      await renderMatch();
      expect(fetchMatchFriends).not.toHaveBeenCalled();
    });
  });

  it("puts team A left and team B right of what happens now, by their names, once confirmed", async () => {
    (fetchMatchDetail as jest.Mock).mockResolvedValue(
      teamed({ ...base, status: "teams_confirmed" }, { A: "紅龍", B: "B 隊" }),
    );
    const { container } = await renderMatch();
    const room = screen.getByRole("region", { name: "比賽室" });
    const teamA = within(room).getByRole("region", { name: "紅龍" });
    expect(within(teamA).getByText("阿強")).toBeInTheDocument();
    expect(within(teamA).getByText("隊長")).toBeInTheDocument();
    expect(within(teamA).getByText("總分 1500・平均 1500")).toBeInTheDocument();
    // The captain leads the team although 訪客C comes first in the team's ids.
    const teamB = within(room).getByRole("region", { name: "B 隊" });
    expect(
      within(teamB)
        .getAllByRole("listitem")
        .map((li) => li.textContent),
    ).toEqual(["小明隊長1000", "訪客C1000"]);
    // DOM order A, stage, B (left to right); on narrow screens the stage moves up first.
    const stage = container.querySelector("[data-stage]")!.parentElement!;
    const columns = [...stage.parentElement!.children].map((el) =>
      el === stage ? "stage" : el.getAttribute("data-team"),
    );
    expect(columns).toEqual(["A", "stage", "B"]);
    expect(stage).toHaveClass("order-first");
    expect(within(room).getByText("隊伍已確認，等待開始 Ban 圖。")).toBeInTheDocument();
    expect(within(room).getByText("900")).toBeInTheDocument();
    // Signing up is over, so its section is gone.
    expect(screen.queryByRole("region", { name: "報名" })).not.toBeInTheDocument();
  });

  it("gives the creating member the management tools for the status", async () => {
    (fetchViewerMatch as jest.Mock).mockResolvedValue(viewer({ canManage: true }));
    const managed: ManagedMatch = {
      ...withRatings(base),
      entries: withRatings(base).entries.map((e) => ({ ...e, inviteCode: e.isGroup ? "K7P2QM" : null })),
      createdBy: "會員host1",
      createdByMemberId: "host1",
      stats: [],
      statsDetail: "full",
      connect: null,
      serverSession: null,
      candidates: null,
    };
    (fetchManagedMatch as jest.Mock).mockResolvedValue(managed);
    await renderMatch();
    // The step of the status sits in the match room, under the roster.
    const room = screen.getByRole("region", { name: "比賽室" });
    expect(within(room).getByRole("button", { name: "鎖定名單" })).toBeInTheDocument();
    expect(within(room).getByRole("button", { name: "從派對帶入" })).toBeInTheDocument();
    const manage = screen.getByRole("region", { name: "管理" });
    expect(within(manage).queryByRole("button", { name: "鎖定名單" })).not.toBeInTheDocument();
    expect(within(manage).getByRole("combobox", { name: "玩家" })).toBeInTheDocument();
    expect(within(manage).getByRole("heading", { name: "移出玩家" })).toBeInTheDocument();
    expect(within(manage).getByRole("checkbox", { name: "確認把這位玩家移出名單" })).toBeRequired();
    expect(within(manage).getByText("K7P2QM")).toBeInTheDocument();
    expect(within(manage).getByRole("button", { name: "取消場次" })).toBeInTheDocument();
    // The title can change in any status; no score or close before the teams are confirmed.
    expect(within(manage).getByRole("textbox", { name: /場次標題/ })).toHaveValue("週五晚場");
    expect(within(manage).getByRole("button", { name: "儲存標題" })).toBeInTheDocument();
    expect(within(manage).queryByRole("button", { name: "標記為已完成" })).not.toBeInTheDocument();
    expect(within(manage).queryByRole("button", { name: "儲存比分" })).not.toBeInTheDocument();
  });

  it("compares the candidates and presets the chosen one in the team form", async () => {
    const side = (ids: string[], total: number) => ({
      playerIds: ids,
      total,
      average: total / ids.length,
      players: ids.map((id) => ({
        playerId: id,
        name: `玩家${id}`,
        rating: total / ids.length,
        identity: identity(`玩家${id}`),
      })),
      suggestedCaptain: ids[0],
    });
    const draft: ManagedMatch = {
      ...withRatings(base),
      status: "team_draft",
      createdBy: "admin",
      createdByMemberId: "host1",
      stats: [],
      statsDetail: "full",
      connect: null,
      serverSession: null,
      candidates: [
        { teamA: side(["a", "c"], 2000), teamB: side(["b"], 1900), difference: 100 },
        { teamA: side(["a", "b"], 2100), teamB: side(["c"], 1800), difference: 300 },
      ],
    };
    (fetchViewerMatch as jest.Mock).mockResolvedValue(viewer({ canManage: true }, { ...base, status: "team_draft" }));
    (fetchManagedMatch as jest.Mock).mockResolvedValue(draft);
    await renderMatch({ candidate: "2" });

    expect(screen.getByText("分差 300")).toBeInTheDocument();
    // Each whole card is one link to its candidate; the chosen one is marked current.
    expect(screen.getByRole("link", { name: "方案 1" })).toHaveAttribute(
      "href",
      "/matches/m1?candidate=1#team-candidates",
    );
    expect(screen.getByRole("link", { name: "方案 2" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByText("使用中：下方的分隊以這個方案預填")).toBeInTheDocument();
    // Candidate 2 puts 小明 (b) on team A.
    const bTeam = screen.getByRole("radiogroup", { name: "小明 的隊伍" });
    expect(within(bTeam).getByRole("radio", { name: "A 隊" })).toBeChecked();
    expect(screen.getByRole("combobox", { name: "A 隊隊長" })).toHaveValue("a");
    expect(screen.getByRole("checkbox", { name: /允許拆開小隊/ })).not.toBeChecked();
    // Optional team names, empty meaning A 隊 / B 隊.
    expect(screen.getByRole("textbox", { name: "A 隊隊名" })).not.toBeRequired();
    expect(screen.getByRole("textbox", { name: "B 隊隊名" })).toHaveAccessibleDescription(
      "沒填就顯示「B 隊」；最多 20 個字，不能有雙引號或分號。",
    );
    // The candidates and the team form are the step of the status, in the match room.
    const room = screen.getByRole("region", { name: "比賽室" });
    expect(within(room).getByRole("button", { name: "確認分隊" })).toBeInTheDocument();

    // Each captain list holds only that team; moving a player moves them between the lists.
    const captainNames = (team: string) =>
      within(screen.getByRole("combobox", { name: `${team} 隊隊長` }))
        .getAllByRole("option")
        .map((option) => option.textContent)
        .slice(1);
    expect(captainNames("A")).toEqual(["阿強", "小明"]);
    expect(captainNames("B")).toEqual(["訪客C"]);
    fireEvent.click(within(bTeam).getByRole("radio", { name: "B 隊" }));
    expect(captainNames("A")).toEqual(["阿強"]);
    expect(captainNames("B")).toEqual(["小明", "訪客C"]);

    // Unlocking and cancelling sit side by side at the end of the management area.
    const manage = screen.getByRole("region", { name: "管理" });
    expect(within(manage).getByRole("heading", { name: "解除鎖定" })).toBeInTheDocument();
    expect(within(manage).getByRole("heading", { name: "取消場次" })).toBeInTheDocument();
  });
});

describe("/matches/[id] rating changes", () => {
  const done = (withChanges: boolean): MatchDetail => {
    const match = teamed({
      ...base,
      status: "completed",
      server: {
        serverName: null,
        scoreA: 13,
        scoreB: 9,
        winner: "A",
        resultSource: "manual",
        liveAt: null,
        completedAt: "2026-11-07T12:00:00.000Z",
      },
    });
    if (!withChanges) return match;
    const changeOf: Record<string, MatchPlayer["ratingChange"]> = {
      a: { delta: 28, teamPart: 25, personalPart: 3, note: null },
      b: { delta: -25, teamPart: -25, personalPart: 0, note: "no-stats" },
    };
    return {
      ...match,
      entries: match.entries.map((entry) => ({
        ...entry,
        players: entry.players.map((p) => (changeOf[p.playerId] ? { ...p, ratingChange: changeOf[p.playerId] } : p)),
      })),
    };
  };

  it("says a result written from an admin's demo comes from the demo", async () => {
    const match = done(false);
    (fetchViewerMatch as jest.Mock).mockResolvedValue(
      viewer({}, { ...match, server: { ...match.server!, resultSource: "demo" } }),
    );
    await renderMatch();
    expect(screen.getByText("（依 demo）")).toBeInTheDocument();
    expect(screen.queryByText("（比分為手動輸入）")).not.toBeInTheDocument();
    expect(screen.queryByText("手動輸入比分的場次沒有玩家數據。")).not.toBeInTheDocument();
  });

  it("shows signed-in people each player's change in the match", async () => {
    (fetchViewerMatch as jest.Mock).mockResolvedValue(viewer({}, done(true)));
    await renderMatch();
    const teamA = screen.getByRole("region", { name: "A 隊" });
    expect(within(teamA).getByText("阿強").closest("li")).toHaveTextContent("評分+28（勝負 +25・個人 +3）");
    const teamB = screen.getByRole("region", { name: "B 隊" });
    expect(within(teamB).getByText("小明").closest("li")).toHaveTextContent("評分−25（勝負 −25・沒有個人數據）");
    expect(within(teamB).getByText("訪客C").closest("li")).not.toHaveTextContent("評分");
  });

  it("shows visitors the result without anyone's change", async () => {
    (fetchMatchDetail as jest.Mock).mockResolvedValue(done(false));
    const { container } = await renderMatch();
    expect(screen.getByRole("region", { name: "比賽" })).toHaveTextContent("A 隊獲勝");
    expect(container.querySelector("[data-rating-change]")).toBeNull();
  });
});

describe("/matches/[id] drafting and team names", () => {
  const side = (ids: string[], total: number, withRatings: boolean) => ({
    playerIds: ids,
    total,
    average: total / ids.length,
    players: ids.map((id) => ({
      playerId: id,
      name: `玩家${id}`,
      identity: identity(`玩家${id}`),
      ...(withRatings ? { rating: total / ids.length } : {}),
    })),
    suggestedCaptain: ids[0],
  });

  it("shows everyone the candidates to follow, without choosing or (for visitors) ratings", async () => {
    (fetchMatchDetail as jest.Mock).mockResolvedValue({
      ...base,
      status: "team_draft",
      candidates: [{ teamA: side(["a", "c"], 2000, false), teamB: side(["b"], 1900, false), difference: 100 }],
    });
    await renderMatch();
    const candidates = screen.getByRole("region", { name: "分隊候選" });
    expect(within(candidates).getByText("方案 1")).toBeInTheDocument();
    expect(within(candidates).getByText("分差 100")).toBeInTheDocument();
    expect(within(candidates).queryByRole("link")).not.toBeInTheDocument();
    expect(within(candidates).queryByText("1000")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "確認分隊" })).not.toBeInTheDocument();
  });

  it("gives a captain a rename form on their own team only, while the names are open", async () => {
    (fetchViewerMatch as jest.Mock).mockResolvedValue(
      viewer({ captainOf: "A" }, { ...teamed({ ...base, status: "veto_complete" }), teamNamesOpen: true }),
    );
    await renderMatch();
    const teamA = screen.getByRole("region", { name: "A 隊" });
    expect(within(teamA).getByRole("textbox", { name: "我們的隊名" })).toHaveValue("");
    expect(within(teamA).getByRole("button", { name: "改名" })).toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "B 隊" })).queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("gives a queue match's captain the hand-over form on their own team only", async () => {
    (fetchViewerMatch as jest.Mock).mockResolvedValue(
      viewer(
        {
          captainOf: "A",
          canHandOverCaptain: true,
          teammates: [
            { playerId: "c", name: "玩家c" },
            { playerId: "e", name: "玩家e" },
          ],
        },
        { ...teamed({ ...base, status: "veto_active" }), teamNamesOpen: true, fromQueue: true },
      ),
    );
    await renderMatch();
    const teamA = screen.getByRole("region", { name: "A 隊" });
    const to = within(teamA).getByRole("combobox", { name: /讓給/ });
    expect(
      within(to)
        .getAllByRole("option")
        .map((o) => o.textContent),
    ).toEqual(["請選擇", "隨機", "玩家c", "玩家e"]);
    expect(to).toHaveValue("random");
    expect(within(teamA).getByRole("checkbox", { name: /確認讓出隊長/ })).toBeRequired();
    expect(within(teamA).getByRole("button", { name: "讓出隊長" })).toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "B 隊" })).queryByRole("button", { name: "讓出隊長" })).toBeNull();
  });

  it("has no hand-over for a captain the backend does not allow", async () => {
    (fetchViewerMatch as jest.Mock).mockResolvedValue(
      viewer(
        { captainOf: "A", canHandOverCaptain: false, teammates: [] },
        { ...teamed({ ...base, status: "veto_active" }), teamNamesOpen: true },
      ),
    );
    await renderMatch();
    expect(screen.queryByRole("button", { name: "讓出隊長" })).not.toBeInTheDocument();
  });

  it("says the system is moving a match on, and that a decided map waits for a server", async () => {
    const auto = { enabled: true, stopReason: null, stoppedAt: null };
    const decided = { ...teamed({ ...base, status: "veto_complete" }), autoAdvance: auto };
    (fetchViewerMatch as jest.Mock).mockResolvedValue(viewer({ canManage: true }, decided));
    (fetchManagedMatch as jest.Mock).mockResolvedValue({
      ...withRatings(decided),
      createdBy: "阿凱",
      createdByMemberId: "host1",
      stats: [],
      statsDetail: "full",
      connect: null,
      serverSession: null,
    });
    await renderMatch();
    expect(screen.getByRole("note")).toHaveTextContent("系統自動進行中");
    expect(screen.getByText(/地圖已決定，等待伺服器/)).toBeInTheDocument();
  });

  it("gives the manager a rename form on both teams, and nobody one once the match is on the server", async () => {
    const confirmed = {
      ...teamed({ ...base, status: "teams_confirmed" }, { A: "紅龍", B: "B 隊" }),
      teamNamesOpen: true,
    };
    (fetchViewerMatch as jest.Mock).mockResolvedValue(viewer({ canManage: true }, confirmed));
    (fetchManagedMatch as jest.Mock).mockResolvedValue({
      ...withRatings(confirmed),
      createdBy: "阿凱",
      createdByMemberId: "host1",
      stats: [],
      statsDetail: "full",
      connect: null,
      serverSession: null,
    });
    const { unmount } = await renderMatch();
    expect(screen.getByRole("textbox", { name: "A 隊隊名" })).toHaveValue("紅龍");
    expect(screen.getByRole("textbox", { name: "B 隊隊名" })).toHaveValue("");
    unmount();

    (fetchViewerMatch as jest.Mock).mockResolvedValue(
      viewer({ captainOf: "A" }, { ...teamed({ ...base, status: "in_game" }), teamNamesOpen: false }),
    );
    (fetchManagedMatch as jest.Mock).mockResolvedValue(null);
    await renderMatch();
    expect(screen.queryByRole("button", { name: "改名" })).not.toBeInTheDocument();
  });
});

describe("/matches/[id] pointing at the user guide", () => {
  const hostGuide = {
    ref: "scrim-host",
    title: "建立與管理內戰",
    content: "先鎖定名單，再產生分隊候選。",
    imageUrl: null,
    imageAlt: "",
    video: null,
  };
  const managedOf = (match: MatchDetail): ManagedMatch => ({
    ...withRatings(match),
    entries: withRatings(match).entries.map((e) => ({ ...e, inviteCode: null })),
    createdBy: "會員host1",
    createdByMemberId: "host1",
    stats: [],
    statsDetail: "full",
    connect: null,
    serverSession: null,
    candidates: null,
  });
  const dialogOf = (name: string) => {
    const button = screen.getByRole("button", { name });
    const dialog = document.getElementById(button.getAttribute("popovertarget") ?? "");
    expect(dialog).not.toBeNull();
    return dialog as HTMLElement;
  };

  it("hints beside 報名 and 比賽室 which guide entries explain them, linking to /guide", async () => {
    await renderMatch();
    const signup = dialogOf("「報名內戰」說明");
    expect(signup).toHaveTextContent("使用手冊的「參加內戰」");
    expect(within(signup).getByRole("link", { name: "前往使用手冊" })).toHaveAttribute("href", "/guide");
    const room = dialogOf("「內戰評分」說明");
    expect(room).toHaveTextContent("使用手冊的「內戰評分怎麼算」");
    expect(within(room).getByRole("link", { name: "前往使用手冊" })).toHaveAttribute("href", "/guide");
    // Visitors manage nothing, so the management guide is never read.
    expect(fetchGuide).not.toHaveBeenCalled();
  });

  it("drops the sign-up hint once the roster is locked, keeping the room's", async () => {
    (fetchMatchDetail as jest.Mock).mockResolvedValue({ ...base, status: "roster_locked" });
    await renderMatch();
    expect(screen.queryByRole("button", { name: "「報名內戰」說明" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "「內戰評分」說明" })).toBeInTheDocument();
  });

  it("gives the manager 怎麼管理？ beside 管理 once the guide is published", async () => {
    (fetchViewerMatch as jest.Mock).mockResolvedValue(viewer({ canManage: true }));
    (fetchManagedMatch as jest.Mock).mockResolvedValue(managedOf(base));
    (fetchGuide as jest.Mock).mockImplementation(async (ref: string) => (ref === "scrim-host" ? hostGuide : null));
    await renderMatch();
    const manage = screen.getByRole("region", { name: "管理" });
    expect(within(manage).getByRole("button", { name: "怎麼管理？" })).toBeInTheDocument();
    const dialog = dialogOf("怎麼管理？");
    expect(dialog).toHaveTextContent("先鎖定名單");
    expect(within(dialog).getByRole("link", { name: "看完整手冊" })).toHaveAttribute("href", "/guide/scrim-host");
  });

  it("has no 怎麼管理？ while the guide is unpublished or cannot be read", async () => {
    (fetchViewerMatch as jest.Mock).mockResolvedValue(viewer({ canManage: true }));
    (fetchManagedMatch as jest.Mock).mockResolvedValue(managedOf(base));
    await renderMatch();
    expect(screen.getByRole("region", { name: "管理" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "怎麼管理？" })).not.toBeInTheDocument();
    expect(fetchGuide).toHaveBeenCalledWith("scrim-host");

    cleanup();
    (fetchGuide as jest.Mock).mockRejectedValue(new Error("backend down"));
    await renderMatch();
    expect(screen.getByRole("region", { name: "管理" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "怎麼管理？" })).not.toBeInTheDocument();
  });

  it("never shows 怎麼管理？ to a player who does not manage the match", async () => {
    (fetchViewerMatch as jest.Mock).mockResolvedValue(viewer());
    (fetchGuide as jest.Mock).mockResolvedValue(hostGuide);
    await renderMatch();
    expect(screen.queryByRole("region", { name: "管理" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "怎麼管理？" })).not.toBeInTheDocument();
    expect(fetchGuide).not.toHaveBeenCalled();
  });
});

describe("/matches/[id] refreshing by itself", () => {
  afterEach(() => jest.useRealTimers());

  const refreshes = async (match: MatchDetail) => {
    (fetchMatchDetail as jest.Mock).mockResolvedValue(match);
    // Fake timers first: the room sets its interval when it mounts.
    jest.useFakeTimers();
    await renderMatch();
    mockRefresh.mockClear();
    act(() => jest.advanceTimersByTime(10_000));
    return mockRefresh.mock.calls.length > 0;
  };

  it("follows sign-ups, the lock, the teams and the veto start without reloading", async () => {
    expect(await refreshes(base)).toBe(true);
  });

  it("follows confirmed teams waiting for the veto", async () => {
    expect(await refreshes(teamed({ ...base, status: "teams_confirmed" }))).toBe(true);
  });

  it("stops once the match is over", async () => {
    expect(await refreshes({ ...base, status: "cancelled" })).toBe(false);
  });
});

describe("/matches/new", () => {
  it("explains when the member may not create matches", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue({ canCreateMatch: false });
    render(await NewMatchPage());
    expect(screen.getByText(/目前無法建立內戰場次/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "建立場次" })).not.toBeInTheDocument();
  });

  it("offers only the active games parties, the game being fixed", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue({ canCreateMatch: true });
    (fetchPartyList as jest.Mock).mockResolvedValue([{ id: "p1", title: "週末對戰夜", startDate: "2026-11-01" }]);
    render(await NewMatchPage());
    expect(fetchPartyList).toHaveBeenCalledWith("active", "all", "games");
    // The game is fixed (Counter-Strike 2): no game field.
    expect(screen.queryByRole("combobox", { name: "遊戲" })).not.toBeInTheDocument();
    expect(screen.getByRole("option", { name: "2026-11-01 週末對戰夜" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "建立場次" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /內戰場次/ })).toHaveAttribute("href", "/matches");
  });
});

describe("/matches/[id] map veto", () => {
  const maps = [
    ["de_ancient", "Ancient"],
    ["de_mirage", "Mirage"],
    ["de_nuke", "Nuke"],
  ] as const;
  const veto = (overrides: Partial<MatchVeto> = {}): MatchVeto => ({
    rule: "weaker_first",
    firstTeam: "B",
    firstReason: "b-lower",
    stepSeconds: 30,
    startedAt: "2026-10-26T10:00:00.000Z",
    maps: maps.map(([key, name], i) => ({
      key,
      name,
      imageUrl: key === "de_nuke" ? null : `/media/images/${key}.jpg`,
      bannedBy: i === 0 ? "B" : null,
      step: i === 0 ? 1 : null,
      wins: { A: i, B: 0 },
    })),
    bans: [
      {
        step: 1,
        team: "B",
        mapKey: "de_ancient",
        mapName: "Ancient",
        byManager: true,
        random: true,
        actorLabel: "阿凱",
        at: "2026-10-26T10:00:40.000Z",
      },
    ],
    turn: "A",
    step: 2,
    stepDeadline: "2026-10-26T10:01:10.000Z",
    overdue: true,
    finalMap: null,
    ...overrides,
  });
  const vetoMatch = (v = veto()): MatchDetail => teamed({ ...base, status: "veto_active", veto: v });

  it("shows everyone the first team and why, the turn, each map's state and the history", async () => {
    (fetchMatchDetail as jest.Mock).mockResolvedValue(vetoMatch());
    await renderMatch();

    const panel = screen.getByRole("region", { name: "Ban 圖" });
    expect(panel).toHaveTextContent("先手：B 隊（B 隊總分較低，規則為總分低的隊伍先手）");
    expect(within(panel).getByRole("status")).toHaveTextContent("輪到 A 隊・第 2 步");
    expect(within(panel).getByRole("status")).toHaveTextContent("時間到，即將隨機 Ban");
    const mapList = within(panel).getByRole("list", { name: "地圖" });
    // Who banned it, with the step on its own line.
    expect(within(mapList).getByText("B 隊 Ban")).toBeInTheDocument();
    expect(within(mapList).getByText("（第 1 步）")).toBeInTheDocument();
    // Nobody but the captain whose turn it is gets anything on the maps left: no 可選 either.
    expect(within(mapList).queryByText("可選")).not.toBeInTheDocument();
    expect(panel.querySelector("[data-radar]")).not.toBeNull();
    // The veto sits in the middle of the room.
    const room = screen.getByRole("region", { name: "比賽室" });
    expect(within(room).getByRole("region", { name: "Ban 圖" })).toBe(panel);
    expect(within(panel).queryByRole("button", { name: /^Ban / })).not.toBeInTheDocument();
    expect(panel).toHaveTextContent("第 1 步・B 隊 Ban Ancient");
    expect(panel).toHaveTextContent("阿凱（管理者隨機 Ban）");
  });

  it("widens the middle column only while the veto runs, so the maps can ring the radar", async () => {
    (fetchMatchDetail as jest.Mock).mockResolvedValue(vetoMatch());
    const { unmount } = await renderMatch();
    const grid = () => screen.getByRole("region", { name: "比賽室" }).querySelector("[data-room-layout]");
    expect(grid()).toHaveAttribute("data-room-layout", "veto");
    expect(grid()).toHaveClass("lg:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)_minmax(0,1fr)]");
    unmount();

    (fetchMatchDetail as jest.Mock).mockResolvedValue(teamed({ ...base, status: "veto_complete" }));
    await renderMatch();
    expect(grid()).toHaveAttribute("data-room-layout", "teams");
    expect(grid()).toHaveClass("lg:grid-cols-[minmax(0,1.25fr)_minmax(0,2fr)_minmax(0,1.25fr)]");
  });

  it("marks a step the system banned when time ran out", async () => {
    const [ban] = veto().bans;
    (fetchMatchDetail as jest.Mock).mockResolvedValue(
      vetoMatch(veto({ bans: [{ ...ban, byManager: false, random: true, actorLabel: "系統" }] })),
    );
    await renderMatch();

    const panel = screen.getByRole("region", { name: "Ban 圖" });
    expect(panel).toHaveTextContent("第 1 步・B 隊 Ban Ancient");
    expect(panel).toHaveTextContent("時間到，系統隨機 Ban");
    expect(panel).not.toHaveTextContent("系統（");
  });

  it("shows each map as a card with its name over a decorative image, or a brand-colour face without one", async () => {
    (fetchMatchDetail as jest.Mock).mockResolvedValue(vetoMatch());
    const { container } = await renderMatch();

    const mapList = screen.getByRole("list", { name: "地圖" });
    expect(within(mapList).queryByRole("img")).not.toBeInTheDocument();
    const card = (key: string) => container.querySelector(`[data-map="${key}"]`) as HTMLElement;
    const image = (key: string) => card(key).querySelector("img");
    expect(image("de_mirage")).toHaveAttribute("src", "http://localhost:3001/media/images/de_mirage.jpg");
    expect(image("de_mirage")).toHaveAttribute("alt", "");
    // The image unveils on scroll; the name sits on a separate layer, outside the revealing image.
    expect(image("de_mirage")).toHaveClass("media-reveal");
    expect(card("de_mirage")).toHaveAttribute("data-spotlight");
    expect(card("de_mirage").querySelector(".media-reveal")).not.toHaveTextContent("Mirage");
    expect(card("de_mirage")).toHaveTextContent("MirageA 隊 1・B 隊 0");
    // Banned: the image turns grey and the card says who banned it.
    expect(image("de_ancient")).toHaveClass("grayscale");
    expect(card("de_ancient")).toHaveTextContent("B 隊 Ban（第 1 步）");
    expect(image("de_nuke")).toBeNull();
    expect(card("de_nuke").querySelector("[data-map-fallback]")).not.toBeNull();
  });

  it("gives the captain whose turn it is a Ban button on each map left", async () => {
    (fetchViewerMatch as jest.Mock).mockResolvedValue({
      ...vetoMatch(),
      viewer: { playerId: "a", entryId: "e1", inviteCode: null, canManage: false, canBan: true },
    });
    await renderMatch();

    const panel = screen.getByRole("region", { name: "Ban 圖" });
    expect(panel).toHaveTextContent("輪到你的隊伍，請選一張地圖 Ban。");
    expect(within(panel).getByRole("button", { name: "Ban Mirage" })).toBeInTheDocument();
    expect(within(panel).getByRole("button", { name: "Ban Nuke" })).toBeInTheDocument();
    expect(within(panel).queryByRole("button", { name: "Ban Ancient" })).not.toBeInTheDocument();
  });

  it("shows the map played once the veto is over", async () => {
    (fetchMatchDetail as jest.Mock).mockResolvedValue({
      ...vetoMatch(
        veto({
          turn: null,
          step: null,
          stepDeadline: null,
          overdue: false,
          finalMap: { key: "de_nuke", name: "Nuke", imageUrl: null },
        }),
      ),
      status: "veto_complete",
    });
    await renderMatch();
    const panel = screen.getByRole("region", { name: "Ban 圖" });
    expect(panel).toHaveTextContent("比賽地圖：Nuke");
    expect(within(panel).queryByRole("status")).not.toBeInTheDocument();
  });

  it("gives the creator the veto tools for the status: start, ban for a team, undo and reset", async () => {
    const managed = (match: MatchDetail): ManagedMatch => ({
      ...withRatings(match),
      createdBy: "阿凱",
      createdByMemberId: "host1",
      stats: [],
      statsDetail: "full",
      connect: null,
      serverSession: null,
      candidates: null,
    });
    (fetchViewerMatch as jest.Mock).mockResolvedValue(
      viewer({ canManage: true }, teamed({ ...base, status: "teams_confirmed" })),
    );
    (fetchManagedMatch as jest.Mock).mockResolvedValue(managed(teamed({ ...base, status: "teams_confirmed" })));
    const { unmount } = await renderMatch();
    let room = screen.getByRole("region", { name: "比賽室" });
    expect(within(room).getByRole("radio", { name: "隨機（預設）" })).toBeChecked();
    expect(within(room).getByRole("textbox", { name: "每步期限（秒）" })).toHaveValue("30");
    expect(within(room).getByRole("button", { name: "開始 Ban 圖" })).toBeInTheDocument();
    expect(room).toHaveTextContent("時間到會自動隨機 Ban，管理者也可以隨時代為 Ban。");
    let manage = screen.getByRole("region", { name: "管理" });
    expect(within(manage).getByRole("checkbox", { name: /確認退回分隊/ })).toBeRequired();
    expect(within(manage).getByRole("button", { name: "退回分隊" })).toBeInTheDocument();
    // An old match left here (made before the veto existed) can still be finished: a score, or none.
    expect(within(manage).getByRole("heading", { name: "手動輸入比分" })).toBeInTheDocument();
    expect(within(manage).getByRole("checkbox", { name: /確認標記為已完成（不記比分）/ })).toBeRequired();
    expect(within(manage).getByRole("button", { name: "標記為已完成" })).toBeInTheDocument();
    unmount();

    (fetchViewerMatch as jest.Mock).mockResolvedValue(viewer({ canManage: true }, vetoMatch()));
    (fetchManagedMatch as jest.Mock).mockResolvedValue(managed(vetoMatch()));
    await renderMatch();
    room = screen.getByRole("region", { name: "比賽室" });
    expect(within(room).getByRole("heading", { name: "代 A 隊 Ban" })).toBeInTheDocument();
    const select = within(room).getByRole("combobox", { name: "代為 Ban 的地圖" });
    expect(
      within(select)
        .getAllByRole("option")
        .map((o) => o.textContent),
    ).toEqual(["請選擇地圖", "Mirage", "Nuke"]);
    expect(within(room).getByRole("button", { name: "隨機 Ban" })).toBeInTheDocument();
    manage = screen.getByRole("region", { name: "管理" });
    expect(within(manage).getByRole("checkbox", { name: /確認撤銷最近一步/ })).toBeRequired();
    expect(within(manage).getByRole("checkbox", { name: /確認重設/ })).toBeRequired();
    expect(within(manage).queryByRole("button", { name: "退回分隊" })).not.toBeInTheDocument();
    expect(within(manage).getByRole("heading", { name: "取消場次" })).toBeInTheDocument();
  });
});

describe("/matches/[id] on the game server", () => {
  const decided: MatchDetail = teamed({ ...base, status: "veto_complete" });
  const managedOf = (match: MatchDetail, extra: Partial<ManagedMatch> = {}): ManagedMatch => ({
    ...withRatings(match),
    createdBy: "阿凱",
    createdByMemberId: "host1",
    candidates: null,
    stats: [],
    statsDetail: "full",
    connect: null,
    serverSession: null,
    ...extra,
  });

  it("shows the manager each step of the start, the final map and joining included", async () => {
    const starting: MatchDetail = {
      ...teamed({ ...base, status: "server_ready" }),
      server: {
        serverName: "CS2 #1",
        scoreA: null,
        scoreB: null,
        winner: null,
        resultSource: null,
        liveAt: null,
        completedAt: null,
        joinable: true,
      },
    };
    (fetchViewerMatch as jest.Mock).mockResolvedValue(viewer({ canManage: true }, starting));
    (fetchManagedMatch as jest.Mock).mockResolvedValue(
      managedOf(starting, {
        serverSession: {
          status: "loaded",
          serverId: "srv1",
          serverName: "CS2 #1",
          startedBy: "阿凱",
          createdAt: "2026-11-05T12:00:00.000Z",
          deadlineAt: "2026-11-05T12:10:00.000Z",
          scriptRunAt: null,
          mapLoadSentAt: "2026-11-05T12:00:03.000Z",
          passwordSetAt: "2026-11-05T12:00:21.000Z",
          rconSentAt: "2026-11-05T12:00:21.000Z",
          configFetchedAt: "2026-11-05T12:00:22.000Z",
          joinableAt: "2026-11-05T12:00:25.000Z",
          liveAt: null,
          endedAt: null,
          error: null,
        },
      }),
    );
    (fetchMatchServers as jest.Mock).mockResolvedValue([]);
    await renderMatch();
    const room = screen.getByRole("region", { name: "比賽室" });
    expect(within(room).getByText("已請伺服器載入比賽地圖")).toBeInTheDocument();
    expect(within(room).getByText("伺服器已換到比賽地圖，連線密碼已設定")).toBeInTheDocument();
    expect(within(room).getByText("伺服器可以加入了")).toBeInTheDocument();
  });

  it("offers the free scrim servers and shows why the last start failed", async () => {
    (fetchViewerMatch as jest.Mock).mockResolvedValue(viewer({ canManage: true }, decided));
    (fetchManagedMatch as jest.Mock).mockResolvedValue(
      managedOf(decided, {
        serverSession: {
          status: "failed",
          serverId: "srv1",
          serverName: "CS2 #1",
          startedBy: "阿凱",
          createdAt: "2026-11-05T12:00:00.000Z",
          deadlineAt: "2026-11-05T12:10:00.000Z",
          scriptRunAt: null,
          rconSentAt: null,
          configFetchedAt: null,
          liveAt: null,
          endedAt: "2026-11-05T12:10:03.000Z",
          error: "伺服器沒有在期限內上線",
        },
      }),
    );
    (fetchMatchServers as jest.Mock).mockResolvedValue([
      { id: "srv1", name: "CS2 #1", inUse: false, lastCheckFailed: false },
      { id: "srv2", name: "CS2 #2", inUse: true, lastCheckFailed: false },
      { id: "srv3", name: "CS2 #3", inUse: false, lastCheckFailed: true },
    ]);
    await renderMatch();
    // Starting is the step of the status, in the middle of the room; the manual score stays below.
    const room = screen.getByRole("region", { name: "比賽室" });
    const select = within(room).getByRole("combobox", { name: "伺服器" });
    expect(within(select).getByRole("option", { name: "CS2 #1" })).toBeInTheDocument();
    expect(within(select).queryByRole("option", { name: "CS2 #2" })).not.toBeInTheDocument();
    // A server whose last health check failed is still offered, marked.
    const failed = within(select).getByRole("option", { name: "CS2 #3（最近檢查失敗）" });
    expect(failed).not.toBeDisabled();
    expect(within(room).getByText("使用中，暫時不能選：CS2 #2")).toBeInTheDocument();
    expect(within(room).getByRole("alert")).toHaveTextContent("上一次開打失敗：伺服器沒有在期限內上線");
    expect(within(room).getByRole("button", { name: "開打" })).toBeInTheDocument();
    const manage = screen.getByRole("region", { name: "管理" });
    expect(within(manage).getByRole("checkbox", { name: /確認以這個比分結束比賽/ })).toBeRequired();
  });

  it("shows the score and everyone's numbers to visitors, without the way in", async () => {
    const live = {
      playerId: "a",
      name: "阿強",
      team: "A",
      kills: 9,
      deaths: 4,
      assists: 3,
      damage: 1200,
      roundsPlayed: 12,
      adr: 100,
      headshotPercent: 50,
      kdDiff: 5,
      kdRatio: 2.25,
      kastPercent: 75,
      multiKillRounds: 2,
      headshotKills: 4,
      multiKills: { 2: 2, 3: 0, 4: 0, 5: 0 },
      clutches: 0,
      firstKills: 1,
      firstDeaths: 0,
      tradeKills: 0,
      mvp: 2,
      swing: null,
    };
    (fetchMatchDetail as jest.Mock).mockResolvedValue({
      ...teamed(base, { A: "紅龍", B: "B 隊" }),
      status: "in_game",
      server: {
        serverName: "CS2 #1",
        scoreA: 7,
        scoreB: 5,
        winner: null,
        resultSource: null,
        liveAt: "2026-11-05T12:05:00.000Z",
        completedAt: null,
      },
      stats: [live],
    });
    await renderMatch();
    const panel = screen.getByRole("region", { name: "比賽" });
    expect(panel).toHaveTextContent("比賽進行中。");
    expect(within(panel).getByLabelText("紅龍 7 比 B 隊 5")).toBeInTheDocument();
    expect(within(panel).queryByRole("link", { name: "進入遊戲" })).not.toBeInTheDocument();
    expect(screen.queryByText(/登入後可看到/)).not.toBeInTheDocument();
    const teamA = screen.getByRole("region", { name: "紅龍" });
    expect(within(teamA).getByText("阿強").closest("li")).toHaveTextContent(
      "9 / 4 / 3（擊殺／死亡／助攻）・ADR 100・爆頭 50%",
    );
  });

  it("puts each team's name over its own score, whole even when long", async () => {
    const names = { A: "哥白尼的哥哥", B: "ChiFanHuangDDAChiFan" };
    (fetchMatchDetail as jest.Mock).mockResolvedValue({
      ...teamed(base, names),
      status: "completed",
      server: {
        serverName: "CS2 #1",
        scoreA: 13,
        scoreB: 2,
        winner: "A",
        resultSource: "server",
        liveAt: "2026-11-05T12:05:00.000Z",
        completedAt: "2026-11-05T12:50:00.000Z",
      },
    });
    await renderMatch();
    const score = within(screen.getByRole("region", { name: "比賽" })).getByRole("img", {
      name: "哥白尼的哥哥 13 比 ChiFanHuangDDAChiFan 2",
    });
    const sides = [...score.querySelectorAll("[data-team-name]")].map((el) => [
      el.textContent,
      el.nextSibling?.textContent,
    ]);
    expect(sides).toEqual([
      ["哥白尼的哥哥", "13"],
      ["ChiFanHuangDDAChiFan", "2"],
    ]);
    expect(score.querySelectorAll("[data-team-name]")[0]).toHaveClass("text-ink");
    expect(score.querySelectorAll("[data-team-name]")[1]).toHaveClass("text-ink-secondary");
  });

  it("gives a player of the match the way in", async () => {
    const waiting: MatchDetail = {
      ...teamed(),
      status: "server_ready",
      server: {
        serverName: "CS2 #1",
        scoreA: null,
        scoreB: null,
        winner: null,
        resultSource: null,
        liveAt: null,
        completedAt: null,
      },
    };
    (fetchViewerMatch as jest.Mock).mockResolvedValue(
      viewer(
        {
          entryId: "e1",
          connect: {
            address: "cs.example.com:27015",
            password: "pw123",
            url: "steam://connect/cs.example.com:27015/pw123",
          },
        },
        waiting,
      ),
    );
    await renderMatch();
    const panel = screen.getByRole("region", { name: "比賽" });
    expect(within(panel).getByRole("link", { name: "進入遊戲" })).toHaveAttribute(
      "href",
      "steam://connect/cs.example.com:27015/pw123",
    );
    expect(panel).toHaveTextContent("connect cs.example.com:27015; password pw123");
    expect(panel).toHaveTextContent("請先開啟 CS2，進到主選單後再按「進入遊戲」");
  });

  describe("the scoreboard once completed (spec 賽後成績表)", () => {
    const done: MatchDetail = {
      ...teamed(),
      status: "completed",
      server: {
        serverName: "CS2 #1",
        scoreA: 13,
        scoreB: 13,
        winner: null,
        resultSource: "server",
        liveAt: "2026-11-05T12:05:00.000Z",
        completedAt: "2026-11-05T12:50:00.000Z",
      },
    };
    const stat = (playerId: string, name: string, team: "A" | "B", kills: number, adr = 76.9) => ({
      playerId,
      name,
      team,
      kills,
      deaths: 10,
      assists: 2,
      damage: 2000,
      roundsPlayed: 26,
      adr,
      headshotPercent: 40,
      kdDiff: kills - 10,
      kdRatio: kills / 10,
      kastPercent: 70,
      multiKillRounds: 3,
      headshotKills: 6,
      multiKills: { 2: 1, 3: 0, 4: 0, 5: 0 },
      clutches: 1,
      firstKills: 2,
      firstDeaths: 1,
      tradeKills: 0,
      mvp: 1,
      swing: null as number | null,
    });
    const stats = [
      { ...stat("a", "阿強", "A", 15), swing: 3.2 },
      stat("c", "訪客C", "B", 12, 60),
      stat("b", "小明", "B", 8, 90),
    ];
    const rowNames = (table: HTMLElement) =>
      within(table)
        .getAllByRole("row")
        .slice(1)
        .map((row) => within(row).getByRole("rowheader").textContent);

    it("puts the numbers in each team's table, not beside the players in the room", async () => {
      (fetchViewerMatch as jest.Mock).mockResolvedValue({ ...viewer({}, done), stats });
      await renderMatch();
      expect(screen.getByRole("region", { name: "比賽" })).toHaveTextContent("平手");
      const teamA = screen.getByRole("region", { name: "A 隊" });
      expect(within(teamA).getByText("阿強").closest("li")).not.toHaveTextContent("ADR");

      const board = screen.getByRole("region", { name: "成績" });
      const tableA = within(board).getByRole("table", { name: /A 隊每位玩家的成績/ });
      const row = within(tableA).getByRole("row", { name: /阿強/ });
      // SWING leads the row and is coloured by its tier (+3.2% is green).
      expect(row).toHaveTextContent("阿強+3.2%15102+51.5076.940%70%2131");
      expect(row.querySelector("[data-swing-tier]")).toHaveAttribute("data-swing-tier", "good");
      expect(row.querySelector("[data-swing-tier]")).toHaveClass("text-success");
      // B has no SWING, so it sorts by ADR, high to low.
      const tableB = within(board).getByRole("table", { name: /B 隊每位玩家的成績/ });
      expect(rowNames(tableB)).toEqual(["小明", "訪客C"]);
      expect(within(tableB).getByRole("columnheader", { name: /每回合平均傷害/ })).toHaveAttribute(
        "aria-sort",
        "descending",
      );
      expect(within(tableB).getAllByText("沒有資料").length).toBeGreaterThan(0);
      expect(screen.queryByRole("link", { name: "下載 demo" })).not.toBeInTheDocument();
    });

    it("sorts one team by the URL and keeps the other team's order in its links", async () => {
      (fetchViewerMatch as jest.Mock).mockResolvedValue({ ...viewer({}, done), stats });
      await renderMatch({ sortB: "kills", dirB: "desc" });
      const tableB = screen.getByRole("table", { name: /B 隊每位玩家的成績/ });
      expect(rowNames(tableB)).toEqual(["訪客C", "小明"]);
      const kills = within(tableB).getByRole("link", { name: "擊殺" });
      expect(kills).toHaveAttribute("href", "/matches/m1?sortA=swing&dirA=desc&sortB=kills&dirB=asc#scoreboard-B");
      const tableA = screen.getByRole("table", { name: /A 隊每位玩家的成績/ });
      expect(within(tableA).getByRole("link", { name: "每回合平均傷害" })).toHaveAttribute(
        "href",
        "/matches/m1?sortA=adr&dirA=desc&sortB=kills&dirB=desc#scoreboard-A",
      );
    });

    it("shows 「—」 for what an older demo result does not have", async () => {
      (fetchViewerMatch as jest.Mock).mockResolvedValue({
        ...viewer({}, { ...done, server: { ...done.server!, resultSource: "demo" } }),
        stats,
        statsDetail: "basic",
      });
      await renderMatch();
      const row = within(screen.getByRole("table", { name: /A 隊每位玩家的成績/ })).getByRole("row", {
        name: /阿強/,
      });
      expect(row).not.toHaveTextContent("70%");
      expect(within(row).getAllByText("沒有資料")).toHaveLength(5);
      expect(screen.getByRole("region", { name: "成績" })).toHaveTextContent("要等這場的 demo 解析完成後才有");
    });

    it("shows visitors the same tables, with nothing about signing in", async () => {
      (fetchMatchDetail as jest.Mock).mockResolvedValue({ ...done, stats });
      await renderMatch();
      const board = screen.getByRole("region", { name: "成績" });
      expect(board).not.toHaveTextContent("登入");
      expect(within(board).getAllByRole("table")).toHaveLength(2);
    });

    it("has no scoreboard for a match completed without a score", async () => {
      const closed = {
        ...done,
        server: { ...done.server!, scoreA: null, scoreB: null, resultSource: "closed" as const },
      };
      (fetchViewerMatch as jest.Mock).mockResolvedValue({ ...viewer({}, closed), stats });
      await renderMatch();
      expect(screen.getByRole("region", { name: "比賽" })).toHaveTextContent("未記錄比分");
      expect(screen.queryByRole("region", { name: "成績" })).not.toBeInTheDocument();
    });
  });

  it("offers the demo download to whoever the backend allows, once completed", async () => {
    const done: MatchDetail = {
      ...teamed(),
      status: "completed",
      server: {
        serverName: "CS2 #1",
        scoreA: 13,
        scoreB: 9,
        winner: "A",
        resultSource: "server",
        liveAt: "2026-11-05T12:05:00.000Z",
        completedAt: "2026-11-05T12:50:00.000Z",
      },
    };
    (fetchViewerMatch as jest.Mock).mockResolvedValue(viewer({ canDownloadDemo: true }, done));
    await renderMatch();
    const link = screen.getByRole("link", { name: "下載 demo" });
    expect(link).toHaveAttribute("href", "/matches/m1/demo");
    expect(link).toHaveAttribute("download");
  });
});
