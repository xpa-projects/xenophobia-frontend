import { render, screen, within } from "@testing-library/react";
import { PrepareList } from "./prepare-list";
import type { EventDownloads } from "@/types/race-event";

const downloads = (extra: Partial<EventDownloads> = {}): EventDownloads => ({
  locked: false,
  install: { url: "https://drive.example.com/xpa-ac" },
  track: { name: "Spa", download: null },
  cars: [
    { carId: "bayro", name: "URD Bayro GT3", download: { url: "https://example.com/bayro.zip" } },
    { carId: "f488", name: "Ferrari 488 GT3", download: null },
  ],
  ...extra,
});

const rows = () => within(screen.getByRole("region", { name: "準備清單" })).getAllByRole("listitem");

describe("PrepareList", () => {
  it("lists the installer, the track and every car with what to do for each", () => {
    render(<PrepareList downloads={downloads()} />);
    const [install, track, bayro, ferrari] = rows();
    expect(install).toHaveTextContent("安裝檔");
    expect(install).toHaveTextContent("請用我們提供的版本");
    expect(within(install).getByRole("link")).toHaveAttribute("href", "https://drive.example.com/xpa-ac");
    expect(within(install).getByRole("link")).toHaveAttribute("target", "_blank");
    expect(track).toHaveTextContent("Spa");
    expect(track).toHaveTextContent("原廠內容");
    expect(within(bayro).getByRole("link", { name: /下載URD Bayro GT3/ })).toHaveAttribute(
      "href",
      "https://example.com/bayro.zip",
    );
    expect(ferrari).toHaveTextContent("原廠內容");
    expect(within(ferrari).queryByRole("link")).toBeNull();
  });

  it("says the versions must match the server's", () => {
    render(<PrepareList downloads={downloads()} />);
    expect(screen.getByText("賽道與車種的版本要和伺服器相同，不同會在進場後被伺服器踢出。")).toBeInTheDocument();
  });

  it("sends visitors to sign in where a link would be", () => {
    render(
      <PrepareList
        downloads={downloads({
          locked: true,
          install: { url: null },
          cars: [{ carId: "bayro", name: "URD Bayro GT3", download: { url: null } }],
        })}
      />,
    );
    const [install, , bayro] = rows();
    for (const row of [install, bayro]) {
      expect(within(row).getByRole("link", { name: "登入會員後即可下載" })).toHaveAttribute("href", "/member/login");
    }
  });

  it("leaves out the installer row without an installer link", () => {
    render(<PrepareList downloads={downloads({ install: null })} />);
    expect(rows()).toHaveLength(3);
    expect(screen.queryByText("安裝檔")).toBeNull();
  });

  it("renders nothing once the backend sends no list", () => {
    const { container } = render(<PrepareList downloads={null} />);
    expect(container).toBeEmptyDOMElement();
  });
});
