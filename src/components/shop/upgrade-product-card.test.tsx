import { fireEvent, render, screen, within } from "@testing-library/react";
import { UpgradeProductCard } from "./upgrade-product-card";

const level = (key: string, name: string, action: string) => ({
  key,
  id: `product-${key}`,
  name,
  price: "10 點",
  terms: ["玩家框・永久"],
  action: <span>{action}</span>,
});

function renderCard(defaultIndex: number, prefix = "p") {
  return render(
    <ul>
      <UpgradeProductCard
        idPrefix={prefix}
        baseName="火焰框"
        defaultIndex={defaultIndex}
        levels={[
          level("f1", "火焰框", "已擁有"),
          level("f2", "火焰框・烈焰", "升級"),
          level("f3", "火焰框・業火", "需先擁有"),
        ]}
      />
    </ul>,
  );
}

describe("UpgradeProductCard", () => {
  it("names the card by its base and offers the levels as named radios in English", () => {
    renderCard(1);
    const card = screen.getByRole("listitem");
    expect(card).toHaveAccessibleName("火焰框");
    const group = within(card).getByRole("group", { name: "火焰框的等級" });
    const radios = within(group).getAllByRole("radio");
    const names = ["RESTRICTED", "CLASSIFIED", "COVERT"];
    radios.forEach((radio, index) => {
      expect(radio).toHaveAccessibleName(names[index]);
      expect(radio.closest("label")?.querySelector("[lang=en]")).toHaveTextContent(names[index]);
    });
    // On phones the tabs show numerals (hidden from assistive tech) and the panel writes the name out.
    expect(radios.map((radio) => radio.closest("label")?.querySelector("[aria-hidden]")?.textContent)).toEqual([
      "I",
      "II",
      "III",
    ]);
    card.querySelectorAll("[data-level-panel]").forEach((panel, index) => {
      expect(panel.querySelector("[lang=en]")).toHaveTextContent(names[index]);
      expect(panel.querySelector("[lang=en]")).toHaveClass("sm:hidden");
    });
    expect(screen.getByRole("radio", { name: "CLASSIFIED" })).toBeChecked();
  });

  it("holds one panel per level and moves the checked radio on a click", () => {
    const { container } = renderCard(0);
    const panels = container.querySelectorAll("[data-level-panel]");
    expect(Array.from(panels).map((panel) => panel.textContent?.includes("烈焰"))).toEqual([false, true, false]);
    expect(screen.getByRole("radio", { name: "RESTRICTED" })).toBeChecked();
    fireEvent.click(screen.getByRole("radio", { name: "COVERT" }));
    expect(screen.getByRole("radio", { name: "COVERT" })).toBeChecked();
    expect(container.querySelector(".upgrade-card")).toBeInTheDocument();
  });

  it("keeps ids and radio names unique for the same card in two sections", () => {
    const { container } = render(
      <ul>
        {["a", "b"].map((prefix) => (
          <UpgradeProductCard
            key={prefix}
            idPrefix={prefix}
            baseName="火焰框"
            defaultIndex={0}
            levels={[
              { ...level("f1", "火焰框", "x"), id: `product-${prefix}-f1` },
              { ...level("f2", "烈焰", "y"), id: `product-${prefix}-f2` },
            ]}
          />
        ))}
      </ul>,
    );
    const ids = Array.from(container.querySelectorAll("[id]")).map((el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);
    const names = new Set(
      Array.from(container.querySelectorAll("input[type=radio]")).map((r) => r.getAttribute("name")),
    );
    expect(names.size).toBe(2);
  });
});
