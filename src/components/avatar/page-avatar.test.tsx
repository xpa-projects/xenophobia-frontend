import { render, screen, within } from "@testing-library/react";
import type { AvatarView } from "@/types/avatar";
import { WithAvatar } from "./page-avatar";

const canvas = { size: 1024, face: { x: 312, y: 112, size: 400 } };
const dressed: AvatarView = {
  canvas,
  layers: [
    { slot: "base", imageUrl: "/media/images/base.png" },
    { slot: "eyes", imageUrl: "/media/images/eyes.png" },
  ],
};

describe("WithAvatar", () => {
  it("opens a closer look of the avatar named after the member", () => {
    const { container } = render(
      <WithAvatar avatar={dressed} nickname="阿明">
        <h1>阿明</h1>
      </WithAvatar>,
    );
    const button = screen.getByRole("button", { name: "阿明的頭像" });
    const card = container.querySelector(".preview-card") as HTMLElement;
    expect(button).toHaveAttribute("popovertarget", card.id);
    expect(card).toHaveAttribute("aria-label", "阿明的頭像");
    expect(card.querySelectorAll("[data-avatar-layer]")).toHaveLength(2);
    expect(within(card).getByText("阿明")).toBeInTheDocument();
  });

  it("shows the plain placeholder with nothing to open when there are no layers", () => {
    const { container } = render(
      <WithAvatar avatar={{ canvas, layers: [] }} nickname="阿明">
        <h1>阿明</h1>
      </WithAvatar>,
    );
    expect(screen.queryByRole("button", { name: "阿明的頭像" })).not.toBeInTheDocument();
    expect(container.querySelector("[data-avatar-fallback]")).toBeInTheDocument();
  });
});
