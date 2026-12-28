import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { drawPart, drawPool, visitorPool } from "@/test-fixtures/avatar-draw";
import type { DrawActionState } from "@/types/avatar-draw";
import { DrawPanel } from "./draw-panel";

const sentBy = (draw: jest.Mock) => Object.fromEntries((draw.mock.calls.at(-1)?.[1] as FormData).entries());

describe("DrawPanel", () => {
  it("asks visitors to sign in", () => {
    render(<DrawPanel pool={visitorPool()} draw={jest.fn()} />);
    expect(screen.getByRole("link", { name: "登入會員後即可抽獎" })).toHaveAttribute("href", "/member/login");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("shows the points, both pities and the price, and sends the draw shown", async () => {
    const draw = jest.fn().mockResolvedValue({ ok: false, message: "點數不足，抽一次需要 2 點" });
    render(<DrawPanel pool={drawPool()} draw={draw} />);
    expect(screen.getByText("12")).toBeInTheDocument();
    const progress = within(screen.getByRole("list", { name: "保底進度" }));
    expect(progress.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "再 6 抽必得傳說",
      "再 26 抽可任選",
    ]);
    expect(screen.getByText(/點數不退/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "抽一次（2 點）" }));
    expect(await screen.findByText("點數不足，抽一次需要 2 點")).toBeInTheDocument();
    expect(sentBy(draw)).toEqual({ price: "2", number: "5" });
  });

  it("announces the part with its rarity, how it came and the character it needs", async () => {
    const answer: DrawActionState = {
      ok: true,
      result: {
        method: "small",
        part: drawPart("mei-hair", { name: "小美長髮", rarity: "legendary", baseName: "小美" }),
        needsBase: "小美",
      },
    };
    render(<DrawPanel pool={drawPool()} draw={jest.fn().mockResolvedValue(answer)} />);
    const status = screen.getAllByRole("status")[0];
    expect(status).toBeEmptyDOMElement();
    fireEvent.click(screen.getByRole("button", { name: "抽一次（2 點）" }));
    await waitFor(() => expect(status).toHaveTextContent("小美長髮"));
    expect(status).toHaveTextContent("小保底");
    expect(status).toHaveTextContent("傳說");
    expect(status).toHaveTextContent("髮型");
    expect(status).toHaveTextContent("需要角色：小美");
    expect(within(status).getByRole("link", { name: "看等待角色的部件" })).toHaveAttribute(
      "href",
      "/member?tab=avatar#waiting-parts",
    );
  });

  it("says when the next draw is the small pity, and hides it without one", () => {
    const { rerender } = render(<DrawPanel pool={drawPool({}, { method: "small", smallLeft: 1 })} draw={jest.fn()} />);
    expect(screen.getByText("這一抽必得傳說（小保底）。")).toBeInTheDocument();
    rerender(<DrawPanel pool={drawPool({}, { smallLeft: null, bigLeft: null })} draw={jest.fn()} />);
    expect(screen.queryByText(/必得/)).not.toBeInTheDocument();
    expect(screen.queryByText(/可任選/)).not.toBeInTheDocument();
  });

  it("offers no draw once everything is owned", () => {
    render(<DrawPanel pool={drawPool({}, { complete: true, method: "big" })} draw={jest.fn()} />);
    expect(screen.getByText("這個獎池你都抽齊了")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  describe("the big pity", () => {
    const pool = drawPool({}, { method: "big", smallLeft: 1, bigLeft: 1 });

    it("offers the parts not owned, sent only from the confirmation", async () => {
      const draw = jest.fn().mockResolvedValue({ ok: false, message: "x" });
      render(<DrawPanel pool={pool} draw={draw} />);
      const group = screen.getByRole("group", { name: "選擇一個部件" });
      expect(
        within(group)
          .getAllByRole("radio")
          .map((radio) => radio.getAttribute("aria-label")),
      ).toEqual(["金色翅膀，傳說，髮型", "鴨舌帽，稀有，帽子"]);
      // Real radios in one group, so arrow keys and Space work by themselves.
      expect(
        new Set(
          within(group)
            .getAllByRole("radio")
            .map((radio) => radio.getAttribute("name")),
        ),
      ).toEqual(new Set(["partId"]));
      fireEvent.click(within(group).getByRole("radio", { name: /金色翅膀/ }));
      expect(within(group).getByRole("radio", { name: /金色翅膀/ })).toBeChecked();
      const open = screen.getByRole("button", { name: "選好了（2 點）" });
      expect(open).toHaveAttribute("type", "button");
      expect(open).toHaveAttribute("popovertarget", "draw-pick-dialog");
      expect(draw).not.toHaveBeenCalled();
      const dialog = document.getElementById("draw-pick-dialog") as HTMLElement;
      expect(dialog).toHaveTextContent("要用這次大保底換「金色翅膀」嗎？");
      fireEvent.click(within(dialog).getByText("確認選這個"));
      await waitFor(() => expect(draw).toHaveBeenCalled());
      expect(sentBy(draw)).toEqual({ price: "2", number: "5", partId: "wings" });
    });

    it("shows the error at the choice when nothing was picked", async () => {
      const message = "這一抽可以任選，請選擇一個部件";
      render(
        <DrawPanel
          pool={pool}
          draw={jest.fn().mockResolvedValue({ ok: false, message, fields: { partId: message } })}
        />,
      );
      fireEvent.click(screen.getByText("確認選這個"));
      await waitFor(() =>
        expect(screen.getByRole("group", { name: "選擇一個部件" })).toHaveAccessibleDescription(message),
      );
    });
  });
});
