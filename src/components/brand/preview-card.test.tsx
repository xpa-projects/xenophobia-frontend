import { fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { PreviewCard } from "./preview-card";

function stubHover(matches: boolean) {
  window.matchMedia = jest.fn().mockReturnValue({
    matches,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  }) as unknown as typeof window.matchMedia;
}

const card = (
  <PreviewCard label="阿明的頭盔" trigger={<svg />}>
    終點旗
  </PreviewCard>
);
const show = jest.fn();
const hide = jest.fn();

describe("PreviewCard", () => {
  beforeEach(() => {
    stubHover(false);
    show.mockReset();
    hide.mockReset();
    HTMLElement.prototype.showPopover = show;
    HTMLElement.prototype.hidePopover = hide;
  });

  it("is a named button over a native popover with the same name, also in the server's page", () => {
    render(card);
    const button = screen.getByRole("button", { name: "阿明的頭盔" });
    const popover = document.getElementById(button.getAttribute("popovertarget")!)!;
    expect(popover).toHaveAttribute("popover", "auto");
    expect(popover).toHaveAccessibleName("阿明的頭盔");
    expect(popover).toHaveTextContent("終點旗");
    expect(renderToString(card)).toMatch(/popoverTarget="preview-/i);
  });

  it("opens for a mouse moving over it and closes when it leaves", () => {
    stubHover(true);
    render(card);
    const button = screen.getByRole("button");
    const popover = document.getElementById(button.getAttribute("popovertarget")!)!;

    fireEvent.pointerEnter(button);
    expect(show).toHaveBeenCalledTimes(1);

    popover.matches = (selector: string) => selector === ":popover-open";
    fireEvent.pointerLeave(button);
    expect(hide).toHaveBeenCalledTimes(1);
  });

  it("leaves touch and keyboards to the button", () => {
    render(card);
    fireEvent.pointerEnter(screen.getByRole("button"));
    expect(show).not.toHaveBeenCalled();
  });

  it("gives every copy on a page its own card", () => {
    render(
      <>
        {card}
        {card}
      </>,
    );
    const targets = screen.getAllByRole("button").map((button) => button.getAttribute("popovertarget"));
    expect(new Set(targets).size).toBe(2);
  });
});
