import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { drawPart, drawPool, visitorPool } from "@/test-fixtures/avatar-draw";
import type { DrawActionState } from "@/types/avatar-draw";
import { parseDrawQuery } from "@/utils/avatar-draws";
import { DrawPanel } from "./draw-panel";
import { REVEAL_MS } from "./supply-reveal";

const sentBy = (draw: jest.Mock) => Object.fromEntries((draw.mock.calls.at(-1)?.[1] as FormData).entries());

const query = parseDrawQuery({});
const MEI_HAIR = {
  method: "small" as const,
  part: drawPart("mei-hair", { name: "小美長髮", rarity: "legendary", baseName: "小美" }),
  needsBase: "小美",
};

describe("DrawPanel", () => {
  it("asks visitors to sign in", () => {
    render(<DrawPanel pool={visitorPool()} draw={jest.fn()} query={query} />);
    expect(screen.getByRole("link", { name: "登入會員後即可抽獎" })).toHaveAttribute("href", "/member/login");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("shows the points, both pities and the price, and sends the draw shown", async () => {
    const draw = jest.fn().mockResolvedValue({ ok: false, message: "點數不足，抽一次需要 2 點" });
    render(<DrawPanel pool={drawPool()} draw={draw} query={query} />);
    const progress = within(screen.getByRole("list", { name: "保底進度" }));
    expect(progress.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "再 6 抽必得傳說",
      "再 26 抽可任選",
    ]);
    expect(screen.getByText(/點數不退/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "抽一次（2 點）" }));
    expect(await screen.findByText("點數不足，抽一次需要 2 點")).toBeInTheDocument();
    expect(sentBy(draw)).toEqual({ price: "2", number: "5", count: "1" });
  });

  it("announces the part with its rarity and how it came, and shows a card of it", async () => {
    const answer: DrawActionState = { ok: true, results: [MEI_HAIR] };
    render(<DrawPanel pool={drawPool()} draw={jest.fn().mockResolvedValue(answer)} query={query} />);
    const status = screen.getAllByRole("status")[0];
    expect(status).toBeEmptyDOMElement();
    fireEvent.click(screen.getByRole("button", { name: "抽一次（2 點）" }));
    await waitFor(() => expect(status).toHaveTextContent("抽到 1 個部件：小美長髮（傳說、小保底）"));
    const card = within(screen.getByRole("region", { name: "抽到 1 個部件" })).getByRole("listitem");
    expect(card).toHaveTextContent("新獲得・小保底小美長髮傳說髮型需要角色：小美");
    expect(within(card).getByRole("link", { name: "看等待角色的部件" })).toHaveAttribute(
      "href",
      "/member?tab=avatar#waiting-parts",
    );
    expect(within(card).getByRole("link", { name: /試穿\s?「小美長髮」/ })).toHaveAttribute(
      "href",
      "/shop/draws/xmas?wearer=me&try=mei-hair#draw-stage",
    );
    // Ready for the next one.
    expect(screen.getByRole("button", { name: "抽一次（2 點）" })).toBeEnabled();
  });

  describe("several at once", () => {
    const pool = drawPool({
      actions: [
        { count: 1, price: 2, balanceAfter: 10, missing: 0 },
        { count: 6, price: 12, balanceAfter: 0, missing: 0 },
      ],
    });

    it("sends the count offered, and lists the parts in the order drawn", async () => {
      const results = ["a", "b", "c"].map((id) => ({
        method: "normal" as const,
        part: drawPart(id),
        needsBase: null,
      }));
      const draw = jest.fn().mockResolvedValue({ ok: true, results, stopped: "點數不足，抽一次需要 2 點" });
      render(<DrawPanel pool={pool} draw={draw} query={query} />);
      fireEvent.click(screen.getByRole("button", { name: "抽 6 次（12 點）" }));
      expect(await screen.findByText("完成 3 次。點數不足，抽一次需要 2 點")).toBeInTheDocument();
      expect(sentBy(draw)).toEqual({ price: "2", number: "5", count: "6" });
      const cards = within(screen.getByRole("region", { name: "抽到 3 個部件" })).getAllByRole("listitem");
      expect(cards.map((card) => card.getAttribute("data-draw-result"))).toEqual(["a", "b", "c"]);
    });

    it("disables only what the points do not cover, and says how many are missing", () => {
      const [one, six] = pool.actions;
      const { rerender } = render(
        <DrawPanel pool={{ ...pool, actions: [one, { ...six, missing: 5 }] }} draw={jest.fn()} query={query} />,
      );
      expect(screen.getByRole("button", { name: "抽一次（2 點）" })).toBeEnabled();
      const several = screen.getByRole("button", { name: "抽 6 次（12 點）" });
      expect(several).toBeDisabled();
      expect(several).toHaveAccessibleDescription("抽 6 次點數不足，還差 5 點");
      rerender(<DrawPanel pool={{ ...pool, actions: [{ ...one, missing: 1 }] }} draw={jest.fn()} query={query} />);
      expect(screen.getByRole("button", { name: "抽一次（2 點）" })).toHaveAccessibleDescription("點數不足，還差 1 點");
    });
  });

  describe("the reveal", () => {
    const motion = (reduced: boolean) => {
      window.matchMedia = jest.fn().mockReturnValue({ matches: reduced }) as never;
    };
    const drawOnce = (answer: DrawActionState = { ok: true, results: [MEI_HAIR] }) => {
      render(<DrawPanel pool={drawPool()} draw={jest.fn(async () => ({ ...answer }))} query={query} />);
      fireEvent.click(screen.getByRole("button", { name: "抽一次（2 點）" }));
    };
    const title = () => screen.findByRole("heading", { name: "抽到 1 個部件" });

    beforeEach(() => {
      window.localStorage.clear();
      motion(false);
    });
    afterEach(() => {
      jest.restoreAllMocks();
      delete (window as { matchMedia?: unknown }).matchMedia;
    });

    it("plays over the results after the answer, and the button ends it on them", async () => {
      drawOnce();
      const skip = await screen.findByRole("button", { name: "跳過" });
      expect(document.querySelector("[data-supply-reveal]")).toHaveAttribute("data-supply-reveal", "festive");
      expect(skip).toHaveFocus();
      expect(screen.getAllByRole("status")[0]).toHaveTextContent("小美長髮");
      fireEvent.click(skip);
      expect(screen.queryByRole("button", { name: "跳過" })).not.toBeInTheDocument();
      expect(await title()).toHaveFocus();
    });

    it("ends with Esc, and by itself within its time", async () => {
      expect(REVEAL_MS.single).toBeLessThanOrEqual(2000);
      expect(REVEAL_MS.multi).toBeLessThanOrEqual(4000);
      drawOnce();
      await screen.findByRole("button", { name: "跳過" });
      fireEvent.keyDown(document, { key: "Escape" });
      expect(await title()).toHaveFocus();
      fireEvent.click(screen.getByRole("button", { name: "抽一次（2 點）" }));
      await screen.findByRole("button", { name: "跳過" });
      await waitFor(() => expect(screen.queryByRole("button", { name: "跳過" })).not.toBeInTheDocument(), {
        timeout: REVEAL_MS.single + 1000,
      });
    });

    it("does not play for a refusal, with reduced motion, or once switched off", async () => {
      drawOnce({ ok: false, message: "這個獎池已經結束" });
      await screen.findByText("這個獎池已經結束");
      expect(screen.queryByRole("button", { name: "跳過" })).not.toBeInTheDocument();
      cleanup();

      motion(true);
      drawOnce();
      await title();
      expect(screen.queryByRole("button", { name: "跳過" })).not.toBeInTheDocument();
      cleanup();

      motion(false);
      const { unmount } = render(<DrawPanel pool={drawPool()} draw={jest.fn()} query={query} />);
      fireEvent.click(screen.getByRole("checkbox", { name: "不播放演出" }));
      expect(screen.getByRole("checkbox", { name: "不播放演出" })).toBeChecked();
      unmount();
      drawOnce();
      await title();
      expect(screen.getByRole("checkbox", { name: "不播放演出" })).toBeChecked();
      expect(screen.queryByRole("button", { name: "跳過" })).not.toBeInTheDocument();
    });

    it("works when the browser refuses storage", async () => {
      jest.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
        throw new Error("denied");
      });
      jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new Error("denied");
      });
      drawOnce();
      fireEvent.click(await screen.findByRole("button", { name: "跳過" }));
      fireEvent.click(screen.getByRole("checkbox", { name: "不播放演出" }));
      expect(await title()).toBeInTheDocument();
    });
  });

  it("says when the next draw is the small pity, and hides it without one", () => {
    const { rerender } = render(
      <DrawPanel pool={drawPool({}, { method: "small", smallLeft: 1 })} draw={jest.fn()} query={query} />,
    );
    expect(screen.getByText("這一抽必得傳說（小保底）。")).toBeInTheDocument();
    rerender(<DrawPanel pool={drawPool({}, { smallLeft: null, bigLeft: null })} draw={jest.fn()} query={query} />);
    expect(screen.queryByText(/必得/)).not.toBeInTheDocument();
    expect(screen.queryByText(/可任選/)).not.toBeInTheDocument();
  });

  it("offers no draw once everything is owned", () => {
    render(<DrawPanel pool={drawPool({}, { complete: true, method: "big" })} draw={jest.fn()} query={query} />);
    expect(screen.getByText("這個獎池你都抽齊了")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  describe("the big pity", () => {
    const pool = drawPool({}, { method: "big", smallLeft: 1, bigLeft: 1 });

    it("offers the parts not owned, sent only from the confirmation", async () => {
      const draw = jest.fn().mockResolvedValue({ ok: false, message: "x" });
      render(<DrawPanel pool={pool} draw={draw} query={query} />);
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
      // Enter in a radio would press the hidden confirmation.
      expect(fireEvent.keyDown(within(group).getByRole("radio", { name: /金色翅膀/ }), { key: "Enter" })).toBe(false);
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
          query={query}
        />,
      );
      fireEvent.click(screen.getByText("確認選這個"));
      await waitFor(() =>
        expect(screen.getByRole("group", { name: "選擇一個部件" })).toHaveAccessibleDescription(message),
      );
    });
  });
});
