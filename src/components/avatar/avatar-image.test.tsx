import { render } from "@testing-library/react";
import type { AvatarView } from "@/types/avatar";
import { AvatarImage, layerFrameStyle } from "./avatar-image";

const avatar: AvatarView = {
  canvas: { size: 1024, face: { x: 312, y: 112, size: 400 } },
  layers: [
    { slot: "base", imageUrl: "/media/images/base.png" },
    { slot: "eyes", imageUrl: "/media/images/eyes.png" },
    { slot: "headwear", imageUrl: "/media/images/cap.png" },
  ],
};

describe("AvatarImage", () => {
  it("stacks the layers back to front, hidden from assistive tech", () => {
    const { container } = render(<AvatarImage avatar={avatar} />);
    const root = container.querySelector("[data-avatar]") as HTMLElement;
    expect(root).toHaveAttribute("aria-hidden", "true");
    const layers = [...container.querySelectorAll("img")];
    expect(layers.map((img) => img.getAttribute("data-avatar-layer"))).toEqual(["base", "eyes", "headwear"]);
    expect(layers[2].getAttribute("src")).toMatch(/\/media\/images\/cap\.png$/);
    expect(layers.every((img) => img.getAttribute("alt") === "")).toBe(true);
    expect(layers[0]).toHaveAttribute("loading", "lazy");
  });

  it("blows the face square up to fill the box", () => {
    const { container } = render(<AvatarImage avatar={avatar} crop="face" eager />);
    const frame = container.querySelector("[data-avatar-layers]") as HTMLElement;
    expect(frame.style.width).toBe("256%");
    expect(frame.style.left).toBe("-78%");
    expect(frame.style.top).toBe("-28%");
    expect(container.querySelector("img")).toHaveAttribute("loading", "eager");
    expect(layerFrameStyle(avatar, "full")).toEqual({ inset: 0 });
  });

  it("draws a person outline without layers", () => {
    for (const value of [null, { ...avatar, layers: [] }]) {
      const { container, unmount } = render(<AvatarImage avatar={value} />);
      expect(container.querySelector("img")).toBeNull();
      expect(container.querySelector("[data-avatar-fallback]")).not.toBeNull();
      unmount();
    }
  });
});
