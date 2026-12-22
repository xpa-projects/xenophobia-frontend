import { render, screen } from "@testing-library/react";
import { MockRaceBadge, raceKindText } from "./mock-race-badge";

describe("MockRaceBadge (spec race-events 模擬賽的呈現)", () => {
  it("says 模擬賽 in text, the icon hidden", () => {
    const { container } = render(<MockRaceBadge />);
    expect(screen.getByText("模擬賽")).toBeInTheDocument();
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("words the kind", () => {
    expect(raceKindText({ kind: "race" })).toBe("正賽");
    expect(raceKindText({ kind: "race", mock: true })).toBe("模擬賽");
    expect(raceKindText({ kind: "timed", mock: false })).toBe("計時賽");
  });
});
