import { cleanup, render, screen, within } from "@testing-library/react";
import { fetchMemberProfile } from "@/lib/member-session";
import { fetchDrawPools, fetchShop } from "@/lib/public-content-client";
import { DRAW_CANVAS, drawPreview, visitorPool } from "@/test-fixtures/avatar-draw";
import type { DrawPools } from "@/types/avatar-draw";
import type { Shop } from "@/types/ice-cream";
import ShopPage from "./page";

jest.mock("@/lib/member-session", () => ({ fetchMemberProfile: jest.fn() }));
jest.mock("@/lib/public-content-client", () => ({ fetchDrawPools: jest.fn(), fetchShop: jest.fn() }));
jest.mock("@/app/member/actions", () => ({
  claimIceCampaignAction: jest.fn(),
  claimQuestAction: jest.fn(),
  claimPointCampaignAction: jest.fn(),
  buyCosmeticAction: jest.fn(),
  buyAvatarPartAction: jest.fn(),
  equipCosmeticAction: jest.fn(),
}));

const shop = (overrides: Partial<Shop> = {}): Shop => ({
  checkin: { points: 1 },
  streakCampaign: {
    title: "十一月全勤",
    endDate: "2026-11-30",
    requiredDays: 10,
  },
  iceCampaigns: [
    { id: "c1", title: "聖誕限定", endDate: "2026-12-25", claimed: false },
    { id: "c2", title: "週年限定", endDate: "2026-12-31", claimed: true },
  ],
  createCost: 3,
  balance: 12,
  quests: [
    {
      code: "steam",
      title: "綁定 Steam",
      description: "綁定你的 Steam 帳號",
      points: 2,
      state: "claimable",
    },
    {
      code: "friend",
      title: "交到第一位好友",
      description: "被接受一次好友邀請",
      points: 1,
      state: "todo",
    },
    {
      code: "checkin",
      title: "第一次簽到",
      description: "簽到一次",
      points: 1,
      state: "claimed",
    },
  ],
  ...overrides,
});

/** Renders the 外觀 view unless the query says otherwise. */
async function renderPage(data: Shop, member: boolean, query: Record<string, string> = { view: "looks" }) {
  // The backend sends a balance, quest states and what the member owns only with a member's token.
  (fetchShop as jest.Mock).mockResolvedValue(
    member
      ? data
      : {
          ...data,
          balance: null,
          quests: data.quests?.map((quest) => ({ ...quest, state: null })),
          cosmetics: data.cosmetics?.map((item) => ({
            ...item,
            owned: null,
            stock: null,
            purchase: null,
          })),
        },
  );
  (fetchMemberProfile as jest.Mock).mockResolvedValue(member ? { nickname: "小明" } : null);
  render(
    await ShopPage({
      params: Promise.resolve({}),
      searchParams: Promise.resolve(query),
    } as PageProps<"/shop">),
  );
}

describe("/shop", () => {
  const shelf = (name: string) => Array.from(screen.getByRole("list", { name }).children) as HTMLElement[];
  const ids = (cards: HTMLElement[]) => cards.map((card) => card.getAttribute("aria-labelledby"));
  /** Every card on the 外觀 shelf in order, across its sections. */
  const cosmeticCards = () =>
    Array.from(
      document.getElementById("shelf-cosmetics")?.closest("section")?.querySelectorAll("ul[aria-labelledby] > li") ??
        [],
    ) as HTMLElement[];

  it("puts ice creams on one view and the ways to earn points on another", async () => {
    await renderPage(shop(), true, { view: "ice-creams" });

    // The member's points float at the top right, under the header, clear of the corner.
    const balance = screen.getByRole("link", { name: "我的點數 12" });
    expect(balance).toHaveAttribute("href", "/member?tab=points");
    expect(balance).toHaveClass("fixed", "top-24");

    // One shelf a view, named by its heading; square cards named by their product.
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(["冰炫風"]);
    expect(fetchDrawPools).not.toHaveBeenCalled();
    const iceCreams = shelf("冰炫風");
    expect(ids(iceCreams)).toEqual(["product-c1", "product-c2", "product-create"]);
    // On phones ice creams stay cards, two per line.
    expect(screen.getByRole("list", { name: "冰炫風" })).toHaveClass("grid-cols-2");
    iceCreams.forEach((card) => expect(card).toHaveClass("grid-rows-subgrid", "row-span-4"));
    iceCreams.forEach((card) => expect(card).not.toHaveClass("max-sm:row-span-1"));

    const [christmas, anniversary, create] = iceCreams;
    expect(christmas).toHaveAccessibleName("聖誕限定・冰炫風");
    expect(christmas).toHaveTextContent("期間限定");
    expect(christmas).toHaveTextContent("免費");
    expect(christmas).toHaveTextContent("每人限兌換一次・2026/12/25 結束");
    expect(within(christmas).getByRole("button", { name: "兌換" })).toBeInTheDocument();
    expect(christmas.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(anniversary).toHaveTextContent("已兌換");
    expect(within(anniversary).queryByRole("button")).not.toBeInTheDocument();

    expect(create).not.toHaveTextContent("期間限定");
    expect(create).toHaveTextContent("3 點");
    expect(within(create).getByRole("link", { name: "到我的冰炫風建立" })).toHaveAttribute(
      "href",
      "/member?tab=ice-creams",
    );
    expect(screen.getByRole("link", { name: "冰炫風成長史冊" })).toHaveAttribute("href", "/ice-creams");
  });

  it("lists the ways to earn points, folding what is claimed", async () => {
    await renderPage(shop(), true, { view: "earn" });
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(["點數任務"]);
    const tasks = shelf("點數任務");
    expect(ids(tasks)).toEqual([
      "product-checkin",
      "product-streak",
      "product-quest-steam",
      "product-quest-friend",
      "product-quest-checkin",
    ]);
    // On phones the tasks are compact rows, one per line.
    expect(screen.getByRole("list", { name: "點數任務" })).toHaveClass("grid-cols-1");
    tasks.forEach((card) => expect(card).toHaveClass("max-sm:row-span-1"));
    // One markup for both layouts: nothing is rendered twice.
    const allIds = Array.from(document.querySelectorAll("[id]")).map((el) => el.id);
    expect(new Set(allIds).size).toBe(allIds.length);
    expect(tasks[2].querySelectorAll("form")).toHaveLength(1);
    // Claimed ones keep their place, marked for the CSS that hides them until the box is ticked.
    expect(tasks.map((card) => card.hasAttribute("data-done"))).toEqual([false, false, false, false, true]);
    expect(screen.getByRole("checkbox", { name: "顯示已領取的 1 項" })).not.toBeChecked();

    const [checkin, streak, steam, friend, firstCheckin] = tasks;
    expect(checkin).toHaveAccessibleName("每日簽到");
    expect(checkin).toHaveTextContent("+1 點");
    expect(within(checkin).getByRole("link", { name: "前往簽到" })).toHaveAttribute("href", "/member?tab=points");
    expect(streak).toHaveAccessibleName("十一月全勤");
    expect(streak).toHaveTextContent("連續簽到滿 10 天・2026/11/30 結束");

    expect(steam).toHaveAccessibleName("綁定 Steam");
    expect(steam).toHaveTextContent("新手任務");
    expect(steam).toHaveTextContent("+2 點");
    expect(within(steam).getByRole("button", { name: "領取" })).toBeInTheDocument();
    // Opens the friends sidebar right on the shop page.
    expect(within(friend).getByRole("button", { name: "去完成" })).toHaveAttribute("popovertarget", "friends-panel");
    expect(firstCheckin).toHaveTextContent("已領取");
    expect(within(firstCheckin).queryByRole("button")).not.toBeInTheDocument();
  });

  it("asks visitors to sign in, and leaves out what is not running", async () => {
    await renderPage(shop(), false, { view: "ice-creams" });
    expect(screen.getAllByRole("link", { name: "登入會員後即可兌換" })).toHaveLength(2);
    expect(screen.getByRole("link", { name: "登入會員後即可建立" })).toHaveAttribute("href", "/member/login");
    expect(screen.queryByRole("link", { name: /我的點數/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "兌換" })).not.toBeInTheDocument();

    cleanup();
    await renderPage(shop(), false, { view: "earn" });
    expect(screen.getAllByRole("link", { name: "登入會員後即可簽到" })).toHaveLength(2);
    expect(screen.getAllByRole("link", { name: "登入會員後即可領取" })).toHaveLength(3);
    expect(screen.queryByRole("button", { name: "領取" })).not.toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();

    cleanup();
    await renderPage(shop({ iceCampaigns: [] }), false, { view: "ice-creams" });
    expect(ids(shelf("冰炫風"))).toEqual(["product-create"]);
    cleanup();
    // An older backend sends no quests at all.
    await renderPage(shop({ streakCampaign: null, quests: undefined }), false, { view: "earn" });
    expect(ids(shelf("點數任務"))).toEqual(["product-checkin"]);
  });

  describe("限時領點", () => {
    const campaigns: NonNullable<Shop["pointCampaigns"]> = [
      { id: "xmas", title: "耶誕禮物", points: 20, endDate: "2026-12-26", claimed: false },
      { id: "eve", title: "平安夜加碼", points: 5, endDate: "2026-12-24", claimed: true },
    ];

    it("leads the 點數任務 shelf with running campaigns a member can claim once", async () => {
      await renderPage(shop({ pointCampaigns: campaigns }), true, { view: "earn" });
      const tasks = shelf("點數任務");
      expect(ids(tasks).slice(0, 3)).toEqual([
        "product-point-campaign-xmas",
        "product-point-campaign-eve",
        "product-checkin",
      ]);
      const [xmas, eve] = tasks;
      expect(xmas).toHaveAccessibleName("耶誕禮物");
      expect(xmas).toHaveTextContent("期間限定");
      expect(xmas).toHaveTextContent("+20 點");
      expect(xmas).toHaveTextContent("每人限領一次・2026/12/26 結束");
      expect(within(xmas).getByRole("button", { name: "領取" })).toBeInTheDocument();
      expect(eve).toHaveTextContent("已領取");
      expect(within(eve).queryByRole("button")).not.toBeInTheDocument();
    });

    it("asks visitors to sign in", async () => {
      await renderPage(
        shop({
          pointCampaigns: campaigns.map(({ id, title, points, endDate }) => ({ id, title, points, endDate })),
          quests: undefined,
        }),
        false,
        { view: "earn" },
      );
      const [xmas] = shelf("點數任務");
      expect(within(xmas).getByRole("link", { name: "登入會員後即可領取" })).toHaveAttribute("href", "/member/login");
      expect(within(xmas).queryByRole("button")).not.toBeInTheDocument();
    });
  });

  describe("外觀 shelf", () => {
    const cosmetics: NonNullable<Shop["cosmetics"]> = [
      {
        id: "t1",
        kind: "title",
        name: "派對常客",
        price: 30,
        look: {
          template: "title.basic",
          params: { text: "派對常客", textColor: "#ffd166" },
          imageUrl: null,
        },
        owned: true,
        stock: null,
      },
      {
        id: "f1",
        kind: "frame",
        name: "霓虹框",
        price: 40,
        look: {
          template: "frame.pulse",
          params: {
            mainColor: "#00e5ff",
            accentColor: "#ff3df0",
            speed: "slow",
          },
          imageUrl: null,
        },
        owned: false,
        stock: null,
      },
      {
        id: "c1",
        kind: "cup",
        name: "聖誕杯",
        price: 5,
        look: {
          template: "cup.classic",
          params: { lineColor: "#f5f5f5", cupColor: "#c62a2f" },
          imageUrl: null,
        },
        owned: null,
        stock: 1,
      },
    ];

    it("previews each cosmetic, marks owned ones and keeps cups buyable with their stock", async () => {
      await renderPage(shop({ cosmetics }), true);
      const [title, frame, cup] = cosmeticCards();
      expect(title).toHaveAccessibleName("派對常客");
      expect(title).toHaveTextContent("30 點");
      expect(title).toHaveTextContent("稱號・永久");
      expect(title).toHaveTextContent("已擁有");
      expect(within(title).queryByRole("button")).not.toBeInTheDocument();
      expect(within(frame).getByRole("button", { name: "購買" })).toBeInTheDocument();
      expect(frame.querySelector("[data-frame='frame.pulse']")).not.toBeNull();
      expect(frame.querySelector("[data-preview-name]")).toHaveTextContent("小明");
      expect(cup).toHaveTextContent("冰炫風杯・換一次・庫存 1");
      expect(within(cup).getByRole("button", { name: "購買" })).toBeInTheDocument();
      expect(cup.querySelector("svg[data-cup='cup.classic']")).not.toBeNull();
    });

    it("previews a flame frame for a visitor on its card", async () => {
      const flame = {
        ...cosmetics[1],
        id: "f9",
        name: "香蕉道烤肉",
        look: {
          template: "frame.flame",
          params: {
            mainColor: "#ff5a1f",
            flameColor: "#ff8c00",
            emberColor: "#ffd23f",
            intensity: "medium",
            position: "all",
            speed: "slow",
          },
          imageUrl: null,
        },
        owned: null,
      };
      await renderPage(shop({ cosmetics: [flame] }), false);
      const [card] = cosmeticCards();
      expect(card).toHaveAccessibleName("香蕉道烤肉");
      const preview = card.querySelector("[data-frame='frame.flame']");
      expect(preview).toHaveAttribute("data-flame-position", "all");
      expect(preview).toHaveAttribute("data-flame-intensity", "medium");
      expect(card.querySelector("[data-preview-name]")).toHaveTextContent("你的名字");
      expect(card).toHaveTextContent("40 點");
    });

    it("asks before buying: the price and no refund in a dialog holding the only submit", async () => {
      await renderPage(shop({ cosmetics }), true);
      const [, frame, cup] = cosmeticCards();
      const open = within(frame).getByRole("button", { name: "購買" });
      expect(open).toHaveAttribute("type", "button");
      const dialog = document.getElementById(open.getAttribute("popovertarget") ?? "");
      expect(dialog).toHaveAttribute("popover", "auto");
      expect(dialog).toHaveTextContent("要用 40 點購買「霓虹框」嗎？");
      expect(dialog).toHaveTextContent("購買後不能退點");
      expect(within(dialog!).getByRole("button", { name: "確認購買" })).toHaveAttribute("type", "submit");
      expect(within(dialog!).getByRole("button", { name: "取消" })).toHaveAttribute("type", "button");
      const cupDialog = document.getElementById(
        within(cup).getByRole("button", { name: "購買" }).getAttribute("popovertarget") ?? "",
      );
      expect(cupDialog).toHaveTextContent("每個冰炫風杯只能換到一支冰炫風上");
    });

    it("shows the points before and after from the backend, and still sells without them", async () => {
      const purchase = { balance: 50, balanceAfter: 10 };
      await renderPage(
        shop({
          cosmetics: [
            { ...cosmetics[1], purchase },
            { ...cosmetics[2], purchase: null },
          ],
        }),
        true,
      );
      const [frame, cup] = cosmeticCards();
      expect(frame.querySelector("[popover]")).toHaveTextContent("目前 50 點");
      expect(frame.querySelector("[popover]")).toHaveTextContent("購買後 10 點");
      expect(within(cup).getByRole("button", { name: "購買" })).toBeInTheDocument();
      expect(cup.querySelector("[popover]")).not.toHaveTextContent("目前");
    });

    it("tags limited items, meters what is left and marks sold-out ones without a buy button", async () => {
      const limited: NonNullable<Shop["cosmetics"]> = [
        {
          ...cosmetics[2],
          stockLimit: 20,
          remaining: 3,
          saleEndsOn: "2026-12-31",
          soldOut: false,
        },
        {
          ...cosmetics[1],
          id: "f2",
          name: "跨年框",
          stockLimit: 5,
          remaining: 0,
          saleEndsOn: null,
          soldOut: true,
        },
        {
          ...cosmetics[1],
          id: "f3",
          name: "常駐框",
          stockLimit: null,
          remaining: null,
          saleEndsOn: null,
          soldOut: false,
        },
      ];
      await renderPage(shop({ cosmetics: limited }), true);
      // Under 全部 the cards come by kind (frames, then the cup), their ids scoped by the section.
      const card = (id: string) =>
        cosmeticCards().find((li) => li.getAttribute("aria-labelledby")?.endsWith(`-${id}`)) as HTMLElement;
      const [cup, frame, plain] = [card(limited[0].id), card("f2"), card("f3")];
      expect(within(cup).getByText("限量 20 份")).toBeInTheDocument();
      expect(cup.querySelector("[data-stock-meter]")).toHaveTextContent("剩餘3 / 20 份");
      expect(cup).toHaveTextContent("12/31 停售");
      expect(cup).not.toHaveAttribute("data-sold-out");

      expect(within(frame).getByText("限量 5 份")).toBeInTheDocument();
      expect(frame).toHaveAttribute("data-sold-out", "true");
      expect(within(frame).getAllByText("已售完").length).toBeGreaterThan(0);
      expect(within(frame).queryByRole("button")).not.toBeInTheDocument();

      expect(plain.querySelector("[data-stock-meter]")).toBeNull();
      expect(within(plain).queryByText(/限量/)).not.toBeInTheDocument();
    });

    describe("teasers before the start of sale", () => {
      // 聖誕不打烊 goes on sale at 2026-12-24 20:00 in Taiwan; 聖誕杯 is on sale already.
      const teaser: NonNullable<Shop["cosmetics"]> = [
        {
          ...cosmetics[1],
          id: "f7",
          name: "聖誕不打烊",
          price: 10,
          owned: false,
          saleStartsAt: "2026-12-24T12:00:00.000Z",
          upcoming: true,
          categoryIds: ["xmas"],
        },
        { ...cosmetics[2], categoryIds: ["xmas"], saleStartsAt: null, upcoming: false },
      ];

      it("shows the preview, price and start of sale with no buy button", async () => {
        await renderPage(shop({ cosmetics: teaser }), true);
        const [frame, cup] = cosmeticCards();
        expect(frame.querySelector("[data-frame='frame.pulse']")).not.toBeNull();
        expect(frame).toHaveTextContent("10 點");
        expect(frame).toHaveTextContent("12/24 20:00 開賣");
        expect(within(frame).queryByRole("button")).not.toBeInTheDocument();
        expect(within(cup).getByRole("button", { name: "購買" })).toBeInTheDocument();
      });

      it("shows visitors the same start of sale without a sign-in link", async () => {
        await renderPage(shop({ cosmetics: teaser.map((item) => ({ ...item, owned: null, stock: null })) }), false);
        const [frame, cup] = cosmeticCards();
        expect(frame).toHaveTextContent("12/24 20:00 開賣");
        expect(frame.querySelector("[data-preview-name]")).toHaveTextContent("你的名字");
        expect(within(frame).queryByRole("link")).not.toBeInTheDocument();
        expect(within(cup).getByRole("link", { name: "登入會員後即可購買" })).toBeInTheDocument();
      });

      it("counts a teaser in its category tab", async () => {
        await renderPage(shop({ cosmetics: teaser, cosmeticCategories: [{ id: "xmas", name: "聖誕系列" }] }), true);
        expect(
          within(screen.getByRole("navigation", { name: "外觀分類" }))
            .getAllByRole("link")
            .map((link) => link.textContent),
        ).toEqual(["全部 2", "聖誕系列 2", "玩家框 1", "冰炫風杯 1"]);
      });
    });

    it("asks visitors to sign in and says when nothing is on sale", async () => {
      await renderPage(shop({ cosmetics }), false);
      for (const card of cosmeticCards()) {
        expect(within(card).getByRole("link", { name: "登入會員後即可購買" })).toHaveAttribute("href", "/member/login");
      }
    });

    it("says when there is nothing on sale", async () => {
      await renderPage(shop({ cosmetics: [] }), true);
      expect(cosmeticCards()[0]).toHaveTextContent("目前沒有外觀商品");
      expect(screen.queryByRole("navigation", { name: "外觀分類" })).not.toBeInTheDocument();
    });

    describe("zones and kinds", () => {
      const cosmeticCategories = [
        { id: "limited", name: "限定" },
        { id: "collab", name: "聯名" },
        { id: "spring", name: "新春" },
      ];
      // 2 titles, 1 frame, 2 cups: 派對常客 (owned) and 聖誕杯 in 限定, 霓虹框 in 聯名, nothing in 新春.
      const sorted: NonNullable<Shop["cosmetics"]> = [
        { ...cosmetics[0], categoryIds: ["limited"] },
        { ...cosmetics[0], id: "t9", name: "新手稱號", owned: false, categoryIds: [] },
        { ...cosmetics[1], categoryIds: ["collab"] },
        { ...cosmetics[2], categoryIds: ["limited"] },
        { ...cosmetics[2], id: "c9", name: "常駐杯", categoryIds: [] },
      ];
      const tabs = () =>
        within(screen.getByRole("navigation", { name: "外觀分類" }))
          .getAllByRole("link")
          .map((link) => link.textContent);

      it("tabs the zones, then the kinds, and sections 全部 by kind with each item once", async () => {
        await renderPage(shop({ cosmetics: sorted, cosmeticCategories }), true);
        expect(tabs()).toEqual(["全部 5", "限定 2", "聯名 1", "稱號 2", "玩家框 1", "冰炫風杯 2"]);
        expect(screen.getByRole("link", { name: "全部 5" })).toHaveAttribute("aria-current", "page");
        expect(screen.getByRole("link", { name: "限定 2" })).toHaveAttribute(
          "href",
          "/shop?category=limited#shelf-cosmetics",
        );
        expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual([
          "稱號",
          "玩家框",
          "冰炫風杯",
        ]);
        expect(ids(shelf("稱號"))).toEqual(["product-cosmetic-title-t1", "product-cosmetic-title-t9"]);
        expect(ids(shelf("玩家框"))).toEqual(["product-cosmetic-frame-f1"]);
        expect(ids(shelf("冰炫風杯"))).toEqual(["product-cosmetic-cup-c1", "product-cosmetic-cup-c9"]);
        expect(cosmeticCards()).toHaveLength(5);
      });

      it("folds each section natively, open by default, its h3 and count in the summary", async () => {
        await renderPage(shop({ cosmetics: sorted, cosmeticCategories }), true);
        const details = Array.from(document.querySelectorAll("section details"));
        expect(details).toHaveLength(3);
        for (const section of details) {
          expect(section).toHaveAttribute("open");
          const summary = section.querySelector(":scope > summary") as HTMLElement;
          expect(within(summary).getByRole("heading", { level: 3 })).toBeInTheDocument();
        }
        const titles = details[0].querySelector("summary") as HTMLElement;
        expect(titles).toHaveTextContent("稱號2 件");
      });

      it("shows a zone across kinds under its tab, without a sub-heading", async () => {
        await renderPage(shop({ cosmetics: sorted, cosmeticCategories }), true, { category: "limited" });
        expect(screen.getByRole("link", { name: "限定 2" })).toHaveAttribute("aria-current", "page");
        expect(screen.queryAllByRole("heading", { level: 3 })).toHaveLength(0);
        expect(ids(shelf("外觀"))).toEqual(["product-cosmetic-t1", "product-cosmetic-c1"]);
        // The ice creams are on a view of their own.
        expect(screen.queryByRole("list", { name: "冰炫風" })).not.toBeInTheDocument();
      });

      it("sections one kind under its tab by zone, 其他 first", async () => {
        await renderPage(shop({ cosmetics: sorted, cosmeticCategories }), true, { category: "cup" });
        expect(screen.getByRole("link", { name: "冰炫風杯 2" })).toHaveAttribute("aria-current", "page");
        expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["其他", "限定"]);
        expect(ids(shelf("其他"))).toEqual(["product-cosmetic-none-c9"]);
        expect(ids(shelf("限定"))).toEqual(["product-cosmetic-limited-c1"]);
      });

      it("shows an item in two zones in both sections, with its own ids and dialog each", async () => {
        const twice = sorted.map((item) => (item.id === "t9" ? { ...item, categoryIds: ["limited", "collab"] } : item));
        await renderPage(shop({ cosmetics: twice, cosmeticCategories }), true, { category: "title" });
        expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["限定", "聯名"]);
        expect(ids(shelf("限定"))).toEqual(["product-cosmetic-limited-t1", "product-cosmetic-limited-t9"]);
        expect(ids(shelf("聯名"))).toEqual(["product-cosmetic-collab-t9"]);
        expect(screen.getByRole("link", { name: "稱號 2" })).toBeInTheDocument();
        const targets = screen.getAllByRole("button", { name: "購買" }).map((b) => b.getAttribute("popovertarget"));
        expect(targets).toEqual(["buy-cosmetic-limited-t9", "buy-cosmetic-collab-t9"]);
        targets.forEach((id) => expect(document.getElementById(id as string)).not.toBeNull());
        const allIds = Array.from(document.querySelectorAll("[id]")).map((el) => el.id);
        expect(new Set(allIds).size).toBe(allIds.length);
      });

      it("has no heading or fold when a kind tab is one section", async () => {
        await renderPage(shop({ cosmetics: sorted, cosmeticCategories }), true, { category: "frame" });
        expect(screen.queryAllByRole("heading", { level: 3 })).toHaveLength(0);
        expect(document.querySelector("section details")).toBeNull();
        expect(ids(shelf("外觀"))).toEqual(["product-cosmetic-f1"]);
      });

      it("counts what is shown in a section once owned items are hidden", async () => {
        await renderPage(shop({ cosmetics: sorted, cosmeticCategories }), true, { owned: "hide" });
        const summary = screen.getByRole("heading", { level: 3, name: "稱號" }).closest("summary") as HTMLElement;
        expect(summary).toHaveTextContent("稱號1 件");
        expect(tabs()).toContain("稱號 2");
      });

      it("treats an unknown, empty or old 其他 tab as 全部", async () => {
        for (const category of ["spring", "stamp", "other"]) {
          document.body.innerHTML = "";
          await renderPage(shop({ cosmetics: sorted, cosmeticCategories }), true, { category });
          expect(screen.getByRole("link", { name: "全部 5" })).toHaveAttribute("aria-current", "page");
        }
      });

      it("has only 全部 and the kinds without zones, and no 其他", async () => {
        await renderPage(shop({ cosmetics }), false);
        expect(tabs()).toEqual(["全部 3", "稱號 1", "玩家框 1", "冰炫風杯 1"]);
        expect(cosmeticCards()).toHaveLength(3);
      });

      it("lets a member hide what they own, keeping cups and the counts", async () => {
        await renderPage(shop({ cosmetics: sorted, cosmeticCategories }), true, { category: "limited" });
        expect(screen.getByRole("link", { name: "隱藏已擁有" })).toHaveAttribute(
          "href",
          "/shop?category=limited&owned=hide#shelf-cosmetics",
        );

        document.body.innerHTML = "";
        await renderPage(shop({ cosmetics: sorted, cosmeticCategories }), true, {
          category: "limited",
          owned: "hide",
        });
        // The owned title goes; the cup in the zone never does.
        expect(ids(shelf("外觀"))).toEqual(["product-cosmetic-c1"]);
        expect(tabs()).toContain("限定 2");
        expect(screen.getByRole("link", { name: "顯示已擁有" })).toHaveAttribute(
          "href",
          "/shop?category=limited#shelf-cosmetics",
        );
        // Tabs keep the toggle.
        expect(screen.getByRole("link", { name: "全部 5" })).toHaveAttribute(
          "href",
          "/shop?view=looks&owned=hide#shelf-cosmetics",
        );
      });

      it("says so when everything in a tab is owned", async () => {
        const owned = sorted.map((item) => (item.id === "t9" ? { ...item, owned: true } : item));
        await renderPage(shop({ cosmetics: owned, cosmeticCategories }), true, { category: "title", owned: "hide" });
        expect(screen.getByText(/這類外觀你都擁有了/)).toBeInTheDocument();
        const show = screen.getAllByRole("link", { name: "顯示已擁有" });
        show.forEach((link) => expect(link).toHaveAttribute("href", "/shop?category=title#shelf-cosmetics"));
      });

      it("gives visitors no hide link and ignores owned=hide", async () => {
        await renderPage(shop({ cosmetics: sorted, cosmeticCategories }), false, { owned: "hide" });
        expect(screen.queryByRole("link", { name: /已擁有/ })).not.toBeInTheDocument();
        expect(tabs()).toEqual(["全部 5", "限定 2", "聯名 1", "稱號 2", "玩家框 1", "冰炫風杯 2"]);
        expect(cosmeticCards()).toHaveLength(5);
      });
    });

    describe("helmet on the avatar (spec point-shop 頭盔卡片的頭像預覽)", () => {
      const red = {
        template: "helmet.solid",
        params: { lineColor: "#ffffff", shellColor: "#ff0000", visorColor: "#222222" },
        imageUrl: null,
      };
      const ice = { ...red, params: { ...red.params, shellColor: "#00aaff" } };
      const wearer = {
        canvas: { size: 1024, face: { x: 256, y: 192, size: 448 } },
        layers: [{ slot: "base", imageUrl: "/media/images/face.png" }],
        helmet: null,
      };
      const helmet = (extra: Partial<NonNullable<Shop["cosmetics"]>[number]>) => ({
        id: "h1",
        kind: "helmet" as const,
        name: "紅線",
        price: 30,
        look: red,
        owned: null,
        stock: null,
        onAvatar: true,
        ...extra,
      });
      const shellColors = (card: HTMLElement) =>
        [...card.querySelectorAll<HTMLElement>("[data-helmet-on-avatar] [data-helmet-mask*='shell.png']")].map((mask) =>
          mask.style.getPropertyValue("--helmet-mask-color"),
        );

      it("dresses the wearer in the helmet, visor down, in each palette's colours", async () => {
        await renderPage(
          shop({
            cosmetics: [helmet({ palettes: [{ id: "p-ice", name: "冰藍", price: 5, look: ice }] })],
            avatarWearer: wearer,
          }),
          true,
        );
        const [card] = cosmeticCards();
        expect(within(card).getAllByRole("button", { name: "紅線戴在頭像上" })).toHaveLength(2);
        expect(shellColors(card)).toEqual(["#ff0000", "#00aaff"]);
        expect(card.querySelector("[data-helmet-on-avatar] [data-avatar-helmet]")).toHaveAttribute(
          "data-avatar-helmet",
          "down",
        );
      });

      it("offers nothing without avatar art or without a wearer", async () => {
        await renderPage(shop({ cosmetics: [helmet({ onAvatar: false })], avatarWearer: wearer }), false);
        expect(screen.queryByRole("button", { name: "紅線戴在頭像上" })).not.toBeInTheDocument();
      });

      it("offers nothing when the site has no avatar parts", async () => {
        await renderPage(shop({ cosmetics: [helmet({})], avatarWearer: null }), false);
        expect(screen.queryByRole("button", { name: "紅線戴在頭像上" })).not.toBeInTheDocument();
      });
    });

    describe("palette preview", () => {
      const blue = { template: "title.basic", params: { text: "派對常客", textColor: "#7dd3fc" }, imageUrl: null };
      const withPalettes = [
        {
          ...cosmetics[0],
          owned: null,
          palettes: [
            { id: "p-blue", name: "冰藍", price: 10, look: blue },
            { id: "p-lava", name: "熔岩", price: 15, look: blue },
          ],
        },
        { ...cosmetics[1], owned: null, palettes: [] },
      ];

      it("puts a swatch per option on the picture, 原色 first and chosen, each switching its own panel", async () => {
        await renderPage(shop({ cosmetics: withPalettes }), false);
        const [title, frame] = cosmeticCards();
        const swatches = within(title).getByRole("group", { name: "預覽「派對常客」的配色" });
        const radios = within(swatches).getAllByRole("radio");
        expect(radios.map((radio) => radio.closest("label")?.textContent)).toEqual([
          "原色（免費）",
          "冰藍（10 點）",
          "熔岩（15 點）",
        ]);
        expect(radios[0]).toBeChecked();
        expect(radios.map((radio) => radio.getAttribute("data-pick-input"))).toEqual(["0", "1", "2"]);
        expect(title.querySelector(".pick-scope")).toContainElement(swatches);
        const scope = title.querySelector(".pick-scope")!;
        expect(scope.querySelectorAll("[data-pick-panel='1']")).toHaveLength(2);
        expect(
          (swatches.querySelectorAll("[data-swatch]")[1] as HTMLElement).style.getPropertyValue("--swatch-a"),
        ).toBe("#7dd3fc");
        expect(title).toHaveTextContent("2 種加購配色，擁有後到收藏購買");
        expect(within(title).getByRole("link", { name: "收藏" })).toHaveAttribute("href", "/member?tab=cosmetics");
        expect(within(title).queryByRole("button", { name: /購買/ })).not.toBeInTheDocument();
        expect(frame).not.toHaveTextContent("配色");
        expect(frame.querySelector(".pick-scope")).toBeNull();
      });

      it("gives each card's swatches their own names and ids when an item shows twice", async () => {
        const cosmeticCategories = [
          { id: "limited", name: "限定" },
          { id: "collab", name: "聯名" },
        ];
        const twice = [{ ...withPalettes[0], categoryIds: ["limited", "collab"] }];
        await renderPage(shop({ cosmetics: twice, cosmeticCategories }), true, { category: "title" });
        const names = screen.getAllByRole("radio", { name: "原色（免費）" }).map((radio) => radio.getAttribute("name"));
        expect(names).toHaveLength(2);
        expect(new Set(names).size).toBe(2);
        const ids = Array.from(document.querySelectorAll("[id]")).map((el) => el.id);
        expect(new Set(ids).size).toBe(ids.length);
      });

      it("previews each level of an upgrade card with its own palettes", async () => {
        const look = { template: "frame.line", params: { mainColor: "#e63946" }, imageUrl: null };
        const levels = [
          {
            ...cosmetics[1],
            id: "f1",
            name: "火焰框",
            owned: null,
            upgradeFromId: null,
            palettes: [{ id: "p1", name: "藍焰", price: 5, look }],
          },
          { ...cosmetics[1], id: "f2", name: "火焰框・烈焰", owned: null, upgradeFromId: "f1", palettes: [] },
        ];
        await renderPage(shop({ cosmetics: levels }), false);
        const panels = cosmeticCards()[0].querySelectorAll("[data-level-panel]");
        expect(panels[0]).toHaveTextContent("1 種加購配色");
        expect(panels[1]).not.toHaveTextContent("配色");
      });
    });

    describe("upgrade cards", () => {
      const flameLook = {
        template: "frame.line",
        params: { mainColor: "#e63946", accentColor: "#2a9d8f" },
        imageUrl: null,
      };
      const chain = (baseOwned: boolean | null, blazeOwned: boolean | null): NonNullable<Shop["cosmetics"]> => [
        {
          id: "f1",
          kind: "frame",
          name: "火焰框",
          price: 10,
          look: flameLook,
          owned: baseOwned,
          stock: null,
          categoryIds: ["collab"],
          upgradeFromId: null,
          requires: null,
        },
        {
          id: "f2",
          kind: "frame",
          name: "火焰框・烈焰",
          price: 20,
          look: flameLook,
          owned: blazeOwned,
          stock: null,
          categoryIds: ["collab"],
          upgradeFromId: "f1",
          requires: baseOwned === false ? { id: "f1", name: "火焰框" } : null,
        },
      ];
      const zones = [{ id: "collab", name: "聯名" }];
      const tabNames = () =>
        within(screen.getByRole("navigation", { name: "外觀分類" }))
          .getAllByRole("link")
          .map((link) => link.textContent);

      it("shows a chain as one card, counted once, opening on the level to buy", async () => {
        await renderPage(shop({ cosmetics: chain(true, false), cosmeticCategories: zones }), true);
        expect(tabNames()).toEqual(expect.arrayContaining(["全部 1", "聯名 1", "玩家框 1"]));
        const [card] = cosmeticCards();
        expect(cosmeticCards()).toHaveLength(1);
        expect(card).toHaveAccessibleName("火焰框");
        expect(within(card).getByRole("radio", { name: "CLASSIFIED" })).toBeChecked();
        const panels = card.querySelectorAll("[data-level-panel]");
        expect(panels[0]).toHaveTextContent("已擁有");
        expect(panels[1]).toHaveTextContent("20 點");
        const upgrade = within(panels[1] as HTMLElement).getByRole("button", { name: "升級" });
        const dialog = document.getElementById(upgrade.getAttribute("popovertarget") ?? "");
        expect(dialog).toHaveTextContent("要用 20 點把「火焰框」升級成「火焰框・烈焰」嗎？");
        expect(dialog).toHaveTextContent("升級後兩個外觀都保留");
        expect(within(dialog!).getByRole("button", { name: "確認升級" })).toHaveAttribute("type", "submit");
        const ids = Array.from(document.querySelectorAll("[id]")).map((el) => el.id);
        expect(new Set(ids).size).toBe(ids.length);
      });

      it("asks for the base first, and gives visitors a sign-in on the base", async () => {
        await renderPage(shop({ cosmetics: chain(false, false) }), true);
        const [card] = cosmeticCards();
        expect(within(card).getByRole("radio", { name: "RESTRICTED" })).toBeChecked();
        const blaze = card.querySelectorAll("[data-level-panel]")[1] as HTMLElement;
        expect(blaze).toHaveTextContent("需先擁有「火焰框」");
        expect(within(blaze).queryByRole("button")).not.toBeInTheDocument();
      });

      it("opens a visitor's card on the base with sign-in links", async () => {
        await renderPage(shop({ cosmetics: chain(null, null) }), false);
        const [card] = cosmeticCards();
        expect(within(card).getByRole("radio", { name: "RESTRICTED" })).toBeChecked();
        const blaze = card.querySelectorAll("[data-level-panel]")[1] as HTMLElement;
        expect(within(blaze).getByRole("link", { name: /登入/ })).toBeInTheDocument();
      });

      it("hides the card under 隱藏已擁有 only once every level is owned", async () => {
        await renderPage(shop({ cosmetics: chain(true, false) }), true, { owned: "hide" });
        expect(cosmeticCards()).toHaveLength(1);
      });

      it("opens a fully owned chain on its last level", async () => {
        await renderPage(shop({ cosmetics: chain(true, true) }), true);
        expect(within(cosmeticCards()[0]).getByRole("radio", { name: "CLASSIFIED" })).toBeChecked();
      });

      it("drops a fully owned chain under 隱藏已擁有", async () => {
        await renderPage(shop({ cosmetics: chain(true, true) }), true, { owned: "hide" });
        expect(cosmeticCards()).toHaveLength(0);
        expect(screen.getByText(/這類外觀你都擁有了/)).toBeInTheDocument();
      });
    });
  });

  describe("home page (spec point-shop 商店首頁的區塊)", () => {
    const item = (id: string, kind: string, over: object = {}) => ({
      id,
      kind,
      name: id,
      price: 10,
      look: { template: "title.basic", params: { text: id, textColor: "#ffd166" }, imageUrl: null },
      owned: false,
      stock: null,
      ...over,
    });
    const goods = [
      item("雪花框", "frame", { saleEndsOn: "2026-12-24" }),
      ...["f1", "f2", "f3", "f4", "f5"].map((id) => item(id, "frame")),
      item("稱號一", "title"),
    ] as NonNullable<Shop["cosmetics"]>;
    const ref = (id: string) => ({ type: "cosmetic" as const, id });
    const homeShop = (over: Partial<Shop> = {}) =>
      shop({
        cosmetics: goods,
        home: {
          focus: [ref("雪花框"), ref("gone")],
          rows: [
            { kind: "title", cards: [ref("稱號一")] },
            { kind: "frame", cards: ["f5", "f4", "f3", "f2"].map(ref) },
          ],
          earn: { checkedInToday: false, claimable: 2 },
        },
        ...over,
      });
    const pool = (id: string, over: object = {}) => ({ ...visitorPool(), id, title: id, ...over });
    const renderHome = async (data: Shop, member: boolean, draws: Partial<DrawPools> | null) => {
      const answer = {
        pools: [],
        others: [],
        spotlight: null,
        collection: { partCount: 0, ownedCount: null },
        balance: null,
        canvas: DRAW_CANVAS,
        ...draws,
      };
      if (draws) (fetchDrawPools as jest.Mock).mockResolvedValue(answer);
      else (fetchDrawPools as jest.Mock).mockRejectedValue(new Error("down"));
      await renderPage(data, member, {});
    };
    /** The blocks' headings (the closed purchase dialogs have their own). */
    const headings = () =>
      screen
        .getAllByRole("heading", { level: 2 })
        .filter((h) => !h.closest("[popover]"))
        .map((h) => h.textContent);

    it("leads with the pool that goes first and three more, then the rest in order", async () => {
      await renderHome(homeShop(), true, {
        pools: [...["p1", "p2", "p3", "p4"].map((id) => pool(id)), visitorPool()],
        spotlight: { poolId: "xmas", look: drawPreview() },
      });
      expect(headings()).toEqual(["耶誕抽獎", "賺點數", "限時與限量", "外觀", "冰炫風"]);
      const first = screen.getByRole("region", { name: "耶誕抽獎" });
      expect(within(first).getByRole("link", { name: "查看獎池" })).toHaveAttribute("href", "/shop/draws/xmas");
      const others = within(screen.getByRole("list", { name: "其他獎池" })).getAllByRole("link");
      expect(others.map((link) => link.getAttribute("href"))).toEqual(
        ["p1", "p2", "p3"].map((id) => `/shop/draws/${id}`),
      );
      expect(screen.getByRole("link", { name: "看全部獎池" })).toHaveAttribute("href", "/shop/draws");
    });

    it("shows announced pools while none is open, never ended ones", async () => {
      await renderHome(homeShop(), false, {
        others: [
          pool("新年池", { status: "upcoming", startsAt: "2027-01-01T04:00:00.000Z" }),
          pool("萬聖池", { status: "ended" }),
        ],
      });
      expect(headings()[0]).toBe("即將開放的外觀補給");
      const cards = within(screen.getByRole("list", { name: "即將開放的獎池" })).getAllByRole("link");
      expect(cards).toHaveLength(1);
      expect(cards[0]).toHaveTextContent("1/1 12:00 開放");
    });

    it("leads with 限時與限量 without a pool to show, or when the pools cannot be read", async () => {
      await renderHome(homeShop(), false, { others: [pool("萬聖池", { status: "ended" })] });
      expect(headings()).toEqual(["限時與限量", "賺點數", "外觀", "冰炫風"]);
      expect(document.querySelector("[data-home-draws]")).toBeNull();
      cleanup();
      await renderHome(homeShop(), false, null);
      expect(headings()).toEqual(["限時與限量", "賺點數", "外觀", "冰炫風"]);
    });

    it("shows the backend's cards in its order, each once and to buy, with every kind's count", async () => {
      await renderHome(homeShop(), true, {});
      expect(shelf("限時與限量").map((card) => card.textContent)).toEqual([expect.stringContaining("雪花框")]);
      expect(ids(shelf("玩家框"))).toEqual(["f5", "f4", "f3", "f2"].map((id) => `product-cosmetic-${id}`));
      expect(within(shelf("玩家框")[0]).getByRole("button", { name: "購買" })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /^看全部\s?玩家框 6 件$/ })).toHaveAttribute(
        "href",
        "/shop?category=frame#shelf-cosmetics",
      );
      expect(screen.getByRole("link", { name: "看全部外觀" })).toHaveAttribute(
        "href",
        "/shop?view=looks#shelf-cosmetics",
      );
      const allIds = Array.from(document.querySelectorAll("[id]")).map((el) => el.id);
      expect(new Set(allIds).size).toBe(allIds.length);
      // Old links (published messages) still land on a block of the home page.
      for (const id of ["shelf-tasks", "shelf-cosmetics", "shelf-ice-creams"]) {
        expect(allIds.filter((each) => each === id)).toHaveLength(1);
      }
    });

    it("lets a member claim a limited ice cream, and only links without one", async () => {
      await renderHome(homeShop(), true, {});
      expect(ids(shelf("冰炫風"))).toEqual(["product-c1", "product-c2"]);
      expect(screen.getByRole("link", { name: "看冰炫風" })).toHaveAttribute("href", "/shop?view=ice-creams");
      cleanup();
      await renderHome(homeShop({ iceCampaigns: [] }), true, {});
      expect(screen.queryByRole("list", { name: "冰炫風" })).not.toBeInTheDocument();
      expect(screen.getByRole("link", { name: "看冰炫風" })).toBeInTheDocument();
    });

    it("still shows four of each kind when an older backend sends no picks", async () => {
      await renderHome(homeShop({ home: undefined }), true, {});
      expect(headings()).toEqual(["賺點數", "外觀", "冰炫風"]);
      expect(shelf("玩家框")).toHaveLength(4);
    });
  });

  describe("avatar parts on the 外觀 shelf (spec point-shop 外觀貨架的頭像部件卡片)", () => {
    const CANVAS = { size: 1024, face: { x: 312, y: 112, size: 400 } };
    const cap = {
      id: "cap",
      slot: "headwear",
      slotLabel: "帽子",
      name: "鴨舌帽",
      imageUrl: "/media/images/cap.png",
      price: 20,
      owned: false,
      purchase: { balance: 50, balanceAfter: 30 },
    };
    const cardOf = (id: string) => document.getElementById(`product-avatar-part-${id}`)!.closest("li") as HTMLElement;

    it("adds no 頭像 tab when nothing is on sale, and no shop tab of its own", async () => {
      await renderPage(shop({ avatarParts: [], avatarCanvas: CANVAS }), false);
      expect(document.getElementById("shelf-avatar-parts")).toBeNull();
      const tabs = screen.queryByRole("navigation", { name: "外觀分類" });
      if (tabs) expect(within(tabs).queryByRole("link", { name: /頭像/ })).toBeNull();
      const nav = screen.getByRole("navigation", { name: "商店分頁" });
      expect(within(nav).queryByRole("link", { name: "頭像部件" })).toBeNull();
    });

    it("lists the parts with price and a confirmed purchase for members", async () => {
      await renderPage(
        shop({
          avatarParts: [
            cap,
            {
              ...cap,
              id: "glasses",
              slot: "glasses",
              slotLabel: "臉部飾品",
              name: "圓框",
              owned: true,
              purchase: null,
            },
          ],
          avatarCanvas: CANVAS,
        }),
        true,
      );
      expect(screen.getByRole("region", { name: "外觀" })).toContainElement(cardOf("cap"));
      const card = cardOf("cap");
      expect(card).toHaveTextContent("鴨舌帽");
      expect(card).toHaveTextContent("20 點");
      expect(card).toHaveTextContent("頭像・帽子");
      expect(within(card).getByRole("button", { name: "購買" })).toHaveAttribute(
        "popovertarget",
        "buy-avatar-part-cap",
      );
      expect(card).toHaveTextContent("目前 50 點");
      expect(card.querySelector('[data-avatar="full"]')).not.toBeNull();
      const owned = cardOf("glasses");
      expect(owned).toHaveTextContent("已擁有");
      expect(within(owned).getByRole("link", { name: "到頭像分頁換上" })).toHaveAttribute("href", "/member?tab=avatar");
      expect(owned.querySelector('[data-avatar="face"]')).not.toBeNull();
      const tabs = screen.getByRole("navigation", { name: "外觀分類" });
      expect(within(tabs).getByRole("link", { name: /頭像/ })).toHaveAttribute(
        "href",
        "/shop?category=avatar#shelf-cosmetics",
      );
    });

    it("sections the 頭像 tab by slot", async () => {
      const bob = { ...cap, id: "bob", slot: "hair", slotLabel: "髮型", slotOrder: 7, name: "鮑伯頭" };
      await renderPage(shop({ avatarParts: [{ ...cap, slotOrder: 9 }, bob], avatarCanvas: CANVAS }), true, {
        category: "avatar",
      });
      const shelf = screen.getByRole("region", { name: "外觀" });
      expect(
        within(shelf)
          .getAllByRole("heading", { level: 3 })
          .map((h) => h.textContent),
      ).toEqual(["髮型", "帽子"]);
      expect(document.getElementById("product-avatar-part-slot-hair-bob")).not.toBeNull();
    });

    it("shows a limit, sold out, a last day and a teaser from the backend", async () => {
      await renderPage(
        shop({
          avatarParts: [
            { ...cap, stockLimit: 50, remaining: 2, saleEndsOn: "2026-12-31" },
            { ...cap, id: "gone", name: "聖誕帽", stockLimit: 10, remaining: 0, soldOut: true, purchase: null },
            {
              ...cap,
              id: "soon",
              name: "新年頭帶",
              upcoming: true,
              saleStartsAt: "2026-12-31T16:00:00.000Z",
              purchase: null,
            },
          ],
          avatarCanvas: CANVAS,
        }),
        true,
      );
      const limited = cardOf("cap");
      expect(limited).toHaveTextContent("限量 50 份");
      expect(limited).toHaveTextContent("2 / 50 份");
      expect(limited).toHaveTextContent("12/31 停售");
      const gone = cardOf("gone");
      expect(gone).toHaveTextContent("已售完");
      expect(within(gone).queryByRole("button", { name: "購買" })).toBeNull();
      const soon = cardOf("soon");
      expect(soon).toHaveTextContent("1/1 00:00 開賣");
      expect(within(soon).queryByRole("button", { name: "購買" })).toBeNull();
    });

    it("draws an outfit on the base it is made for and names that base", async () => {
      const coat = {
        ...cap,
        id: "coat",
        slot: "outfit",
        slotLabel: "服裝",
        name: "外套",
        imageUrl: "/media/images/coat.png",
        base: { name: "預設女", imageUrl: "/media/images/girl.png" },
      };
      await renderPage(shop({ avatarParts: [coat], avatarCanvas: CANVAS }), true);
      const card = cardOf("coat");
      expect(card).toHaveTextContent("適用：預設女");
      const layers = [...card.querySelectorAll("[data-avatar-layer]")].map((img) =>
        img.getAttribute("data-avatar-layer"),
      );
      expect(layers).toEqual(["base", "outfit"]);
    });

    describe("適用角色 (spec point-shop 頭像分頁依適用角色篩選)", () => {
      const bases = [
        { id: "girl", name: "少女", imageUrl: "/media/images/girl.png" },
        { id: "boy", name: "少年", imageUrl: "/media/images/boy.png" },
      ];
      const outfit = (id: string, name: string, base: { id: string; name: string } | null) => ({
        ...cap,
        id,
        name,
        slot: "outfit",
        slotLabel: "服裝",
        slotOrder: 2,
        imageUrl: `/media/images/${id}.png`,
        base: base ? { ...base, imageUrl: `/media/images/${base.id}.png` } : null,
      });
      const data = () =>
        shop({
          avatarParts: [
            outfit("coat", "外套", { id: "girl", name: "少女" }),
            outfit("suit", "西裝", { id: "boy", name: "少年" }),
            outfit("tee", "舊 T 恤", null),
            { ...cap, slotOrder: 9 },
          ],
          avatarCanvas: CANVAS,
          avatarBases: bases,
        });

      it("lists every outfit by default, and links each base keeping the tab", async () => {
        await renderPage(data(), true, { category: "avatar" });
        const nav = screen.getByRole("navigation", { name: "適用角色" });
        const links = within(nav).getAllByRole("link");
        expect(links.map((link) => link.textContent)).toEqual(["全部", "少女", "少年"]);
        expect(links[0]).toHaveAttribute("aria-current", "true");
        expect(links[1]).toHaveAttribute("href", "/shop?category=avatar&base=girl#shelf-cosmetics");
        for (const id of ["slot-outfit-coat", "slot-outfit-suit", "slot-outfit-tee", "slot-headwear-cap"]) {
          expect(document.getElementById(`product-avatar-part-${id}`)).not.toBeNull();
        }
      });

      it("narrows outfits to the chosen base and those bound to none, keeping counts and other slots", async () => {
        await renderPage(data(), true, { category: "avatar", base: "girl" });
        expect(document.getElementById("product-avatar-part-slot-outfit-coat")).not.toBeNull();
        expect(document.getElementById("product-avatar-part-slot-outfit-tee")).not.toBeNull();
        expect(document.getElementById("product-avatar-part-slot-outfit-suit")).toBeNull();
        expect(document.getElementById("product-avatar-part-slot-headwear-cap")).not.toBeNull();
        const nav = screen.getByRole("navigation", { name: "適用角色" });
        expect(within(nav).getByRole("link", { name: /少女/ })).toHaveAttribute("aria-current", "true");
        const tabs = screen.getByRole("navigation", { name: "外觀分類" });
        expect(within(tabs).getByRole("link", { name: /頭像/ })).toHaveTextContent("4");
        expect(within(tabs).getByRole("link", { name: /頭像/ })).toHaveAttribute(
          "href",
          "/shop?category=avatar#shelf-cosmetics",
        );
        expect(screen.getByRole("link", { name: "隱藏已擁有" })).toHaveAttribute(
          "href",
          "/shop?category=avatar&base=girl&owned=hide#shelf-cosmetics",
        );
      });

      it("ignores the base on other tabs and without the backend's bases", async () => {
        await renderPage(data(), true, { base: "girl" });
        expect(screen.queryByRole("navigation", { name: "適用角色" })).toBeNull();
        await renderPage(shop({ avatarParts: data().avatarParts, avatarCanvas: CANVAS }), true, {
          category: "avatar",
          base: "girl",
        });
        expect(screen.queryByRole("navigation", { name: "適用角色" })).toBeNull();
        expect(document.getElementById("product-avatar-part-slot-outfit-suit")).not.toBeNull();
      });
    });

    it("draws a part over the backend's backdrop and previews the member wearing it", async () => {
      const preview = {
        canvas: CANVAS,
        layers: [
          { slot: "base", imageUrl: "/media/images/me.png" },
          { slot: "headwear", imageUrl: "/media/images/cap.png" },
        ],
      };
      await renderPage(
        shop({ avatarParts: [{ ...cap, backdrop: "/media/images/face.png", preview }], avatarCanvas: CANVAS }),
        true,
      );
      const card = cardOf("cap");
      const picture = [...card.querySelectorAll("[data-avatar-layer]")].filter(
        (img) => !img.closest("[data-avatar-wearing]"),
      );
      expect(picture.map((img) => img.getAttribute("src"))).toEqual([
        "http://localhost:3001/media/images/face.png",
        "http://localhost:3001/media/images/cap.png",
      ]);
      const wearing = card.querySelector("[data-avatar-wearing]") as HTMLElement;
      expect(wearing).toHaveTextContent("裝備後的樣子");
      expect([...wearing.querySelectorAll("[data-avatar-layer]")].map((img) => img.getAttribute("src"))).toEqual([
        "http://localhost:3001/media/images/me.png",
        "http://localhost:3001/media/images/cap.png",
      ]);
    });

    it("draws back hair behind the base on the card (spec member-avatar 部件圖示的襯底)", async () => {
      const picture = ["hair-back", "base", "hair"].map((layer) => ({ slot: layer, layer, imageUrl: `/${layer}.png` }));
      await renderPage(shop({ avatarParts: [{ ...cap, picture }], avatarCanvas: CANVAS }), true);
      const drawn = [...cardOf("cap").querySelectorAll<HTMLElement>("[data-avatar-layer]")].filter(
        (img) => !img.closest("[data-avatar-wearing]"),
      );
      expect(drawn.map((img) => img.dataset.avatarLayer)).toEqual(["hair-back", "base", "hair"]);
    });

    it("gives visitors a sign-in link", async () => {
      await renderPage(shop({ avatarParts: [{ ...cap, owned: null, purchase: null }], avatarCanvas: CANVAS }), false);
      const card = cardOf("cap");
      expect(within(card).getByRole("link", { name: "登入會員後即可購買" })).toHaveAttribute("href", "/member/login");
      expect(within(card).queryByRole("button", { name: "購買" })).toBeNull();
    });
  });
});
