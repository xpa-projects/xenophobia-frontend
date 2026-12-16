import { render } from "@testing-library/react";
import { Crosshair } from "lucide-react";
import { CardMedia } from "./card-media";

describe("CardMedia", () => {
  it("shows a decorative, lazy picture from the backend", () => {
    const { container } = render(<CardMedia src="/media/images/a.jpg" icon={Crosshair} />);
    const img = container.querySelector("img")!;
    expect(img).toHaveAttribute("alt", "");
    expect(img).toHaveAttribute("loading", "lazy");
    expect(img.getAttribute("src")).toMatch(/\/media\/images\/a\.jpg$/);
    expect(container.querySelector("[data-card-fallback]")).toBeNull();
    // Out of the flow, so a square or portrait picture cannot stretch the 16:9 box.
    expect(img).toHaveClass("absolute", "inset-0", "object-cover");
    expect(img.parentElement).toHaveClass("relative", "aspect-video", "overflow-clip");
  });

  it("shows the brand wash with a hidden icon without a picture", () => {
    const { container } = render(<CardMedia src={null} icon={Crosshair} />);
    expect(container.querySelector("img")).toBeNull();
    const fallback = container.querySelector("[data-card-fallback]")!;
    expect(fallback).toHaveClass("card-fallback");
    expect(fallback.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });
});
