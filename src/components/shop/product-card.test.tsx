import { render, screen } from "@testing-library/react";
import { ProductCard } from "./product-card";

/** The picture area: the element holding the overlay (jsdom does no layout, so these check the classes). */
function pictureArea() {
  return screen.getByTestId("overlay").parentElement!.parentElement!;
}

describe("ProductCard picture (spec point-shop 外觀卡片的配色預覽)", () => {
  beforeEach(() => {
    render(
      <ul>
        <ProductCard
          id="product-t1"
          name="派對常客"
          price="10 點"
          terms={["稱號・永久"]}
          action={<span>購買</span>}
          picture={
            <span data-member-title>
              <span className="truncate">傳奇總榜派對常客鐵人</span>
            </span>
          }
          pictureOverlay={<span data-testid="overlay">色塊</span>}
        />
      </ul>,
    );
  });

  it("may shrink below its content, so the swatches anchored to its right edge stay in the card", () => {
    expect(pictureArea()).toHaveClass("min-w-0");
  });

  it("lets a long title wrap at every width instead of widening the picture", () => {
    const preview = screen.getByText("傳奇總榜派對常客鐵人").closest("[data-member-title]")!.parentElement!;
    expect(preview).toHaveClass("[&_[data-member-title]_.truncate]:whitespace-normal");
    expect(preview.className).not.toContain("max-sm:[&_[data-member-title]_.truncate]");
  });
});
