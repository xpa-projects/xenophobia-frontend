import { parseShopView, shopDateText, shopViewHref } from "./shop-views";

describe("shop views", () => {
  it("reads the view, anything unknown being the home page", () => {
    expect(parseShopView({})).toBe("home");
    for (const view of ["looks", "ice-creams", "earn"] as const) expect(parseShopView({ view })).toBe(view);
    expect(parseShopView({ view: "abc" })).toBe("home");
    expect(parseShopView({ view: ["looks", "earn"] })).toBe("home");
  });

  it("opens 外觀 for addresses from before the views", () => {
    expect(parseShopView({ category: "helmet" })).toBe("looks");
    expect(parseShopView({ owned: "hide" })).toBe("looks");
    expect(parseShopView({ base: "girl" })).toBe("looks");
  });

  it("lets the view win over the 外觀 settings", () => {
    expect(parseShopView({ view: "earn", category: "helmet" })).toBe("earn");
  });

  it("writes the addresses and dates", () => {
    expect(shopViewHref("home")).toBe("/shop");
    expect(shopViewHref("earn")).toBe("/shop?view=earn");
    expect(shopDateText("2026-12-25")).toBe("2026/12/25");
  });
});
