import { render, screen, within } from "@testing-library/react";
import { fetchDrawHistory } from "@/lib/member-session";
import { fetchDrawPool, fetchDrawPools } from "@/lib/public-content-client";
import { DRAW_CANVAS, drawPool, visitorPool } from "@/test-fixtures/avatar-draw";
import type { DrawHistory, DrawPool } from "@/types/avatar-draw";
import DrawPoolPage, { generateMetadata } from "./[id]/page";
import DrawPoolsPage from "./page";

jest.mock("@/lib/member-session", () => ({ fetchDrawHistory: jest.fn() }));
jest.mock("@/lib/public-content-client", () => ({ fetchDrawPool: jest.fn(), fetchDrawPools: jest.fn() }));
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

async function renderList(pools: DrawPool[], history: DrawHistory | null, query: Record<string, string> = {}) {
  (fetchDrawPools as jest.Mock).mockResolvedValue({ pools, canvas: DRAW_CANVAS });
  (fetchDrawHistory as jest.Mock).mockResolvedValue(history);
  render(
    await DrawPoolsPage({
      params: Promise.resolve({}),
      searchParams: Promise.resolve(query),
    } as PageProps<"/shop/draws">),
  );
}

const props = {
  params: Promise.resolve({ id: "xmas" }),
  searchParams: Promise.resolve({}),
} as PageProps<"/shop/draws/[id]">;

async function renderPool(pool: DrawPool | null) {
  (fetchDrawPool as jest.Mock).mockResolvedValue(pool);
  render(await DrawPoolPage(props));
}

describe("/shop/draws", () => {
  it("lists the open pools, each a link, and goes back to the shop", async () => {
    await renderList([visitorPool()], null);
    const card = within(screen.getByRole("list", { name: "開放中的獎池" })).getByRole("link");
    expect(card).toHaveAttribute("href", "/shop/draws/xmas");
    expect(card).toHaveTextContent("耶誕抽獎");
    expect(card).toHaveTextContent("每抽 2 點");
    expect(card).toHaveTextContent("3 個部件・12/31 23:59 結束");
    expect(card).toHaveTextContent("傳說");
    expect(screen.getByRole("link", { name: "點數商店" })).toHaveAttribute("href", "/shop");
    expect(screen.queryByText("我的抽獎紀錄")).not.toBeInTheDocument();
  });

  it("says when none is open", async () => {
    await renderList([], null);
    expect(screen.getByText("目前沒有開放的獎池")).toBeInTheDocument();
  });

  it("shows a member what they own and their own record, in pages", async () => {
    await renderList([drawPool()], HISTORY);
    expect(screen.getByRole("link", { name: /耶誕抽獎/ })).toHaveTextContent("已擁有 1 / 3 個部件");
    const row = within(screen.getByRole("list", { name: "我的抽獎紀錄" })).getByRole("listitem");
    expect(row).toHaveTextContent("史詩聖誕帽耶誕抽獎・第 2 抽・小保底・2 點2026/12/25 12:00");
    expect(screen.getByRole("link", { name: "較早的紀錄" })).toHaveAttribute("href", "/shop/draws?page=2#draw-history");
    expect(fetchDrawHistory).toHaveBeenCalledWith(1);
  });

  it("reads the asked page, and page 1 for nonsense", async () => {
    await renderList([], { ...HISTORY, page: 2 }, { page: "2" });
    expect(fetchDrawHistory).toHaveBeenLastCalledWith(2);
    await renderList([], HISTORY, { page: "-1" });
    expect(fetchDrawHistory).toHaveBeenLastCalledWith(1);
  });
});

describe("/shop/draws/[id]", () => {
  const partTexts = () =>
    within(screen.getByRole("list", { name: "獎池內容" }))
      .getAllByRole("listitem")
      .map((item) => item.textContent);

  it("shows visitors the parts, chances and rules, with a sign-in for drawing", async () => {
    await renderPool(visitorPool());
    expect(screen.getByRole("heading", { level: 1, name: "耶誕抽獎" })).toBeInTheDocument();
    const rows = within(screen.getByRole("table")).getAllByRole("row").slice(1);
    expect(rows.map((row) => row.textContent)).toEqual(["傳說1 件2%", "稀有1 件15%", "普通1 件50%"]);
    expect(partTexts()).toEqual([
      "主打金色翅膀傳說髮型機率 2%",
      "鴨舌帽稀有帽子機率 15%",
      "墨鏡普通眼鏡・小美機率 50%",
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
    expect(screen.getByRole("region", { name: "下一抽的機率" })).toHaveTextContent("11.77%");
    // The rarity they own completely has no chance to show.
    expect(within(screen.getByRole("table")).getAllByRole("row")).toHaveLength(3);
    expect(partTexts()[2]).toBe("墨鏡普通眼鏡・小美已擁有");
    expect(screen.getByRole("button", { name: "抽一次（2 點）" })).toBeInTheDocument();
  });

  it("shows no chances for the big pity, and none of the pity rules without pities", async () => {
    const big = drawPool({}, { method: "big", bigLeft: 1 });
    await renderPool({
      ...big,
      tiers: big.tiers.map((tier) => ({ ...tier, chance: null })),
      parts: big.parts.map((part) => ({ ...part, chance: null })),
    });
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByText("下一抽是大保底，由你任選，不看機率。")).toBeInTheDocument();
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

  it("is a 404 for a pool that is not open", async () => {
    await expect(renderPool(null)).rejects.toThrow("not found");
    expect(await generateMetadata(props)).toMatchObject({ title: "找不到這個獎池", robots: { index: false } });
    (fetchDrawPool as jest.Mock).mockResolvedValue(visitorPool());
    expect(await generateMetadata(props)).toMatchObject({ title: "耶誕抽獎・頭像抽獎" });
  });
});
