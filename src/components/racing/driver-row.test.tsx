import { render, screen, within } from "@testing-library/react";
import { DriverList, DriverRow, type DriverColumn } from "./driver-row";

const look = (template: string, params: Record<string, string | boolean | null>) => ({
  template,
  params,
  imageUrl: null,
});

const COLUMNS: DriverColumn[] = [
  { key: "car", label: "車種", width: "minmax(0,1fr)" },
  { key: "total", label: "總時間", width: "6rem", numeric: true },
];

function results() {
  return render(
    <DriverList label="正賽成績" columns={COLUMNS} ranked>
      <DriverRow
        ranked
        place={1}
        looks={{
          member: true,
          memberTitle: look("title.basic", { text: "銀河車神", textColor: "#ffffff" }),
          frame: look("frame.pulse", { mainColor: "#00e5ff", accentColor: "#ff3df0", speed: "slow" }),
          helmet: look("helmet.pattern", { lineColor: "#f4f4f5", pattern: "checker" }),
          helmetName: "終點旗",
        }}
        nickname="阿明"
        cells={[
          { column: COLUMNS[0], value: "URD Bayro GT3" },
          { column: COLUMNS[1], value: "24:31.552" },
        ]}
      />
      <DriverRow
        ranked
        place={2}
        looks={{ member: true, memberTitle: null, frame: null, helmet: null }}
        nickname="小華"
        cells={[
          { column: COLUMNS[0], value: "URD Bayro GT3" },
          { column: COLUMNS[1], value: "24:33.010" },
        ]}
      />
      <DriverRow
        ranked
        place={3}
        placeText="DSQ"
        looks={{ member: false, memberTitle: null, frame: null, helmet: null }}
        nickname="非會員車手"
        under={<span>+5 秒：切彎</span>}
        cells={[
          { column: COLUMNS[0], value: "Mazda MX-5 Cup" },
          { column: COLUMNS[1], value: "25:00.000" },
        ]}
      />
    </DriverList>,
  );
}

describe("DriverList / DriverRow", () => {
  it("is an ordered list named for assistive tech, one item per driver", () => {
    results();
    const list = screen.getByRole("list", { name: "正賽成績" });
    expect(list.tagName).toBe("OL");
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
  });

  it("names every value and reads place, the helmet button, name, title and values, never the header or a default helmet", () => {
    const { container } = results();
    const [ming, hua] = screen.getAllByRole("listitem");
    expect(hua).toHaveTextContent(/^名次 2小華車種 URD Bayro GT3・總時間 24:33.010$/);
    // The closed card (with the nickname and the helmet's name again) is not read.
    ming.querySelector("[popover]")!.remove();
    expect(ming).toHaveTextContent(/^名次 1阿明稱號：銀河車神車種 URD Bayro GT3・總時間 24:31.552$/);
    expect(within(ming).getByRole("button", { name: "阿明的頭盔" })).toBeInTheDocument();
    expect(container.querySelector("[data-driver-header]")).toHaveAttribute("aria-hidden", "true");
    expect(hua.querySelector("[data-driver-helmet]")).toHaveAttribute("aria-hidden", "true");
    // The 「・」 between values is for the eye only.
    expect(within(ming).getByText("・")).toHaveAttribute("aria-hidden", "true");
  });

  it("frames a member's row and draws their helmet; the default helmet for a member without one", () => {
    results();
    const [ming, hua, guest] = screen.getAllByRole("listitem");
    expect(ming).toHaveAttribute("data-frame", "frame.pulse");
    expect(ming.querySelector("[data-driver-helmet] [data-helmet-icon]")).toHaveAttribute(
      "data-helmet",
      "helmet.pattern",
    );
    expect(within(ming).getByText("銀河車神")).toBeInTheDocument();

    expect(hua).not.toHaveAttribute("data-frame");
    const plain = hua.querySelector("[data-driver-helmet] [data-helmet-icon]")!;
    expect(plain).not.toHaveAttribute("data-helmet");
    expect(plain).toHaveClass("text-ink-muted");

    // A non-member driver keeps an empty helmet place, so every name lines up.
    expect(guest.querySelector("[data-driver-helmet]")).toBeEmptyDOMElement();
    expect(guest).toHaveTextContent("名次 DSQ");
    expect(guest).toHaveTextContent("+5 秒：切彎");
  });

  it("opens a worn helmet large with the nickname and its name; nothing to open for the others", () => {
    results();
    const [ming, hua, guest] = screen.getAllByRole("listitem");
    const button = within(ming).getByRole("button", { name: "阿明的頭盔" });
    const card = document.getElementById(button.getAttribute("popovertarget")!)!;
    expect(card.querySelector("[data-helmet-icon]")).toHaveAttribute("data-helmet", "helmet.pattern");
    expect(card).toHaveTextContent("阿明終點旗");
    expect(within(hua).queryByRole("button")).not.toBeInTheDocument();
    expect(within(guest).queryByRole("button")).not.toBeInTheDocument();
  });

  it("leaves the helmet's name out when an older backend sends none, and takes a link as the name", () => {
    render(
      <DriverRow
        looks={{ member: true, helmet: look("helmet.solid", { lineColor: "#f4f4f5" }) }}
        nickname="阿明"
        name={<a href="/x">阿明</a>}
        cells={[]}
      />,
    );
    expect(screen.getByRole("link", { name: "阿明" })).toBeInTheDocument();
    const button = screen.getByRole("button", { name: "阿明的頭盔" });
    expect(document.getElementById(button.getAttribute("popovertarget")!)).toHaveTextContent(/^阿明$/);
  });

  it("puts trophies on places 1–3 and an unordered list without places", () => {
    const { container } = results();
    expect(container.querySelectorAll("[data-driver-place] svg")).toHaveLength(2);
    render(
      <DriverList label="報名名單" columns={[{ key: "car", label: "車種", width: "1fr" }]} ranked={false}>
        <DriverRow
          looks={{}}
          nickname="阿明"
          cells={[{ column: { key: "car", label: "車種", width: "1fr" }, value: "GT3" }]}
        />
      </DriverList>,
    );
    const signUps = screen.getByRole("list", { name: "報名名單" });
    expect(signUps.tagName).toBe("UL");
    expect(signUps.querySelector("[data-driver-place]")).toBeNull();
  });

  it("shows numbers' names on the narrow layout only, and no header for a list without values", () => {
    const { container } = results();
    const [ming] = screen.getAllByRole("listitem");
    expect(within(ming).getByText("總時間", { exact: false })).toHaveClass("@2xl:sr-only");
    expect(within(ming).getByText("車種", { exact: false })).toHaveClass("sr-only");
    expect(container.querySelectorAll("[data-driver-header]")).toHaveLength(1);
    const plain = render(
      <DriverList label="未出賽" columns={[]} ranked={false}>
        <DriverRow looks={{ member: true }} nickname="小美" cells={[]} />
      </DriverList>,
    );
    expect(plain.container.querySelector("[data-driver-header]")).toBeNull();
  });

  it("gives the header and rows the list's grid tracks for the wide layout", () => {
    const { container } = results();
    const wrapper = container.querySelector("[data-driver-list]") as HTMLElement;
    expect(wrapper).toHaveClass("@container");
    expect(wrapper.style.getPropertyValue("--driver-cols")).toBe("3.5rem 1.5rem minmax(0,1.6fr) minmax(0,1fr) 6rem");
  });

  it("keeps the frame on the item without actions, and puts a host's buttons outside the frame with them", () => {
    const frame = look("frame.orbit", { trailColor: "#00e5ff", count: "2", trailLength: "medium", speed: "slow" });
    const plain = render(
      <DriverList label="成績" columns={COLUMNS} ranked={false}>
        <DriverRow looks={{ member: true, frame }} nickname="阿明" cells={[]} />
      </DriverList>,
    );
    expect(plain.container.querySelector("li")).toHaveAttribute("data-frame");
    plain.unmount();

    const { container } = render(
      <DriverList label="報名名單" columns={COLUMNS} ranked={false} withActions>
        <DriverRow
          looks={{ member: true, frame }}
          nickname="阿明"
          cells={[{ column: COLUMNS[0], value: "GT3" }]}
          actions={
            <button type="button">
              改車<span className="sr-only">：阿明</span>
            </button>
          }
        />
      </DriverList>,
    );
    const item = screen.getByRole("listitem");
    expect(item).not.toHaveAttribute("data-frame");
    const framed = item.querySelector("[data-frame]")!;
    const button = screen.getByRole("button", { name: /^改車\s?：阿明$/ });
    expect(framed).not.toContainElement(button);
    expect(item.querySelector("[data-driver-actions]")).toContainElement(button);
    // The header gets an empty, hidden column over the buttons.
    const header = container.querySelector("[data-driver-header]")!;
    expect(header).toHaveAttribute("aria-hidden", "true");
    expect(header.querySelector("[data-driver-header-actions]")).toBeEmptyDOMElement();
  });
});
