import { cleanup, render, screen, within } from "@testing-library/react";
import { fetchWall, fetchWallContributions, fetchWallThread } from "@/lib/member-session";
import { removePlayerCards } from "@/test-fixtures/player-cards";
import type { PlayerIdentityView } from "@/types/identity";
import type { WallAccess, WallContribution, WallListItem, WallReply, WallThread } from "@/types/wall";
import WallPage, { metadata } from "./page";
import WallThreadPage, { generateMetadata } from "./[id]/page";
import WallContributionsPage, { metadata as contributionsMetadata } from "./contributions/page";

jest.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
  useRouter: () => ({ replace: jest.fn() }),
}));
jest.mock("@/lib/member-session", () => ({
  fetchWall: jest.fn(),
  fetchWallThread: jest.fn(),
  fetchWallContributions: jest.fn(),
}));
jest.mock("@/app/wall/actions", () => ({
  postWallAction: jest.fn(),
  replyWallAction: jest.fn(),
  voteWallAction: jest.fn(),
  reportWallAction: jest.fn(),
  revealWallAction: jest.fn(),
}));

const ming: PlayerIdentityView = {
  kind: "member",
  nickname: "阿明",
  faceUrl: null,
  memberTitle: null,
  frame: null,
  cardRef: "11111111-1111-4111-8111-111111111111",
};
const named = (nickname: string) => ({ kind: "member" as const, identity: { ...ming, nickname } });
const anonymous = (label: string) => ({ kind: "anonymous" as const, label });

const access = (overrides: Partial<WallAccess> = {}): WallAccess => ({
  posting: "allowed",
  voting: "allowed",
  reporting: "allowed",
  postsLeftToday: 5,
  repliesLeftToday: 10,
  reportsLeftToday: 5,
  ...overrides,
});

const post = (overrides: Partial<WallListItem> = {}): WallListItem => ({
  id: "p1",
  kind: "wish",
  text: "希望辦一次 Spa 耐久賽",
  author: named("阿明"),
  mine: false,
  createdAt: "2026-12-29T04:00:00.000Z",
  status: "open",
  adoptedAt: null,
  news: null,
  likes: 3,
  dislikes: 1,
  myVote: null,
  replyCount: 2,
  freshness: "older",
  contested: false,
  reported: false,
  canReveal: false,
  size: "small",
  ...overrides,
});

const reply = (overrides: Partial<WallReply> = {}): WallReply => ({
  id: "r1",
  text: "我也想",
  author: named("小華"),
  isOriginalPoster: false,
  mine: false,
  createdAt: "2026-12-29T05:00:00.000Z",
  rewarded: false,
  quote: null,
  reported: false,
  ...overrides,
});

async function wall(items: WallListItem[] | null, query: Record<string, string> = {}, rest: object = {}) {
  (fetchWall as jest.Mock).mockResolvedValue(
    items && { items, total: items.length, page: 1, pageSize: 20, access: access(), ...rest },
  );
  render(await WallPage({ searchParams: Promise.resolve(query) } as PageProps<"/wall">));
}

async function thread(data: Partial<WallThread> | "signed-out" | "not-found", query: Record<string, string> = {}) {
  (fetchWallThread as jest.Mock).mockResolvedValue(
    typeof data === "string" ? data : { post: post(), replies: [], access: access(), ...data },
  );
  render(
    await WallThreadPage({
      params: Promise.resolve({ id: "p1" }),
      searchParams: Promise.resolve(query),
    } as PageProps<"/wall/[id]">),
  );
}

async function contributions(items: WallContribution[] | null, rest: object = {}) {
  (fetchWallContributions as jest.Mock).mockResolvedValue(
    items && { items, total: items.length, page: 1, pageSize: 20, ...rest },
  );
  render(await WallContributionsPage({ searchParams: Promise.resolve({}) } as PageProps<"/wall/contributions">));
}

describe("/wall", () => {
  it("shows visitors only what it is and the way in, on all three pages", async () => {
    await wall(null);
    await thread("signed-out");
    await contributions(null);
    expect(screen.getAllByRole("heading", { name: "塗鴉牆" })).toHaveLength(3);
    expect(screen.getAllByRole("link", { name: /會員登入/ })).toHaveLength(3);
    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.queryByRole("form")).toBeNull();
  });

  it("lists each message with its writer, badges, votes, replies and Taiwan time", async () => {
    await wall([
      post({ status: "adopted", contested: true, freshness: "new", mine: true }),
      post({ id: "p2", kind: "chat", text: "<b>hi</b>", author: anonymous("匿名"), replyCount: 0 }),
      post({ id: "p3", author: { kind: "deleted" }, status: "done" }),
    ]);
    removePlayerCards();
    const items = within(screen.getByRole("list", { name: "留言" })).getAllByRole("listitem");
    expect(items).toHaveLength(3);
    for (const text of ["阿明", "許願", "已採納", "有爭議", "新留言", "你的留言", "2 則回覆", "2026/12/29 12:00"]) {
      expect(within(items[0]).getByText(text)).toBeInTheDocument();
    }
    expect(within(items[0]).getByRole("link", { name: "希望辦一次 Spa 耐久賽" })).toHaveAttribute("href", "/wall/p1");
    expect(within(items[0]).getByRole("button", { name: /讚\s*3/ })).toHaveAttribute("aria-pressed", "false");
    expect(within(items[0]).queryByRole("button", { name: /編輯|刪除/ })).toBeNull();
    expect(within(items[1]).getByText("匿名")).toBeInTheDocument();
    expect(within(items[1]).getByText("<b>hi</b>")).toBeInTheDocument();
    expect(within(items[1]).queryByText("你的留言")).toBeNull();
    expect(within(items[2]).getByText("已離開的會員")).toBeInTheDocument();
    expect(within(items[2]).getByText("已實現")).toBeInTheDocument();
  });

  it("keeps kind, order and page in the URL", async () => {
    await wall([post()], { sort: "newest", page: "2" }, { total: 50, page: 2 });
    expect(fetchWall).toHaveBeenCalledWith({ kind: null, sort: "newest", page: 2 });
    const kinds = within(screen.getByRole("navigation", { name: "留言分類" }));
    expect(kinds.getByRole("link", { name: "全部" })).toHaveAttribute("aria-current", "page");
    expect(kinds.getByRole("link", { name: "許願" })).toHaveAttribute("href", "/wall?kind=wish&sort=newest");
    expect(screen.getByRole("link", { name: "熱門" })).toHaveAttribute("href", "/wall");
    const pager = within(screen.getByRole("navigation", { name: "留言分頁" }));
    expect(pager.getByRole("link", { name: "上一頁" })).toHaveAttribute("href", "/wall?sort=newest");
    expect(pager.getByRole("link", { name: "下一頁" })).toHaveAttribute("href", "/wall?sort=newest&page=3");
  });

  it("tells the writer what cannot be undone, who sees them and how many are left", async () => {
    await wall([]);
    expect(screen.getByText("還沒有人留言，來寫第一則吧。")).toBeInTheDocument();
    const form = within(screen.getByRole("form", { name: "發表留言" }));
    expect(form.getByText(/送出後不能修改或刪除。今天還能發表 5 則留言/)).toBeInTheDocument();
    expect(form.getByRole("checkbox", { name: "匿名" })).toHaveAccessibleDescription(
      "管理員看得到你是誰；被採納得到的點數會計入傳奇榜",
    );
    expect(form.getByRole("checkbox", { name: "匿名" })).not.toBeChecked();
    expect(form.getByRole("radio", { name: /閒聊/ })).toBeChecked();
    expect(screen.getByRole("link", { name: "貢獻牆" })).toHaveAttribute("href", "/wall/contributions");
  });

  it.each([
    [{ posting: "paused" as const }, "塗鴉牆留言目前暫停"],
    [{ posting: "denied" as const }, "目前的角色不能在塗鴉牆留言"],
    [{ postsLeftToday: 0 }, "今天的留言次數已用完，明天可以再發。"],
  ])("disables writing and says why (%o)", async (overrides, reason) => {
    await wall([post()], {}, { access: access(overrides) });
    expect(screen.getByRole("note")).toHaveTextContent(reason);
    expect(screen.getByRole("button", { name: "留言" })).toBeDisabled();
    expect(screen.getByRole("button", { name: /讚/ })).toBeEnabled();
  });

  it("disables voting and says why", async () => {
    await wall([post()], {}, { access: access({ voting: "paused" }) });
    expect(screen.getByRole("note")).toHaveTextContent("塗鴉牆按讚目前暫停");
    expect(screen.getByRole("button", { name: /讚/ })).toBeDisabled();
  });
});

describe("/wall/[id]", () => {
  it("is a real 404 for an unknown or removed message", async () => {
    await expect(thread("not-found")).rejects.toThrow("NOT_FOUND");
  });

  it("shows the replies with their marks and quotes, never the points", async () => {
    await thread({
      post: post({ status: "done", news: { id: "n1", title: "v2.5.0" } }),
      replies: [
        reply({ rewarded: true }),
        reply({ id: "r2", author: named("阿明"), isOriginalPoster: true, mine: true }),
        reply({
          id: "r3",
          author: anonymous("匿名 1"),
          quote: { author: named("小華"), excerpt: "我也想" },
        }),
        reply({ id: "r4", author: { kind: "deleted" }, quote: { author: null, excerpt: "" }, reported: true }),
      ],
    });
    removePlayerCards();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("希望辦一次 Spa 耐久賽");
    expect(screen.getByRole("link", { name: "v2.5.0" })).toHaveAttribute("href", "/news/n1");
    const items = within(screen.getByRole("list", { name: "回覆" })).getAllByRole("listitem");
    expect(within(items[0]).getByText("有貢獻")).toBeInTheDocument();
    expect(within(items[0]).queryByText("原 PO")).toBeNull();
    expect(within(items[1]).getByText("原 PO")).toBeInTheDocument();
    expect(within(items[1]).getByText("你的回覆")).toBeInTheDocument();
    expect(within(items[2]).getByText("匿名 1")).toBeInTheDocument();
    expect(within(items[2]).getByText("小華：我也想")).toBeInTheDocument();
    expect(within(items[2]).queryByRole("button", { name: /玩家名片/ })).toBeNull();
    expect(within(items[3]).getByText("已離開的會員")).toBeInTheDocument();
    expect(within(items[3]).getByText("已刪除的回覆")).toBeInTheDocument();
    expect(within(items[3]).getByText("已檢舉")).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/\d+ 點/);
  });

  it("says 原 PO once for an anonymous writer replying anonymously", async () => {
    await thread({ replies: [reply({ author: anonymous("原 PO"), isOriginalPoster: true })] });
    expect(within(screen.getByRole("list", { name: "回覆" })).getAllByText("原 PO")).toHaveLength(1);
  });

  it("quotes through the URL, so it needs no JavaScript, and names each reply's report", async () => {
    await thread({ replies: [reply({ id: "r2", text: "加一" })] }, { quote: "r2" });
    expect(screen.getByRole("link", { name: /引用.*小華的回覆/ })).toHaveAttribute("href", "/wall/p1?quote=r2#reply");
    expect(document.querySelector('input[name="quoteReplyId"]')).toHaveValue("r2");
    expect(document.querySelector("[data-quoting]")).toHaveTextContent("小華：加一");
    expect(screen.getByRole("link", { name: "不引用" })).toHaveAttribute("href", "/wall/p1#reply");
    expect(screen.getByRole("button", { name: /檢舉.*小華的回覆/ })).toBeEnabled();
    expect(screen.getByRole("button", { name: /檢舉.*這則留言/ })).toBeEnabled();
  });

  it("ignores a quote that is not in this thread", async () => {
    await thread({ replies: [reply()] }, { quote: "elsewhere" });
    expect(document.querySelector('input[name="quoteReplyId"]')).toBeNull();
  });

  it("lets one report one's own message, and says why nothing can be reported", async () => {
    await thread({ post: post({ mine: true }) });
    expect(screen.getByText(/想刪除自己的留言時/)).toBeInTheDocument();
    cleanup();
    await thread({ access: access({ reporting: "denied", repliesLeftToday: 0 }) });
    expect(screen.getByRole("button", { name: /檢舉.*這則留言/ })).toBeDisabled();
    const notes = screen.getAllByRole("note").map((note) => note.textContent);
    expect(notes).toEqual(["目前的角色不能檢舉塗鴉牆", "今天的回覆次數已用完，明天可以再發。"]);
  });

  it("offers 公開暱稱 only when the backend allows it, behind a confirmation", async () => {
    await thread({ post: post({ mine: true, author: anonymous("匿名"), status: "adopted", canReveal: true }) });
    const open = screen.getByRole("button", { name: "公開我的暱稱" });
    const dialog = document.getElementById(open.getAttribute("popovertarget")!)!;
    expect(dialog).toHaveTextContent("不能再改回匿名");
    expect(dialog).toHaveTextContent("標示「原 PO」的回覆");
    expect(within(dialog).getByRole("button", { name: "確認公開", hidden: true })).toHaveAttribute("type", "submit");
    cleanup();
    await thread({ post: post({ mine: true, author: anonymous("匿名"), status: "open" }) });
    expect(screen.queryByRole("button", { name: "公開我的暱稱" })).toBeNull();
  });
});

describe("/wall/contributions", () => {
  it("lists adopted wishes with date, state, news and who helped, without points", async () => {
    await contributions([
      {
        ...post({ status: "done", adoptedAt: "2026-12-29T16:30:00.000Z", news: { id: "n1", title: "v2.5.0" } }),
        contributors: [named("小華"), anonymous("匿名 1")],
      },
      {
        ...post({ id: "p2", status: "adopted", adoptedAt: "2026-12-01T00:00:00.000Z", author: anonymous("匿名") }),
        contributors: [],
      },
    ]);
    removePlayerCards();
    const [first, second] = [...screen.getByRole("list", { name: "被採納的許願" }).children] as HTMLElement[];
    for (const text of ["2026-12-30", "已實現", "阿明", "小華", "匿名 1"]) {
      expect(within(first).getByText(text)).toBeInTheDocument();
    }
    expect(within(first).getByRole("link", { name: "v2.5.0" })).toHaveAttribute("href", "/news/n1");
    expect(within(second).getByText("已採納")).toBeInTheDocument();
    expect(within(second).getByText("匿名")).toBeInTheDocument();
    expect(within(second).queryByText("有貢獻：")).toBeNull();
    expect(screen.getByRole("main").textContent).not.toContain("點");
    expect(screen.getByRole("link", { name: "回到塗鴉牆" })).toHaveAttribute("href", "/wall");
  });

  it("says when nothing was adopted yet", async () => {
    await contributions([]);
    expect(screen.getByText("還沒有許願被採納。")).toBeInTheDocument();
  });
});

describe("link previews", () => {
  it("are fixed words, kept out of search, and never read the message", async () => {
    (fetchWallThread as jest.Mock).mockClear();
    const single = await generateMetadata({
      params: Promise.resolve({ id: "p1" }),
      searchParams: Promise.resolve({}),
    } as PageProps<"/wall/[id]">);
    expect(fetchWallThread).not.toHaveBeenCalled();
    for (const data of [metadata, contributionsMetadata, single]) {
      expect(data.robots).toEqual({ index: false });
      expect(data.openGraph).toMatchObject({ siteName: "XenoPhobiA" });
    }
    expect(single.openGraph).toMatchObject({ title: "塗鴉牆留言 | XenoPhobiA", url: "/wall/p1" });
  });
});
