import { render, screen, within } from "@testing-library/react";
import { fetchMemberQueue } from "@/lib/member-session";
import { fetchCsMaps, fetchLiveScrims, fetchPublicQueue, fetchRecentScrims } from "@/lib/public-content-client";
import type { QueueView } from "@/types/queue";
import QueuePage from "./page";

const mockRefresh = jest.fn();
const mockPush = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh: mockRefresh, push: mockPush }) }));
jest.mock("@/lib/member-session", () => ({ fetchMemberQueue: jest.fn() }));
jest.mock("@/lib/public-content-client", () => ({
  fetchPublicQueue: jest.fn(),
  fetchCsMaps: jest.fn(),
  fetchLiveScrims: jest.fn(),
  fetchRecentScrims: jest.fn(),
}));
// match-forms (ActionButton) imports the match actions, which need a Next request scope.
jest.mock("@/app/matches/actions", () => ({ createMatchAction: jest.fn() }));
// The forms post to Server Actions; the page only needs them to exist.
jest.mock("./actions", () =>
  Object.fromEntries(
    [
      "acceptPopAction",
      "acceptQueueInviteAction",
      "createQueuePartyAction",
      "declinePopAction",
      "declineQueueInviteAction",
      "dequeueAction",
      "enqueueAction",
      "inviteToQueuePartyAction",
      "kickQueueMemberAction",
      "leaveQueuePartyAction",
      "withdrawQueueInviteAction",
    ].map((name) => [name, jest.fn()]),
  ),
);

const base: QueueView = {
  enabled: true,
  access: "allowed",
  pool: { players: 3, parties: 2 },
  needed: 7,
  servers: { state: "available", available: 1 },
  waitingForServer: false,
  serversDown: false,
  party: null,
  invites: [],
  pop: null,
  match: null,
  friends: [],
};

beforeEach(() => {
  jest.clearAllMocks();
  (fetchPublicQueue as jest.Mock).mockResolvedValue({
    enabled: true,
    players: 7,
    needed: 3,
    servers: { state: "available", available: 1 },
  });
  (fetchCsMaps as jest.Mock).mockResolvedValue([]);
  (fetchLiveScrims as jest.Mock).mockResolvedValue([]);
  (fetchRecentScrims as jest.Mock).mockResolvedValue([]);
});

describe("/games/cs2/queue", () => {
  it("shows visitors the count and a sign-in button, never a name, under the CS2 tabs", async () => {
    (fetchMemberQueue as jest.Mock).mockResolvedValue(null);
    render(await QueuePage());
    const lobby = screen.getByRole("region", { name: "內戰大廳" });
    expect(lobby).toHaveTextContent("排隊中 7 人");
    expect(lobby).toHaveTextContent("還差 3 人成局");
    expect(lobby).toHaveTextContent("可以開局・可開 1 場");
    expect(screen.getByRole("region", { name: "近期比賽" })).toHaveTextContent("還沒有完成的比賽");
    // The lobby's main button, and nowhere else on the page.
    const signIn = screen.getByRole("link", { name: "登入會員後排隊" });
    expect(signIn).toHaveAttribute("href", "/member/login");
    expect(lobby).toContainElement(signIn);
    const tabs = screen.getByRole("navigation", { name: "Counter-Strike 2" });
    expect(within(tabs).getByRole("link", { name: "排隊" })).toHaveAttribute("aria-current", "page");
  });

  it("asks a member without Steam to link it first", async () => {
    (fetchMemberQueue as jest.Mock).mockResolvedValue({ ...base, access: "no-steam" });
    render(await QueuePage());
    expect(screen.getByText("排隊前要先在會員專區綁定 Steam。")).toBeInTheDocument();
    const linkSteam = screen.getByRole("link", { name: /綁定 Steam/ });
    expect(linkSteam).toHaveAccessibleName("前往綁定 Steam");
    expect(linkSteam).toHaveAttribute("href", "/member");
    expect(screen.getByRole("region", { name: "內戰大廳" })).toContainElement(linkSteam);
    expect(screen.queryByRole("button", { name: "建立排隊小隊" })).not.toBeInTheDocument();
  });

  it.each(["allowed", "paused"] as const)(
    "has no button in the lobby for a member whose access is %s",
    async (access) => {
      (fetchMemberQueue as jest.Mock).mockResolvedValue({ ...base, access, enabled: access !== "paused" });
      render(await QueuePage());
      expect(within(screen.getByRole("region", { name: "內戰大廳" })).queryByRole("link")).not.toBeInTheDocument();
      expect(screen.queryByRole("link", { name: /登入會員後排隊|綁定 Steam/ })).not.toBeInTheDocument();
    },
  );

  it("offers a member with no party to create one, and shows invitations", async () => {
    (fetchMemberQueue as jest.Mock).mockResolvedValue({
      ...base,
      invites: [{ id: "i1", partyId: "p1", from: { memberId: "m2", nickname: "小華" }, size: 2 }],
    });
    render(await QueuePage());
    expect(screen.getByRole("button", { name: "建立排隊小隊" })).toBeInTheDocument();
    expect(screen.getByText("小華 的小隊（2 人）")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "加入" })).toBeInTheDocument();
  });

  it("shows a queued leader the wait, the pool and 離開排隊, waiting for a server", async () => {
    (fetchMemberQueue as jest.Mock).mockResolvedValue({
      ...base,
      waitingForServer: true,
      pool: { players: 10, parties: 4 },
      party: {
        id: "p1",
        isLeader: true,
        members: [
          { memberId: "m1", nickname: "小明", isLeader: true },
          { memberId: "m2", nickname: "小華", isLeader: false },
        ],
        queuedAt: "2026-11-22T13:30:00.000Z",
        invites: [],
      },
    });
    render(await QueuePage());
    const members = screen.getByRole("list", { name: "小隊成員" });
    expect(
      within(members)
        .getAllByRole("listitem")
        .map((li) => li.textContent),
    ).toEqual(["小明隊長", "小華"]);
    expect(screen.getByRole("status")).toHaveTextContent("排隊中・等待伺服器");
    expect(screen.getByRole("status")).toHaveTextContent("2026/11/22 21:30 開始排隊・池中 10 人");
    expect(screen.getByRole("button", { name: "離開排隊" })).toBeInTheDocument();
    // Members cannot be removed or invited while queued.
    expect(screen.queryByRole("button", { name: "移出" })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/邀請好友/)).not.toBeInTheDocument();
  });

  it("says the servers are being repaired, to a member not queued and on a queued party's status", async () => {
    (fetchMemberQueue as jest.Mock).mockResolvedValue({ ...base, serversDown: true });
    const { unmount } = render(await QueuePage());
    expect(screen.getByRole("note")).toHaveTextContent("內戰伺服器維修中，修好後才會成局。");
    expect(screen.getByRole("button", { name: "建立排隊小隊" })).toBeInTheDocument();
    unmount();

    (fetchMemberQueue as jest.Mock).mockResolvedValue({
      ...base,
      serversDown: true,
      waitingForServer: true,
      party: {
        id: "p1",
        isLeader: true,
        members: [{ memberId: "m1", nickname: "小明", isLeader: true }],
        queuedAt: "2026-11-22T13:30:00.000Z",
        invites: [],
      },
    });
    render(await QueuePage());
    expect(screen.getByRole("status")).toHaveTextContent("排隊中・伺服器維修中");
    expect(screen.getByRole("status")).toHaveTextContent("內戰伺服器維修中，修好後才會成局。");
    expect(screen.getByRole("status")).not.toHaveTextContent("等待伺服器");
    expect(screen.getByRole("button", { name: "離開排隊" })).toBeInTheDocument();
  });

  it("has no repair notice while merely waiting for a free server", async () => {
    (fetchMemberQueue as jest.Mock).mockResolvedValue({ ...base, waitingForServer: true });
    render(await QueuePage());
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
    expect(screen.queryByText(/維修中/)).not.toBeInTheDocument();
  });

  it("shows a pop with everyone in it and accept / decline", async () => {
    (fetchMemberQueue as jest.Mock).mockResolvedValue({
      ...base,
      party: {
        id: "p1",
        isLeader: true,
        members: [{ memberId: "m1", nickname: "小明", isLeader: true }],
        queuedAt: "2026-11-22T13:30:00.000Z",
        invites: [],
      },
      pop: {
        id: "pop1",
        expiresAt: "2026-11-22T13:31:00.000Z",
        accepted: false,
        seats: [
          { nickname: "小明", accepted: false },
          { nickname: "阿強", accepted: true },
        ],
      },
    });
    render(await QueuePage());
    expect(screen.getByRole("heading", { name: "找到對戰了" })).toBeInTheDocument();
    expect(screen.getByText(/1 \/ 2 人已接受/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "接受" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "拒絕" })).toBeInTheDocument();
    const players = screen.getByRole("list", { name: "這次對戰的玩家" });
    expect(
      within(players)
        .getAllByRole("listitem")
        .map((li) => li.textContent),
    ).toEqual(["小明等待中", "阿強已接受"]);
  });

  it("links to the member's queue match once it is made", async () => {
    (fetchMemberQueue as jest.Mock).mockResolvedValue({ ...base, match: { id: "m9", title: "排隊對戰 11/22 21:30" } });
    render(await QueuePage());
    expect(screen.getByRole("link", { name: /前往比賽室/ })).toHaveAttribute("href", "/matches/m9");
    expect(mockPush).toHaveBeenCalledWith("/matches/m9");
  });

  it("puts the lobby first, the member's queue in the middle and the matches last", async () => {
    (fetchMemberQueue as jest.Mock).mockResolvedValue(base);
    (fetchRecentScrims as jest.Mock).mockResolvedValue([
      {
        id: "m1",
        title: "週五內戰",
        party: null,
        mapName: "Mirage",
        teams: { A: "紅龍", B: "藍鯨" },
        scoreA: 13,
        scoreB: 8,
        winner: "A",
        completedAt: "2026-11-22T13:00:00.000Z",
      },
    ]);
    (fetchLiveScrims as jest.Mock).mockRejectedValue(new Error("down"));
    render(await QueuePage());
    // The member's view decides the lobby's numbers; the public read is not needed.
    expect(fetchPublicQueue).not.toHaveBeenCalled();
    const lobby = screen.getByRole("region", { name: "內戰大廳" });
    expect(lobby).toHaveTextContent("排隊中 3 人");
    expect(lobby).toHaveTextContent("還差 7 人成局");
    const create = screen.getByRole("button", { name: "建立排隊小隊" });
    const recent = screen.getByRole("region", { name: "近期比賽" });
    expect(lobby.compareDocumentPosition(create) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(create.compareDocumentPosition(recent) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(recent).toHaveTextContent("紅龍 13 : 8 藍鯨");
    // A failed live read leaves 進行中 out; the rest still shows.
    expect(screen.queryByRole("region", { name: "進行中" })).not.toBeInTheDocument();
  });
});
