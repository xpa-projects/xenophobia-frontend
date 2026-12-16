import { render, screen, within } from "@testing-library/react";
import type { IceShowcaseItem } from "@/types/ice-cream";
import { IceShowcaseStrip } from "./ice-showcase-strip";

const items: IceShowcaseItem[] = [
  {
    id: "i20",
    serial: 20,
    cup: { name: "聖誕杯", template: "cup.classic", params: { lineColor: "#f5f5f5", cupColor: "#c62a2f" } },
    issuerName: "管理員",
  },
  { id: "i12", serial: 12, cup: null, issuerName: "阿明" },
];

describe("IceShowcaseStrip", () => {
  it("renders nothing without shown ice creams", () => {
    const { container } = render(<IceShowcaseStrip items={[]} />);
    expect(container).toBeEmptyDOMElement();
    const { container: missing } = render(<IceShowcaseStrip />);
    expect(missing).toBeEmptyDOMElement();
  });

  it("names each cup and opens a card with the cup, number, cup name and issuer", () => {
    render(<IceShowcaseStrip items={items} />);

    const buttons = screen.getAllByRole("button");
    expect(buttons.map((button) => button.getAttribute("aria-label"))).toEqual(["冰炫風 #20", "冰炫風 #12"]);

    const cardOf = (button: HTMLElement) => document.getElementById(button.getAttribute("popovertarget")!)!;
    const card = cardOf(buttons[0]);
    expect(card).toHaveAttribute("popover", "auto");
    expect(card).toHaveAttribute("role", "dialog");
    expect(card).toHaveAccessibleName("冰炫風 #20");
    expect(card).toHaveTextContent("杯子：聖誕杯");
    expect(card).toHaveTextContent("管理員 發行");
    expect(card.querySelector("svg[data-cup='cup.classic']")).not.toBeNull();
    expect(within(cardOf(buttons[1])).getByText("杯子：預設杯")).toBeInTheDocument();
  });
});
