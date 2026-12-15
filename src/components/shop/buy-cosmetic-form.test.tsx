import { fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { BuyCosmeticForm } from "./buy-cosmetic-form";

jest.mock("@/app/member/actions", () => ({ sendFriendRequestAction: jest.fn() }));

type Props = ComponentProps<typeof BuyCosmeticForm>;

const props = (overrides: Partial<Props> = {}): Props => ({
  buy: jest.fn().mockResolvedValue({ ok: true, message: "已購買「內戰鐵人」" }),
  equip: jest.fn().mockResolvedValue({ ok: true, message: "已裝備。" }),
  owned: false,
  itemId: "t2",
  name: "內戰鐵人",
  price: 30,
  kind: "title",
  purchase: { balance: 50, balanceAfter: 20 },
  ...overrides,
});

/** jsdom has no popover: what is inside the dialog counts as hidden, so look it up by text. */
const confirmBuying = (label = "確認購買") => fireEvent.click(screen.getByText(label, { selector: "button" }));

describe("BuyCosmeticForm", () => {
  describe("points before and after", () => {
    it("shows them in the purchase and the upgrade confirmation, with a comma for assistive tech", () => {
      const { container, rerender } = render(<BuyCosmeticForm {...props()} />);
      const dialog = () => container.querySelector("[popover]") as HTMLElement;
      expect(dialog()).toHaveTextContent("目前 50 點 → ，購買後 20 點");
      expect(dialog().querySelector("[aria-hidden='true']:not(svg)")).toHaveTextContent("→");

      rerender(<BuyCosmeticForm {...props({ kind: "frame", name: "火焰框・烈焰", upgradeFromName: "火焰框" })} />);
      expect(dialog()).toHaveTextContent("升級成「火焰框・烈焰」嗎？");
      expect(dialog()).toHaveTextContent("目前 50 點 → ，購買後 20 點");
    });

    it.each([
      ["the points are too few", null],
      ["an older backend sends none", undefined],
    ])("leaves them out but still sells when %s", (_, purchase) => {
      const { container } = render(<BuyCosmeticForm {...props({ purchase })} />);
      expect(screen.getByRole("button", { name: "購買" })).toBeInTheDocument();
      expect(container).not.toHaveTextContent("購買後 ");
    });
  });

  describe("equipping what was just bought", () => {
    /** Buys the item and re-renders it as owned, like the revalidated page. */
    async function buyThenOwn(overrides: Partial<Props> = {}) {
      const given = props(overrides);
      const { rerender } = render(<BuyCosmeticForm {...given} />);
      confirmBuying();
      await screen.findByText("已購買「內戰鐵人」");
      rerender(<BuyCosmeticForm {...given} owned purchase={null} />);
      return given;
    }

    it("offers 裝備 and drops the button once it is worn", async () => {
      const given = await buyThenOwn();
      expect(screen.getByText("已擁有")).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "裝備" }));
      expect(await screen.findByText("已裝備。")).toBeInTheDocument();
      expect(given.equip).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole("button", { name: "裝備" })).not.toBeInTheDocument();
    });

    it("keeps the button and shows the backend's message when equipping fails", async () => {
      await buyThenOwn({ equip: jest.fn().mockResolvedValue({ ok: false, message: "你沒有這個外觀" }) });
      fireEvent.click(screen.getByRole("button", { name: "裝備" }));
      expect(await screen.findByRole("alert")).toHaveTextContent("你沒有這個外觀");
      expect(screen.getByRole("button", { name: "裝備" })).toBeInTheDocument();
    });

    it("offers nothing for an item owned before", () => {
      render(<BuyCosmeticForm {...props({ owned: true, purchase: null })} />);
      expect(screen.getByText("已擁有")).toBeInTheDocument();
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });

    it("offers nothing for a cup", async () => {
      const buy = jest.fn().mockResolvedValue({ ok: true, message: "已購買「聖誕杯」" });
      render(<BuyCosmeticForm {...props({ buy, equip: undefined, kind: "cup", name: "聖誕杯", price: 5 })} />);
      confirmBuying();
      expect(await screen.findByText("已購買「聖誕杯」")).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "裝備" })).not.toBeInTheDocument();
    });

    it("offers nothing after a refused purchase", async () => {
      const given = props({ buy: jest.fn().mockResolvedValue({ ok: false, message: "已經擁有這個外觀" }) });
      const { rerender } = render(<BuyCosmeticForm {...given} />);
      confirmBuying();
      expect(await screen.findByText("已經擁有這個外觀")).toBeInTheDocument();
      rerender(<BuyCosmeticForm {...given} owned purchase={null} />);
      expect(screen.queryByRole("button", { name: "裝備" })).not.toBeInTheDocument();
    });
  });
});
