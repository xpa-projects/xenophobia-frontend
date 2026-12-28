import { drawHistoryHref, formatChance, poolScopeText, RARITIES, rarityOf } from "./avatar-draws";

describe("avatar draw texts", () => {
  it("names all five rarities, each in its own colour", () => {
    const all = Object.values(RARITIES);
    expect(all.map((rarity) => rarity.label)).toEqual(["普通", "精良", "稀有", "史詩", "傳說"]);
    expect(new Set(all.map((rarity) => rarity.text)).size).toBe(5);
    expect(rarityOf("mythic").label).toBe("mythic");
  });

  it("writes chances with two decimals at most, never rounding a real one to 0", () => {
    expect([0, 0.004, 0.04, 1.667, 54, 100].map(formatChance)).toEqual([
      "0%",
      "不到 0.01%",
      "0.04%",
      "1.67%",
      "54%",
      "100%",
    ]);
  });

  it("says what a pool holds and where the record is", () => {
    expect(poolScopeText({ kind: "all", scopeName: null })).toBe("全部部位");
    expect(poolScopeText({ kind: "base", scopeName: "小美" })).toBe("角色：小美");
    expect(poolScopeText({ kind: "slot", scopeName: "髮型" })).toBe("部位：髮型");
    expect(poolScopeText({ kind: "event", scopeName: null })).toBe("活動");
    expect([drawHistoryHref(1), drawHistoryHref(3)]).toEqual([
      "/shop/draws#draw-history",
      "/shop/draws?page=3#draw-history",
    ]);
  });
});
