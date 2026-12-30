import { cleanup, render, screen, within } from "@testing-library/react";
import { fetchDrawHistory } from "@/lib/member-session";
import { fetchDrawPool, fetchDrawPools, fetchDrawPreview } from "@/lib/public-content-client";
import { DRAW_CANVAS, drawPool, drawPreview, visitorPool } from "@/test-fixtures/avatar-draw";
import type { DrawHistory, DrawPool, DrawPools, DrawPreview } from "@/types/avatar-draw";
import DrawPoolPage, { generateMetadata } from "./[id]/page";
import DrawCollectionPage from "./collection/page";
import DrawPoolsPage from "./page";

jest.mock("@/lib/member-session", () => ({ fetchDrawHistory: jest.fn() }));
jest.mock("@/lib/public-content-client", () => ({
  fetchDrawPool: jest.fn(),
  fetchDrawPools: jest.fn(),
  fetchDrawPreview: jest.fn(),
}));
jest.mock("@/app/shop/draws/actions", () => ({ drawAvatarPartAction: jest.fn() }));
jest.mock("next/navigation", () => ({
  notFound: jest.fn(() => {
    throw new Error("not found");
  }),
}));

const HISTORY: DrawHistory = {
  items: [
    {
      id: "d2",
      poolTitle: "耶誕抽獎",
      number: 2,
      partName: "聖誕帽",
      rarity: "epic",
      method: "small",
      price: 2,
      createdAt: "2026-12-25T04:00:00.000Z",
    },
  ],
  total: 21,
  page: 1,
  pageSize: 20,
};

const pools = (over: Partial<DrawPools> = {}): DrawPools => ({
  pools: [],
  others: [],
  spotlight: null,
  collection: { partCount: 5, ownedCount: null },
  balance: null,
  canvas: DRAW_CANVAS,
  ...over,
});

async function renderList(over: Partial<DrawPools>, history: DrawHistory | null, query: Record<string, string> = {}) {
  (fetchDrawPools as jest.Mock).mockResolvedValue(pools(over));
  (fetchDrawHistory as jest.Mock).mockResolvedValue(history);
  render(
    await DrawPoolsPage({
      params: Promise.resolve({}),
      searchParams: Promise.resolve(query),
    } as PageProps<"/shop/draws">),
  );
}

const pageProps = (query: Record<string, string> = {}) =>
  ({
    params: Promise.resolve({ id: "xmas" }),
    searchParams: Promise.resolve(query),
  }) as PageProps<"/shop/draws/[id]">;

async function renderPool(
  pool: DrawPool | null,
  query: Record<string, string> = {},
  preview: DrawPreview | null = drawPreview(),
) {
  (fetchDrawPool as jest.Mock).mockResolvedValue(pool);
  (fetchDrawPreview as jest.Mock).mockResolvedValue(preview);
  render(await DrawPoolPage(pageProps(query)));
}

/** Another pool on the same page. */
const other = (id: string, over: Partial<DrawPool> = {}): DrawPool => ({ ...visitorPool(), id, title: id, ...over });

describe("/shop/draws", () => {
  it("puts one pool first, dressed, and the others in cards by state", async () => {
    await renderList(
      {
        pools: [other("髮型池", { kind: "slot", scopeName: "髮型" }), visitorPool()],
        others: [
          other("新年池", { status: "upcoming", startsAt: "2027-01-01T04:00:00.000Z", theme: "racing" }),
          other("萬聖池", { status: "ended", endsAt: "2026-11-01T15:59:00.000Z", theme: "later" }),
        ],
        spotlight: { poolId: "xmas", look: drawPreview({ outside: [{ slotLabel: "臉部飾品", name: "圓框" }] }) },
      },
      null,
    );
    const first = screen.getByRole("region", { name: "耶誕抽獎" });
    expect(first).toHaveTextContent("開放中");
    expect(first).toHaveTextContent("每抽 2 點・12/31 23:59 結束");
    expect(first).toHaveTextContent("3 個部件");
    expect(first).toHaveTextContent("不在獎池的部件");
    expect(first.querySelector("[data-avatar]")).toBeInTheDocument();
    expect(within(first).getByRole("link", { name: "查看獎池" })).toHaveAttribute("href", "/shop/draws/xmas");

    const cards = within(screen.getByRole("list", { name: "其他獎池" })).getAllByRole("link");
    expect(cards.map((card) => card.getAttribute("href"))).toEqual(
      ["髮型池", "新年池", "萬聖池"].map((id) => `/shop/draws/${encodeURIComponent(id)}`),
    );
    expect(cards[0]).toHaveTextContent("開放中部位：髮型");
    expect(cards[1]).toHaveTextContent("即將開放");
    expect(cards[1]).toHaveTextContent("1/1 12:00 開放");
    expect(cards[2]).toHaveTextContent("已結束");
    expect(cards[2]).toHaveTextContent("11/1 23:59 已結束");
    const art = cards.map((card) => card.querySelector("[data-pool-art]")?.getAttribute("data-pool-art"));
    // An unknown theme looks like the standard one.
    expect(art).toEqual(["festive", "racing", "standard"]);
    expect(screen.getByRole("link", { name: "首頁" })).toHaveAttribute("href", "/shop");
    expect(screen.getByRole("link", { name: "收藏圖鑑" })).toHaveAttribute("href", "/shop/draws/collection");
    expect(screen.queryByText("我的抽獎紀錄")).not.toBeInTheDocument();
    expect(screen.queryByText(/我的點數/)).not.toBeInTheDocument();
  });

  it("says when none is open, still listing the announced ones", async () => {
    await renderList({ others: [other("新年池", { status: "upcoming" })] }, null);
    expect(screen.getByText("目前沒有開放的獎池")).toBeInTheDocument();
    expect(document.querySelector("[data-draw-spotlight]")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "預告與已結束的獎池" })).toBeInTheDocument();
  });

  it("shows an uploaded key visual instead of the theme's art", async () => {
    await renderList({ pools: [other("a", { keyVisualUrl: "/media/images/kv.webp" })] }, null);
    const card = screen.getByRole("link", { name: /每抽 2 點/ });
    expect(card.querySelector("[data-pool-art] img")).toHaveAttribute("src", expect.stringMatching(/kv\.webp$/));
  });

  it("shows a member what they own and their own record, in pages", async () => {
    await renderList(
      {
        pools: [drawPool()],
        spotlight: { poolId: "xmas", look: null },
        balance: 12,
        collection: { partCount: 5, ownedCount: 2 },
      },
      HISTORY,
    );
    expect(screen.getByRole("region", { name: "耶誕抽獎" })).toHaveTextContent("收藏進度1 / 3");
    expect(screen.getByText(/我的點數/)).toHaveTextContent("我的點數 12 點");
    expect(screen.getByRole("link", { name: "抽取紀錄" })).toHaveAttribute("href", "#draw-history");
    const row = within(screen.getByRole("list", { name: "我的抽獎紀錄" })).getByRole("listitem");
    expect(row).toHaveTextContent("史詩聖誕帽耶誕抽獎・第 2 抽・小保底・2 點2026/12/25 12:00");
    expect(screen.getByRole("link", { name: "較早的紀錄" })).toHaveAttribute("href", "/shop/draws?page=2#draw-history");
    expect(fetchDrawHistory).toHaveBeenCalledWith(1);
  });

  it("reads the asked page, and page 1 for nonsense", async () => {
    await renderList({}, { ...HISTORY, page: 2 }, { page: "2" });
    expect(fetchDrawHistory).toHaveBeenLastCalledWith(2);
    await renderList({}, HISTORY, { page: "-1" });
    expect(fetchDrawHistory).toHaveBeenLastCalledWith(1);
  });
});

describe("/shop/draws/collection", () => {
  const renderCollection = async (over: Partial<DrawPools>) => {
    (fetchDrawPools as jest.Mock).mockResolvedValue(pools(over));
    render(await DrawCollectionPage());
  };

  it("lists every pool with the member's progress, linked to its parts, and the total once", async () => {
    await renderCollection({
      pools: [drawPool()],
      others: [other("萬聖池", { status: "ended", ownedCount: 2 })],
      collection: { partCount: 5, ownedCount: 2 },
    });
    const cards = within(screen.getByRole("list", { name: "獎池收藏" })).getAllByRole("link");
    expect(cards[0]).toHaveAttribute("href", "/shop/draws/xmas#draw-parts-section");
    expect(cards[0]).toHaveTextContent("1 / 3");
    expect(cards[1]).toHaveTextContent("已結束");
    expect(cards[1]).toHaveTextContent("2 / 3");
    expect(screen.getByText("2 / 5")).toBeInTheDocument();
  });

  it("gives visitors the counts and a sign-in, and says when there is nothing", async () => {
    await renderCollection({ pools: [visitorPool()] });
    expect(screen.getByText("5 個部件")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "登入會員" })).toHaveAttribute("href", "/member/login");
    expect(screen.queryByText("收藏進度")).not.toBeInTheDocument();
    cleanup();
    await renderCollection({});
    expect(screen.getByText("目前還沒有獎池。")).toBeInTheDocument();
  });
});

describe("/shop/draws/[id]", () => {
  const partTexts = () =>
    within(screen.getByRole("list", { name: "獎池內容" }))
      .getAllByRole("listitem")
      .map((item) => item.textContent);

  const oddsRows = () =>
    within(within(screen.getByRole("region", { name: "機率表" })).getByRole("table"))
      .getAllByRole("row")
      .slice(1)
      .map((row) => row.textContent);

  it("shows visitors the parts, chances and rules, with a sign-in for drawing", async () => {
    await renderPool(visitorPool());
    expect(screen.getByRole("heading", { level: 1, name: "耶誕抽獎" })).toBeInTheDocument();
    const rows = within(screen.getByRole("table")).getAllByRole("row").slice(1);
    expect(rows.map((row) => row.textContent)).toEqual(["傳說1 件2%", "稀有1 件15%", "普通1 件83%"]);
    expect(partTexts()).toEqual([
      "主打金色翅膀傳說髮型機率 2%試穿「金色翅膀」",
      "鴨舌帽稀有帽子機率 15%試穿「鴨舌帽」",
      "墨鏡普通臉部飾品・小美機率 83%試穿「墨鏡」",
    ]);
    const rules = screen.getByRole("region", { name: "規則" });
    expect(rules).toHaveTextContent("連續 10 抽之內一定得到一個最稀有的部件（這個獎池是傳說）");
    expect(rules).toHaveTextContent("累計到第 30 抽時可以任選一個部件");
    expect(rules).toHaveTextContent("12/31 23:59 獎池結束後，累計作廢，不會轉到其他獎池，也不退點");
    expect(rules).toHaveTextContent("一半的機率是主打的部件");
    expect(screen.getByRole("link", { name: "登入會員後即可抽獎" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "點數商店" })).toHaveAttribute("href", "/shop");
  });

  it("marks what a member owns, with their own chances", async () => {
    await renderPool(drawPool());
    // The pool's own chances, and beside them the member's: a rarity they own completely is at 0%.
    expect(oddsRows()).toEqual(["傳說1 件2%11.77%", "稀有1 件15%88.23%", "普通1 件83%0%"]);
    expect(screen.getByRole("link", { name: "機率表" })).toHaveAttribute("href", "#draw-odds-section");
    expect(partTexts()[2]).toBe("墨鏡普通臉部飾品・小美已擁有試穿「墨鏡」");
    expect(screen.getByRole("button", { name: "抽一次（2 點）" })).toBeInTheDocument();
  });

  describe("the character", () => {
    const stage = () => screen.getByRole("region", { name: "角色展示" });
    const lookLinks = () =>
      within(screen.getByRole("navigation", { name: "切換搭配" }))
        .getAllByRole("link")
        .map((link) => [link.textContent, link.getAttribute("href"), link.getAttribute("aria-current")]);

    it("wears the outfit asked for, with links to the others; only members get their own", async () => {
      await renderPool(visitorPool(), { look: "2" }, drawPreview({ look: 1, name: "雪地小明", baseName: "小明" }));
      expect(fetchDrawPreview).toHaveBeenLastCalledWith("xmas", 1, false, null);
      const layers = [...stage().querySelectorAll("[data-avatar] img")].map((img) => img.getAttribute("src"));
      expect(layers).toEqual([expect.stringMatching(/face\.png$/), expect.stringMatching(/cap\.png$/)]);
      expect(within(stage()).getByRole("status")).toHaveTextContent("雪地小明・小明");
      expect(lookLinks()).toEqual([
        ["聖誕小美", "/shop/draws/xmas#draw-stage", null],
        ["雪地小明", "/shop/draws/xmas?look=2#draw-stage", "true"],
      ]);
      cleanup();
      await renderPool(drawPool(), { wearer: "me" }, drawPreview({ wearer: "me", look: null, name: null }));
      expect(fetchDrawPreview).toHaveBeenLastCalledWith("xmas", 0, true, null);
      expect(lookLinks().at(-1)).toEqual(["我的角色", "/shop/draws/xmas?wearer=me#draw-stage", "true"]);
      expect(stage()).toHaveTextContent("這是你目前的頭像。");
    });

    it("names what is tried on and what cannot be drawn here", async () => {
      await renderPool(
        visitorPool(),
        { try: "wings", slot: "hair" },
        drawPreview({
          tried: { id: "wings", name: "金色翅膀", slotLabel: "髮型", rarity: "legendary", owned: false },
          outside: [{ slotLabel: "臉部飾品", name: "圓框" }],
        }),
      );
      expect(fetchDrawPreview).toHaveBeenLastCalledWith("xmas", 0, false, "wings");
      expect(within(stage()).getByRole("status")).toHaveTextContent("試穿「金色翅膀」（傳說，髮型）");
      expect(stage()).toHaveTextContent("只是預覽，抽到後才能換上。");
      expect(stage()).toHaveTextContent("臉部飾品「圓框」不在這個獎池");
      expect(within(stage()).getByRole("link", { name: "脫下" })).toHaveAttribute(
        "href",
        "/shop/draws/xmas?slot=hair#draw-stage",
      );
    });

    it("leaves off a part that is not in the pool, and stands without a character", async () => {
      await renderPool(visitorPool(), { try: "gone" }, null);
      expect(fetchDrawPreview).toHaveBeenLastCalledWith("xmas", 0, false, null);
      expect(stage().querySelector("[data-crate]")).toHaveAttribute("data-crate", "festive");
    });
  });

  describe("filters", () => {
    const filter = (name: string) =>
      within(screen.getByRole("navigation", { name }))
        .getAllByRole("link")
        .map((link) => link.textContent);

    it("offers only what the pool has, and combines them in the address", async () => {
      await renderPool(drawPool(), { slot: "hair", owned: "no", look: "2" });
      expect(partTexts()).toEqual(["主打金色翅膀傳說髮型未取得・機率 11.77%試穿「金色翅膀」"]);
      expect(filter("部位")).toEqual(["全部", "髮型", "帽子", "臉部飾品"]);
      expect(filter("稀有度")).toEqual(["全部", "傳說", "稀有", "普通"]);
      expect(filter("收藏")).toEqual(["全部", "已擁有", "未取得"]);
      expect(screen.getByRole("link", { name: "帽子" })).toHaveAttribute(
        "href",
        "/shop/draws/xmas?look=2&slot=headwear&owned=no#draw-parts-section",
      );
      expect(screen.getByRole("link", { name: "髮型" })).toHaveAttribute("aria-current", "true");
    });

    it("says when nothing fits, with a way out that keeps the outfit", async () => {
      await renderPool(drawPool(), { slot: "hair", owned: "yes", look: "2" });
      expect(screen.getByText(/沒有符合的部件/)).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "清除篩選" })).toHaveAttribute(
        "href",
        "/shop/draws/xmas?look=2#draw-parts-section",
      );
    });

    it("has no owned filter for visitors", async () => {
      await renderPool(visitorPool());
      expect(screen.queryByRole("navigation", { name: "收藏" })).not.toBeInTheDocument();
    });
  });

  it("shows an announced and an ended pool with the odds, but no draw", async () => {
    const closed = (over: Partial<DrawPool>): DrawPool => {
      const pool = drawPool({ actions: [], ...over });
      return {
        ...pool,
        tiers: pool.tiers.map((tier) => ({ ...tier, chance: null })),
        parts: pool.parts.map((part) => ({ ...part, chance: null })),
      };
    };
    await renderPool(closed({ status: "upcoming", startsAt: "2026-12-30T12:00:00.000Z" }));
    expect(screen.getByRole("note")).toHaveTextContent("12/30 20:00 開放，現在可以先看內容和試穿。");
    expect(screen.queryByRole("button", { name: /抽/ })).not.toBeInTheDocument();
    expect(oddsRows()).toEqual(["傳說1 件2%", "稀有1 件15%", "普通1 件83%"]);
    expect(partTexts()[1]).toBe("鴨舌帽稀有帽子未取得・機率 15%試穿「鴨舌帽」");
    cleanup();
    await renderPool(closed({ status: "ended" }));
    expect(screen.getByRole("note")).toHaveTextContent("這個獎池已經結束，不能再抽");
    expect(screen.queryByRole("button", { name: /抽/ })).not.toBeInTheDocument();
    expect(screen.getByText("1 / 3")).toBeInTheDocument();
    expect(oddsRows()).toHaveLength(3);
  });

  it("keeps the pool's chances for the big pity", async () => {
    const big = drawPool({}, { method: "big", bigLeft: 1 });
    await renderPool({
      ...big,
      tiers: big.tiers.map((tier) => ({ ...tier, chance: null })),
      parts: big.parts.map((part) => ({ ...part, chance: null })),
    });
    expect(oddsRows()).toEqual(["傳說1 件2%", "稀有1 件15%", "普通1 件83%"]);
    expect(screen.getByText("你的下一抽是大保底，由你任選，不看機率。")).toBeInTheDocument();
  });

  it("leaves the pity rules out without pities", async () => {
    await renderPool(drawPool({ smallPity: null, bigPity: null }, { smallLeft: null, bigLeft: null }));
    expect(screen.getByRole("region", { name: "規則" })).not.toHaveTextContent(/保底：|作廢/);
  });

  it("says when everything is owned", async () => {
    const pool = drawPool({ ownedCount: 3 }, { complete: true });
    await renderPool({ ...pool, parts: pool.parts.map((part) => ({ ...part, owned: true, chance: null })) });
    expect(screen.getByText("這個獎池你都抽齊了")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /抽一次/ })).not.toBeInTheDocument();
  });

  it("is a 404 for a pool that is not shown", async () => {
    await expect(renderPool(null)).rejects.toThrow("not found");
    expect(await generateMetadata(pageProps())).toMatchObject({ title: "找不到這個獎池", robots: { index: false } });
    (fetchDrawPool as jest.Mock).mockResolvedValue(visitorPool());
    expect(await generateMetadata(pageProps())).toMatchObject({ title: "耶誕抽獎・外觀補給" });
  });
});
