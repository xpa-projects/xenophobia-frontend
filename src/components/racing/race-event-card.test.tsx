import { render, screen } from "@testing-library/react";
import { RaceEventCard } from "./race-event-card";
import type { RaceEventSummary } from "@/types/race-event";

const event: RaceEventSummary = {
  id: "e12",
  code: "R12",
  title: "週五 GT3",
  kind: "race",
  status: "registering",
  trackName: "Spa",
  serverName: "AC #1",
  hostName: "阿明",
  entryCount: 7,
  startsAt: "2026-11-30T12:00:00.000Z",
  endsAt: null,
  finishedAt: null,
  createdAt: "2026-11-01T00:00:00.000Z",
  party: { id: "p1", title: "11/8 賽車夜" },
  championship: { id: "c1", title: "冬季盃", round: 1 },
  trackImageUrl: "/media/images/spa.jpg",
};

function renderCard(e: RaceEventSummary) {
  return render(
    <ul>
      <RaceEventCard event={e} />
    </ul>,
  );
}

describe("RaceEventCard", () => {
  it("is one link to the event, with the party and championship round as plain text", () => {
    renderCard(event);
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", "/games/assetto-corsa/events/e12");
    expect(screen.getByText("11/8 賽車夜・冬季盃・第 1 站")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("R12 週五 GT3");
    expect(screen.getByText("正賽 / Spa")).toBeInTheDocument();
    expect(screen.getByText("2026/11/30 20:00")).toBeInTheDocument();
    expect(links[0]).toHaveTextContent("7 人報名");
    expect(screen.getByText("報名中")).toBeInTheDocument();
  });

  it("calls a mock race 模擬賽", () => {
    renderCard({ ...event, mock: true });
    expect(screen.getByText("模擬賽 / Spa")).toBeInTheDocument();
  });

  it("puts the track's photo on top as decoration", () => {
    const { container } = renderCard(event);
    const image = container.querySelector("[data-card-media] img")!;
    expect(image).toHaveAttribute("alt", "");
    expect(image.getAttribute("src")).toMatch(/\/media\/images\/spa\.jpg$/);
  });

  it("falls back to the brand wash without a photo, and leaves out what an event lacks", () => {
    const { container } = renderCard({ ...event, trackImageUrl: null, party: null, championship: null });
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("[data-card-fallback]")).not.toBeNull();
    expect(screen.queryByText(/冬季盃/)).toBeNull();
  });

  it("shows a timed event's opening hours and no head count, or its host without a time", () => {
    const { unmount } = renderCard({
      ...event,
      kind: "timed",
      status: "scheduled",
      endsAt: "2026-11-30T14:00:00.000Z",
    });
    expect(screen.getByText("2026/11/30 20:00 – 2026/11/30 22:00")).toBeInTheDocument();
    expect(screen.getByText("計時賽 / Spa")).toBeInTheDocument();
    expect(screen.queryByText(/人報名/)).toBeNull();
    unmount();

    renderCard({ ...event, startsAt: null });
    expect(screen.getByText("開場者：阿明")).toBeInTheDocument();
  });
});
