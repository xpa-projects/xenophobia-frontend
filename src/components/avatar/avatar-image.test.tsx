import { render } from "@testing-library/react";
import type { AvatarView } from "@/types/avatar";
import { HELMET_ART_LAYOUT } from "@/utils/avatar-helmet";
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

  describe("the helmet (spec member-avatar 頭像的頭盔層)", () => {
    const art = { "helmet.solid": HELMET_ART_LAYOUT["helmet.solid"] };
    const helmet = {
      template: "helmet.solid",
      params: { lineColor: "#ffffff", shellColor: "#ff0000", visorColor: "url(evil)" },
      visor: "up" as const,
    };

    it("paints the masks and draws the effects over the whole canvas, colours only through custom properties", () => {
      const { container } = render(<AvatarImage avatar={{ ...avatar, helmet }} helmetArt={art} />);
      const wrapper = container.querySelector("[data-avatar-helmet]") as HTMLElement;
      expect(wrapper).toHaveAttribute("data-avatar-helmet", "up");
      expect(wrapper.previousElementSibling?.tagName).toBe("IMG");
      // Over the whole canvas: never cropped or placed on its own.
      expect(wrapper).toHaveClass("absolute", "inset-0");
      expect(wrapper.getAttribute("style")).toBeNull();
      const masks = [...container.querySelectorAll<HTMLElement>("[data-helmet-mask]")];
      expect(masks.map((mask) => mask.dataset.helmetMask)).toEqual([
        "/avatar-helmet/shell/helmet.solid/shell.png",
        "/avatar-helmet/shell/helmet.solid/line.png",
        "/avatar-helmet/visor/up-line.png",
      ]);
      expect(masks[0].style.getPropertyValue("--helmet-mask-color")).toBe("#ff0000");
      expect(masks[0].style.getPropertyValue("--helmet-mask")).toBe(
        'url("/avatar-helmet/shell/helmet.solid/shell.png")',
      );
      const images = [...container.querySelectorAll<HTMLElement>("[data-helmet-image]")];
      expect(images.map((image) => image.dataset.helmetImage)).toEqual([
        "/avatar-helmet/effects/shell-shadow.png",
        "/avatar-helmet/effects/shell-highlight.png",
        "/avatar-helmet/effects/shell-trim.png",
        "/avatar-helmet/visor/up-shading.png",
      ]);
      expect(images[0].style.getPropertyValue("--helmet-mask-color")).toBe("");
    });

    it("draws no helmet for a template without art", () => {
      const { container } = render(<AvatarImage avatar={{ ...avatar, helmet }} helmetArt={{}} />);
      expect(container.querySelector("[data-avatar-helmet]")).toBeNull();
    });

    const dressed: AvatarView = {
      ...avatar,
      layers: [
        { slot: "base", imageUrl: "/media/images/base.png" },
        { slot: "hair", imageUrl: "/media/images/hair.png" },
        { slot: "foreground", imageUrl: "/media/images/thumb.png" },
      ],
    };
    const order = (root: HTMLElement) =>
      [...root.querySelectorAll("[data-avatar-layers] > *")].map(
        (node) => node.getAttribute("data-avatar-layer") ?? (node.hasAttribute("data-avatar-helmet") ? "helmet" : "?"),
      );

    it("goes just before the foreground and keeps the hair inside it on the head", () => {
      const { container } = render(
        <AvatarImage avatar={{ ...dressed, helmet: { ...helmet, placement: "head" } }} helmetArt={art} />,
      );
      expect(order(container)).toEqual(["base", "hair", "helmet", "foreground"]);
      const hair = container.querySelector('[data-avatar-layer="hair"]') as HTMLElement;
      expect(hair).toHaveAttribute("data-hair-clip");
      expect(hair.style.getPropertyValue("--hair-clip")).toBe('url("/avatar-helmet/hair-clip.png")');
      const wrapper = container.querySelector("[data-avatar-helmet]") as HTMLElement;
      expect(wrapper.style.translate).toBe("");
    });

    it("moves down whole at the chest and leaves the hair alone", () => {
      const { container } = render(
        <AvatarImage avatar={{ ...dressed, helmet: { ...helmet, placement: "chest" } }} helmetArt={art} />,
      );
      expect(order(container)).toEqual(["base", "hair", "helmet", "foreground"]);
      expect(container.querySelector("[data-hair-clip]")).toBeNull();
      const wrapper = container.querySelector("[data-avatar-helmet]") as HTMLElement;
      expect(wrapper.style.translate).toBe("0 60.5469%");
    });

    it("clips no hair without a helmet", () => {
      const { container } = render(<AvatarImage avatar={dressed} />);
      expect(container.querySelector("[data-hair-clip]")).toBeNull();
    });
  });
});
