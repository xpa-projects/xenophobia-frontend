import { render } from "@testing-library/react";
import { HelmetIcon } from "./helmet-icon";

const look = (template: string, params: Record<string, string | boolean | null>) => ({
  template,
  params,
  imageUrl: null,
});

const flame = look("helmet.pattern", {
  lineColor: "#ffe3da",
  shellColor: "#972144",
  patternColor: "#ffd3a5",
  visorColor: "#341624",
  pattern: "flame",
});

const masks = (container: HTMLElement) =>
  [...container.querySelectorAll<HTMLElement>("[data-helmet-mask]")].map((el) => el.dataset.helmetMask);
const images = (container: HTMLElement) =>
  [...container.querySelectorAll<HTMLElement>("[data-helmet-image]")].map((el) => el.dataset.helmetImage);

describe("HelmetIcon", () => {
  it("draws the same art as the avatar, cropped to the helmet, hidden from assistive tech", () => {
    const { container } = render(<HelmetIcon look={flame} size={56} />);
    const icon = container.firstElementChild as HTMLElement;
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(icon).toHaveAttribute("data-helmet", "helmet.pattern");
    expect(icon.style.width).toBe("56px");
    expect(masks(container)).toEqual([
      "/avatar-helmet/shell/helmet.pattern/shell.png",
      "/avatar-helmet/shell/helmet.pattern/pattern-flame.png",
      "/avatar-helmet/shell/helmet.pattern/line.png",
      "/avatar-helmet/visor/down-fill.png",
      "/avatar-helmet/visor/down-line.png",
    ]);
    expect(images(container)).toEqual([
      "/avatar-helmet/effects/shell-shadow.png",
      "/avatar-helmet/effects/shell-highlight.png",
      "/avatar-helmet/effects/shell-trim.png",
      "/avatar-helmet/visor/down-shading.png",
    ]);
    // The 1024 canvas blown up so the 680 square around the helmet fills the box.
    const frame = container.querySelector<HTMLElement>(".avatar-helmet")!;
    expect(frame.style.width).toBe("150.5882%");
    expect(frame.style.left).toBe("-23.5294%");
    expect(frame.style.top).toBe("0%");
  });

  it("keeps the outline, colours, pattern and trim at 24px but leaves out the fine detail", () => {
    const { container } = render(<HelmetIcon look={flame} size={24} />);
    expect(container.firstElementChild).toHaveAttribute("data-helmet-detail", "simple");
    expect(masks(container)).toContain("/avatar-helmet/shell/helmet.pattern/pattern-flame.png");
    expect(masks(container)).toContain("/avatar-helmet/shell/helmet.pattern/line.png");
    expect(images(container)).toEqual([
      "/avatar-helmet/effects/shell-shadow.png",
      "/avatar-helmet/effects/shell-trim.png",
    ]);
  });

  it("sets colours only as custom properties and drops anything that is not #rrggbb", () => {
    const { container } = render(
      <HelmetIcon look={look("helmet.solid", { lineColor: "red;}", shellColor: "#c62a2f", visorColor: "#1f2937" })} />,
    );
    const shell = container.querySelector<HTMLElement>("[data-helmet-mask]")!;
    expect(shell.style.getPropertyValue("--helmet-mask-color")).toBe("#c62a2f");
    expect(masks(container)).not.toContain("/avatar-helmet/shell/helmet.solid/line.png");
  });

  it("is the grey helmet in the text colour without a look or with a template it does not know", () => {
    for (const helmet of [null, look("helmet.unknown", { shellColor: "#ff0000" })]) {
      const { container, unmount } = render(<HelmetIcon look={helmet} />);
      expect(container.firstElementChild).not.toHaveAttribute("data-helmet");
      const shown = [...container.querySelectorAll<HTMLElement>("[data-helmet-mask]")];
      expect(shown.map((el) => el.dataset.helmetMask)).toEqual([
        "/avatar-helmet/shell/helmet.solid/shell.png",
        "/avatar-helmet/visor/down-fill.png",
        "/avatar-helmet/shell/helmet.solid/line.png",
        "/avatar-helmet/visor/down-line.png",
      ]);
      expect(shown.every((el) => el.style.getPropertyValue("--helmet-mask-color").includes("currentColor"))).toBe(true);
      expect(images(container)).toEqual([]);
      unmount();
    }
  });
});
