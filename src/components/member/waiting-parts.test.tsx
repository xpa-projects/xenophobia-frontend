import { render, screen, within } from "@testing-library/react";
import { DRAW_CANVAS } from "@/test-fixtures/avatar-draw";
import type { WaitingPart } from "@/types/avatar";
import { WaitingParts } from "./waiting-parts";

const waiting = (id: string, source: WaitingPart["base"]["source"]): WaitingPart => ({
  id,
  name: `小美長髮 ${id}`,
  slot: "hair",
  slotLabel: "髮型",
  imageUrl: `/media/images/${id}.png`,
  base: { id: "mei", name: "小美", imageUrl: "/media/images/mei.png", source },
});

describe("WaitingParts", () => {
  it("shows nothing without parts", () => {
    const { container } = render(<WaitingParts parts={[]} canvas={DRAW_CANVAS} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("draws the backend's picture, back hair behind the character", () => {
    const file = (slot: string, name: string) => ({ slot, layer: name, imageUrl: `/media/images/${name}.png` });
    const picture = [file("hair", "hair-back"), file("base", "base"), file("hair", "hair")];
    const { container } = render(
      <WaitingParts canvas={DRAW_CANVAS} parts={[{ ...waiting("a", { way: "none", pools: [] }), picture }]} />,
    );
    const drawn = [...container.querySelectorAll("img")].map((img) => img.dataset.avatarLayer);
    expect(drawn).toEqual(["hair-back", "base", "hair"]);
  });

  it("names the character each part needs and how to get it", () => {
    render(
      <WaitingParts
        canvas={DRAW_CANVAS}
        parts={[
          waiting("a", {
            way: "draw",
            pools: [
              { id: "all", title: "全抽池" },
              { id: "mei", title: "小美池" },
            ],
          }),
          waiting("b", { way: "shop", pools: [] }),
          waiting("c", { way: "reward", pools: [] }),
          waiting("d", { way: "none", pools: [] }),
        ]}
      />,
    );
    const items = within(screen.getByRole("list", { name: "等待角色" })).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "小美長髮 a髮型・需要角色：小美可以抽：全抽池、小美池",
      "小美長髮 b髮型・需要角色：小美到點數商店購買",
      "小美長髮 c髮型・需要角色：小美從活動獎勵取得",
      "小美長髮 d髮型・需要角色：小美這個角色目前無法取得",
    ]);
    expect(within(items[0]).getByRole("link", { name: "全抽池" })).toHaveAttribute("href", "/shop/draws/all");
    expect(within(items[1]).getByRole("link")).toHaveAttribute("href", "/shop?category=avatar#shelf-cosmetics");
  });
});
