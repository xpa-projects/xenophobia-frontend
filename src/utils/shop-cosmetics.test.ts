import {
  avatarCards,
  cosmeticCards,
  cosmeticTabs,
  defaultLevel,
  fittingBase,
  kindSections,
  parseHideOwned,
  parseShopBase,
  parseShopCategory,
  sectionsFor,
  shopCosmeticsHref,
  shownGroups,
  slotSections,
  zoneSections,
} from "./shop-cosmetics";

const zones = [
  { id: "limited", name: "限定" },
  { id: "collab", name: "聯名" },
  { id: "spring", name: "新春" },
];

const item = (id: string, kind: string, categoryIds: string[], owned: boolean | null = false) => ({
  id,
  kind,
  categoryIds,
  owned,
});

// 2 titles, 1 frame, 2 cups; a title and a cup in 限定, the frame in 聯名, nothing in 新春 or stamps.
const items = [
  item("t1", "title", ["limited"]),
  item("t2", "title", [], true),
  item("f1", "frame", ["collab", "gone-zone"]),
  item("c1", "cup", ["limited"], null),
  item("c2", "cup", [], null),
];

describe("cosmeticTabs", () => {
  it("lists the zones in their order, then the kinds, leaving out empty tabs", () => {
    const tabs = cosmeticTabs(zones, items);
    expect(tabs.map((g) => [g.key, g.label, g.items.map((i) => i.id)])).toEqual([
      ["limited", "限定", ["t1", "c1"]],
      ["collab", "聯名", ["f1"]],
      ["title", "稱號", ["t1", "t2"]],
      ["frame", "玩家框", ["f1"]],
      ["cup", "冰炫風杯", ["c1", "c2"]],
    ]);
  });

  it("has only kind tabs without zones, and none without items", () => {
    expect(cosmeticTabs([], items).map((g) => g.key)).toEqual(["title", "frame", "cup"]);
    expect(cosmeticTabs(zones, [])).toEqual([]);
  });

  it("treats an older backend's items without zones as in no zone", () => {
    expect(cosmeticTabs(zones, [{ id: "x", kind: "title", owned: false }]).map((g) => g.key)).toEqual(["title"]);
  });
});

describe("helmet tabs", () => {
  // Spec point-shop 外觀貨架的分類分頁 頭盔分頁: helmets sit between stamp looks and cups.
  const shelf = [
    item("s1", "stamp", []),
    item("h1", "helmet", []),
    item("h2", "helmet", []),
    item("c1", "cup", [], null),
  ];

  it("lists 頭盔 after 集點卡外觀 and before 冰炫風杯, as a tab and as a 全部 section", () => {
    expect(cosmeticTabs([], shelf).map((g) => [g.key, g.label, g.items.length])).toEqual([
      ["stamp", "集點卡外觀", 1],
      ["helmet", "頭盔", 2],
      ["cup", "冰炫風杯", 1],
    ]);
    expect(kindSections(shelf).map((g) => g.key)).toEqual(["stamp", "helmet", "cup"]);
  });

  it("opens ?category=helmet as one section of both helmets", () => {
    const tabs = cosmeticTabs([], shelf);
    expect(parseShopCategory("helmet", tabs)).toBe("helmet");
    expect(sectionsFor("helmet", [], shelf, tabs).map((g) => g.items.map((i) => i.id))).toEqual([["h1", "h2"]]);
    expect(shopCosmeticsHref("helmet", false)).toBe("/shop?category=helmet#shelf-cosmetics");
  });
});

describe("kindSections", () => {
  it("puts each item once, under its kind, in shelf order", () => {
    const sections = kindSections(items);
    expect(sections.map((g) => [g.key, g.items.map((i) => i.id)])).toEqual([
      ["title", ["t1", "t2"]],
      ["frame", ["f1"]],
      ["cup", ["c1", "c2"]],
    ]);
    expect(sections.flatMap((g) => g.items)).toHaveLength(items.length);
  });
});

describe("parseShopCategory", () => {
  const tabs = cosmeticTabs(zones, items);

  it("accepts a zone or a kind that has items", () => {
    expect(parseShopCategory("limited", tabs)).toBe("limited");
    expect(parseShopCategory("cup", tabs)).toBe("cup");
  });

  it("falls back to 全部 for anything missing, unknown, empty or the old 其他", () => {
    expect(parseShopCategory(undefined, tabs)).toBe("all");
    expect(parseShopCategory("abc", tabs)).toBe("all");
    expect(parseShopCategory("spring", tabs)).toBe("all");
    expect(parseShopCategory("stamp", tabs)).toBe("all");
    expect(parseShopCategory("other", tabs)).toBe("all");
    expect(parseShopCategory(["limited"], tabs)).toBe("all");
  });
});

describe("parseHideOwned", () => {
  it("hides owned items only for a signed-in member asking for it", () => {
    expect(parseHideOwned("hide", true)).toBe(true);
    expect(parseHideOwned("hide", false)).toBe(false);
    expect(parseHideOwned(undefined, true)).toBe(false);
    expect(parseHideOwned("yes", true)).toBe(false);
  });
});

describe("zoneSections", () => {
  const stamps = [
    item("s1", "stamp", []),
    item("s2", "stamp", ["collab", "limited"]),
    item("s3", "stamp", ["gone-zone"]),
    item("s4", "stamp", ["limited"]),
    item("t1", "title", ["limited"]),
  ];

  it("puts 其他 first, then the zones in their order, an item in two zones in both", () => {
    expect(zoneSections("stamp", zones, stamps).map((g) => [g.key, g.label, g.items.map((i) => i.id)])).toEqual([
      ["none", "其他", ["s1", "s3"]],
      ["limited", "限定", ["s2", "s4"]],
      ["collab", "聯名", ["s2"]],
    ]);
  });

  it("has only 其他 without zones, and leaves out empty sections", () => {
    expect(zoneSections("stamp", [], stamps).map((g) => [g.key, g.items.length])).toEqual([["none", 4]]);
    expect(zoneSections("title", zones, stamps).map((g) => g.key)).toEqual(["limited"]);
    expect(zoneSections("cup", zones, stamps)).toEqual([]);
  });
});

describe("sectionsFor", () => {
  const tabs = cosmeticTabs(zones, items);

  it("gives 全部 the kind sections, a kind its zone sections and a zone its own tab", () => {
    expect(sectionsFor("all", zones, items, tabs).map((g) => g.key)).toEqual(["title", "frame", "cup"]);
    expect(sectionsFor("cup", zones, items, tabs).map((g) => [g.key, g.items.map((i) => i.id)])).toEqual([
      ["none", ["c2"]],
      ["limited", ["c1"]],
    ]);
    expect(sectionsFor("limited", zones, items, tabs).map((g) => [g.key, g.items.map((i) => i.id)])).toEqual([
      ["limited", ["t1", "c1"]],
    ]);
  });
});

describe("shownGroups", () => {
  const tabs = cosmeticTabs(zones, items);

  it("keeps every section without hiding", () => {
    expect(shownGroups(kindSections(items), false).map((g) => g.key)).toEqual(["title", "frame", "cup"]);
  });

  it("hides owned collectibles but never cups, dropping sections left empty", () => {
    const titles = sectionsFor("title", zones, items, tabs);
    expect(shownGroups(titles, true).map((g) => [g.key, g.items.map((i) => i.id)])).toEqual([["limited", ["t1"]]]);
    const cups = sectionsFor("cup", zones, items, tabs);
    expect(shownGroups(cups, true).map((g) => g.items.map((i) => i.id))).toEqual([["c2"], ["c1"]]);
    expect(shownGroups([{ key: "title", label: "稱號", items: [item("t2", "title", [], true)] }], true)).toEqual([]);
  });

  it("does not change the tabs' own counts", () => {
    shownGroups(tabs, true);
    expect(tabs.find((g) => g.key === "title")?.items).toHaveLength(2);
  });
});

describe("shopCosmeticsHref", () => {
  it("keeps the tab and the toggle and lands on the shelf", () => {
    expect(shopCosmeticsHref("all", false)).toBe("/shop?view=looks#shelf-cosmetics");
    expect(shopCosmeticsHref("cup", false)).toBe("/shop?category=cup#shelf-cosmetics");
    expect(shopCosmeticsHref("limited", true)).toBe("/shop?category=limited&owned=hide#shelf-cosmetics");
    expect(shopCosmeticsHref("all", true)).toBe("/shop?view=looks&owned=hide#shelf-cosmetics");
  });
});

describe("cosmeticCards", () => {
  const level = (id: string, upgradeFromId: string | null, owned: boolean | null, categoryIds: string[] = []) => ({
    id,
    kind: "frame",
    categoryIds,
    owned,
    upgradeFromId,
  });

  it("groups a chain into one card in the order of its base, taking the base's zones", () => {
    const cards = cosmeticCards([
      level("f1", null, true, ["collab"]),
      level("x", null, false),
      level("f3", "f2", false),
      level("f2", "f1", false, ["collab"]),
    ]);
    expect(cards.map((card) => [card.key, card.levels.map((l) => l.id)])).toEqual([
      ["f1", ["f1", "f2", "f3"]],
      ["x", ["x"]],
    ]);
    expect(cards[0]).toMatchObject({ kind: "frame", categoryIds: ["collab"], owned: false });
  });

  it("counts a chain once in the tabs and hides it only once every level is owned", () => {
    const partly = cosmeticCards([level("f1", null, true, ["collab"]), level("f2", "f1", false)]);
    const tabs = cosmeticTabs([{ id: "collab", name: "聯名" }], partly);
    expect(tabs.map((tab) => [tab.key, tab.items.length])).toEqual([
      ["collab", 1],
      ["frame", 1],
    ]);
    expect(shownGroups(kindSections(partly), true)).toHaveLength(1);
    const all = cosmeticCards([level("f1", null, true), level("f2", "f1", true)]);
    expect(shownGroups(kindSections(all), true)).toEqual([]);
    const visitor = cosmeticCards([level("f1", null, null), level("f2", "f1", null)]);
    expect(visitor[0].owned).toBeNull();
  });

  it("treats an upgrade whose level below is missing as a card of its own", () => {
    expect(cosmeticCards([level("f2", "gone", false)]).map((card) => card.key)).toEqual(["f2"]);
  });
});

describe("defaultLevel", () => {
  it("opens on the lowest level not owned, the last when all are, the base for visitors", () => {
    expect(defaultLevel([{ owned: true }, { owned: false }, { owned: false }])).toBe(1);
    expect(defaultLevel([{ owned: true }, { owned: true }])).toBe(1);
    expect(defaultLevel([{ owned: null }, { owned: null }])).toBe(0);
  });
});

describe("avatar parts on the shelf (spec point-shop 外觀貨架的頭像部件卡片)", () => {
  const part = (id: string, slot: string, slotLabel: string, slotOrder: number, extra = {}) => ({
    id,
    slot,
    slotLabel,
    slotOrder,
    owned: false as boolean | null,
    categoryIds: [] as string[],
    ...extra,
  });
  const cards = avatarCards([
    part("cap", "headwear", "帽子", 9, { categoryIds: ["xmas"] }),
    part("bob", "hair", "髮型", 7),
    part("beanie", "headwear", "帽子", 9, { owned: true }),
  ]);
  const zones = [{ id: "xmas", name: "聖誕" }];

  it("adds a 頭像 tab after the kinds and puts parts in their zones", () => {
    const tabs = cosmeticTabs(zones, cards);
    expect(tabs.map((tab) => [tab.key, tab.label, tab.items.length])).toEqual([
      ["xmas", "聖誕", 1],
      ["avatar", "頭像", 3],
    ]);
  });

  it("sections the 頭像 tab by slot in drawing order", () => {
    const sections = sectionsFor("avatar", zones, cards, cosmeticTabs(zones, cards));
    expect(sections.map((group) => [group.label, group.items.map((card) => card.part.id)])).toEqual([
      ["髮型", ["bob"]],
      ["帽子", ["cap", "beanie"]],
    ]);
  });

  it("hides owned parts with the owned toggle", () => {
    const sections = shownGroups(slotSections(cards), true);
    expect(sections.flatMap((group) => group.items.map((card) => card.part.id))).toEqual(["bob", "cap"]);
  });
});

describe("適用角色 (spec point-shop 頭像分頁依適用角色篩選)", () => {
  const bases = [{ id: "girl" }, { id: "boy" }];
  const card = (id: string, slot: string, baseId: string | null) => ({
    key: id,
    owned: false as boolean | null,
    part: { id, slot, base: baseId ? { id: baseId, name: baseId } : null },
  });
  const groups = [
    {
      key: "slot-outfit",
      label: "服裝",
      items: [card("coat", "outfit", "girl"), card("suit", "outfit", "boy"), card("tee", "outfit", null)],
    },
    { key: "slot-hair", label: "髮型", items: [card("crop", "hair", "boy")] },
    { key: "slot-headwear", label: "帽子", items: [card("cap", "headwear", null), card("beanie", "headwear", "boy")] },
    { key: "slot-foreground", label: "前景", items: [card("thumb", "foreground", null)] },
  ];

  it("reads a listed base on the 頭像 tab only, with two or more bases", () => {
    expect(parseShopBase("girl", "avatar", bases)).toBe("girl");
    expect(parseShopBase("ghost", "avatar", bases)).toBeNull();
    expect(parseShopBase("girl", "title", bases)).toBeNull();
    expect(parseShopBase("girl", "avatar", [{ id: "girl" }])).toBeNull();
    expect(parseShopBase(undefined, "avatar", bases)).toBeNull();
  });

  it("keeps bound parts for the base or for none, hats included, and every other slot", () => {
    const shown = shownGroups(fittingBase(groups, "girl"), false);
    expect(shown.map((group) => [group.key, group.items.map((item) => item.key)])).toEqual([
      ["slot-outfit", ["coat", "tee"]],
      ["slot-headwear", ["cap"]],
      ["slot-foreground", ["thumb"]],
    ]);
    expect(fittingBase(groups, null)).toEqual(groups);
  });

  it("keeps the base only on the 頭像 tab's links", () => {
    expect(shopCosmeticsHref("avatar", true, "girl")).toBe(
      "/shop?category=avatar&base=girl&owned=hide#shelf-cosmetics",
    );
    expect(shopCosmeticsHref("title", false, "girl")).toBe("/shop?category=title#shelf-cosmetics");
    expect(shopCosmeticsHref("avatar", false, null)).toBe("/shop?category=avatar#shelf-cosmetics");
  });
});
