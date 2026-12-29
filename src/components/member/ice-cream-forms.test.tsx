import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { ChangeCupForm } from "./ice-cream-forms";

jest.mock("@/app/member/actions", () => ({}));

const stock = [
  { item: { id: "c-xmas", name: "聖誕杯", template: "cup.classic", params: { lineColor: "#ffffff" } }, count: 2 },
  { item: { id: "c-sakura", name: "櫻花杯", template: "cup.striped", params: { lineColor: "#ffffff" } }, count: 1 },
];

describe("ChangeCupForm", () => {
  it("offers each cup as a picture card named with what is left, the first one chosen", () => {
    render(<ChangeCupForm id="ice-20" serial={20} stock={stock} change={jest.fn()} />);

    const xmas = screen.getByRole("radio", { name: "聖誕杯，剩 2 個" });
    const sakura = screen.getByRole("radio", { name: "櫻花杯，剩 1 個" });
    expect(xmas).toBeChecked();
    expect(sakura).not.toBeChecked();
    expect(xmas.closest("label")?.querySelector("svg[data-cup='cup.classic']")).not.toBeNull();
    expect(screen.getByRole("group", { name: "選擇杯子（用掉一個，換不回預設杯）" })).toBeInTheDocument();
  });

  it("only opens the confirmation on 換上; 確認換上 sends the chosen cup and closes it", async () => {
    const change = jest.fn().mockResolvedValue({ ok: true, message: "已換上「櫻花杯」" });
    render(<ChangeCupForm id="ice-20" serial={20} stock={stock} change={change} />);

    const open = screen.getByRole("button", { name: "換上" });
    expect(open).toHaveAttribute("type", "button");
    expect(open).toHaveAttribute("popovertarget", "change-cup-ice-20");
    const dialog = document.getElementById("change-cup-ice-20")!;
    expect(dialog).toHaveTextContent("會用掉一個杯子，換了不能換回預設杯");
    expect(dialog).not.toHaveTextContent("櫻花杯");
    expect(change).not.toHaveBeenCalled();

    const hide = jest.fn();
    dialog.hidePopover = hide;
    dialog.matches = ((selector: string) => selector === ":popover-open") as typeof dialog.matches;

    fireEvent.click(screen.getByRole("radio", { name: "櫻花杯，剩 1 個" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "確認換上" }));

    await waitFor(() => expect(change).toHaveBeenCalled());
    expect((change.mock.calls[0][1] as FormData).get("itemId")).toBe("c-sakura");
    expect(await screen.findByText("已換上「櫻花杯」")).toBeInTheDocument();
    await waitFor(() => expect(hide).toHaveBeenCalled());
  });

  it("points to the shop when the stock is empty", () => {
    render(<ChangeCupForm id="ice-20" serial={20} stock={[]} change={jest.fn()} />);

    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "點數商店" })).toHaveAttribute(
      "href",
      "/shop?category=cup#shelf-cosmetics",
    );
  });
});
