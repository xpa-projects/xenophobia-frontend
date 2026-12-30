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

  describe("a hair's three pictures (spec member-avatar 髮型的三張圖)", () => {
    const layers = [
      { slot: "hair", layer: "hair-back", order: 1, imageUrl: "/media/images/back.png" },
      { slot: "base", layer: "base", order: 2, imageUrl: "/media/images/base.png" },
      { slot: "hair", layer: "hair-shadow", order: 8, imageUrl: "/media/images/shade.png" },
      { slot: "hair", layer: "hair", order: 10, imageUrl: "/media/images/front.png" },
    ];
    const art = { "helmet.solid": HELMET_ART_LAYOUT["helmet.solid"] };
    const helmet = { template: "helmet.solid", params: { shellColor: "#ff0000" }, visor: "up" as const };
    const drawn = (placement?: "head" | "chest") => {
      const view = { ...avatar, layers, helmet: placement ? { ...helmet, placement } : null };
      const { container } = render(<AvatarImage avatar={view} helmetArt={art} />);
      return [...container.querySelectorAll("img")].map(
        (img) => `${img.dataset.avatarLayer}${img.hasAttribute("data-hair-clip") ? " clipped" : ""}`,
      );
    };

    it("keeps the front and the back hair inside a worn helmet and drops the shadow", () => {
      expect(drawn("head")).toEqual(["hair-back clipped", "base", "hair clipped"]);
    });

    it("draws all three as they are otherwise", () => {
      expect(drawn()).toEqual(["hair-back", "base", "hair-shadow", "hair"]);
      expect(drawn("chest")).toEqual(["hair-back", "base", "hair-shadow", "hair"]);
    });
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

    it("follows the base's helmet position with the hair clip (spec 頭盔位置依基本角色調整)", () => {
      const helmetFit = { x: 10, y: -20, scale: 90 };
      const { container } = render(
        <AvatarImage avatar={{ ...dressed, helmetFit, helmet: { ...helmet, placement: "head" } }} helmetArt={art} />,
      );
      const wrapper = container.querySelector("[data-avatar-helmet]") as HTMLElement;
      expect(wrapper.style.translate).toBe("0.9766% -1.9531%");
      expect(wrapper.style.scale).toBe("0.9");
      const hair = container.querySelector('[data-avatar-layer="hair"]') as HTMLElement;
      // The clip's corner lands at (60, 13); the rows it keeps whole start at 330 + 475 × 0.9 − 20 = 737.5.
      expect(hair.style.getPropertyValue("--hair-clip-position")).toBe("5.8594cqw 1.2695cqw, 0 72.0215cqw");
      expect(hair.style.getPropertyValue("--hair-clip-size")).toBe("90cqw 90cqw, 100cqw 100cqw");
    });

    it("draws the same as without a position at the default", () => {
      const worn = { ...dressed, helmet: { ...helmet, placement: "head" as const } };
      const plain = render(<AvatarImage avatar={worn} helmetArt={art} />);
      const fitted = render(
        <AvatarImage avatar={{ ...worn, helmetFit: { x: 0, y: 0, scale: 100 } }} helmetArt={art} />,
      );
      expect(fitted.container.innerHTML).toBe(plain.container.innerHTML);
    });

    it("ignores the base's position at the chest", () => {
      const held = { ...dressed, helmet: { ...helmet, placement: "chest" as const } };
      const plain = render(<AvatarImage avatar={held} helmetArt={art} />);
      const fitted = render(<AvatarImage avatar={{ ...held, helmetFit: { x: 9, y: 9, scale: 90 } }} helmetArt={art} />);
      expect(fitted.container.innerHTML).toBe(plain.container.innerHTML);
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
