import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import type { RaceEventOptions, RaceRules } from "@/types/race-event";
import { CreateRaceEventForm } from "./event-forms";

const rules: RaceRules = {
  params: {
    sessions: { practice: null, qualify: { minutes: 15 }, race: { laps: 12, minutes: null }, secondRace: null },
    assists: { abs: "factory", tc: "factory", stability: false, autoClutch: true, tyreBlankets: true },
    damagePercent: 50,
    tyreWearPercent: 100,
    fuelPercent: 100,
    weather: [{ graphics: "3_clear", ambientC: 22, roadC: 30 }],
    timeOfDay: "14:00",
    timeMultiplier: 1,
    allowedTyresOut: 2,
    penalties: { items: [], kick: false, massAccidentVsc: false, money: false },
    points: null,
  } as unknown as RaceRules["params"],
  track: { folder: "spa", layout: "", name: "Spa" },
  cars: [
    {
      carId: "gt3",
      name: "URD Bayro GT3",
      maxCount: 10,
      bop: { ballastKg: 30, restrictor: 0 },
      skins: [{ folder: "xpa_red", name: "XPA 紅", imageUrl: null }],
      skinsRestricted: true,
      pictureUrl: null,
    },
  ],
  labels: {
    abs: "依車種原廠",
    tc: "依車種原廠",
    grip: "Fast",
    startRule: "進站通過",
    weathers: ["晴朗"],
    penalties: [{ label: "自動判罰", value: "切出賽道邊界" }],
  },
};

const options: RaceEventOptions = {
  welcomeTemplates: [
    { id: "usual", name: "一般", lines: ["歡迎來到 XPA", "祝比賽順利"] },
    { id: "winter", name: "冬季盃", lines: ["冬季盃第 3 站"] },
  ],
  defaultWelcomeTemplateId: "usual",
  parties: [{ id: "night", title: "11/8 賽車夜", startDate: "2026-11-08" }],
  profiles: [
    {
      id: "sprint",
      name: "GT3 Sprint",
      visibility: "shared",
      trackName: "Spa",
      timeAttack: false,
      preview: { rules, missing: { track: false, carCount: 0 } },
    },
    {
      id: "gone",
      name: "舊規則",
      visibility: "private",
      trackName: null,
      timeAttack: false,
      preview: { rules: null, missing: { track: true, carCount: 2 } },
    },
  ],
  servers: [
    {
      id: "ac1",
      name: "AC #1",
      maxClients: 24,
      bookings: [
        {
          eventId: "e12",
          code: "R12",
          title: "週五 GT3",
          startsAt: "2026-11-30T12:00:00.000Z",
          endsAt: "2026-11-30T12:56:20.000Z",
        },
      ],
    },
    { id: "ac2", name: "AC #2", maxClients: 24, bookings: [] },
  ],
};

const action = jest.fn();
const preview = () => within(document.querySelector("[data-profile-preview]") as HTMLElement);

describe("CreateRaceEventForm", () => {
  it("offers the mock race switch to members who may open races, off for a time attack", () => {
    const withTimed: RaceEventOptions = {
      ...options,
      profiles: [...options.profiles, { ...options.profiles[0], id: "attack", name: "計時", timeAttack: true }],
    };
    const { unmount } = render(<CreateRaceEventForm action={action} options={withTimed} />);
    const mock = screen.getByRole("checkbox", { name: "模擬賽" });
    expect(mock).not.toBeChecked();
    expect(mock).toBeEnabled();
    fireEvent.change(screen.getByRole("combobox", { name: "設定檔" }), { target: { value: "attack" } });
    expect(mock).toBeDisabled();
    unmount();

    render(<CreateRaceEventForm action={action} options={{ ...withTimed, kinds: { race: false, timed: true } }} />);
    expect(screen.queryByRole("checkbox", { name: "模擬賽" })).not.toBeInTheDocument();
  });

  it("sends the mock switch without JavaScript, as a plain checkbox in the form", () => {
    document.body.innerHTML = renderToString(<CreateRaceEventForm action={action} options={options} />);
    const box = document.querySelector('input[name="mock"]') as HTMLInputElement;
    expect(box.type).toBe("checkbox");
    expect(box.closest("form")).not.toBeNull();
    document.body.innerHTML = "";
  });

  it("previews the chosen profile's rules and cars", () => {
    render(<CreateRaceEventForm action={action} options={options} />);
    expect(preview().getByText("選擇設定檔後會在這裡顯示內容。")).toBeInTheDocument();

    fireEvent.change(screen.getByRole("combobox", { name: "設定檔" }), { target: { value: "sprint" } });
    expect(preview().getByRole("heading", { name: "賽程" })).toBeInTheDocument();
    expect(preview().getByText("排位 15 分鐘・正賽 12 圈")).toBeInTheDocument();
    const cars = preview().getByRole("region", { name: "設定檔的車種表" });
    const bayro = within(cars).getByRole("rowheader", { name: /URD Bayro GT3/ });
    // Each car leads with its thumbnail (an icon named after it when there is no picture).
    expect(within(bayro).getByRole("img", { name: "URD Bayro GT3" })).toBeInTheDocument();
    expect(within(cars).getByText("30 kg")).toBeInTheDocument();
    expect(within(cars).getByText("XPA 紅")).toBeInTheDocument();
  });

  it("previews the penalties and shows a server without pit boundaries beside the server", async () => {
    const message = "Spa 在 AC #2 沒有維修區邊界，不能使用自動判罰";
    const refuse = jest.fn().mockResolvedValue({
      message,
      fields: { serverId: message },
      values: { profileId: "sprint", serverId: "ac2", welcomeTemplateId: "" },
    });
    render(<CreateRaceEventForm action={refuse} options={options} />);
    fireEvent.change(screen.getByRole("combobox", { name: "設定檔" }), { target: { value: "sprint" } });
    expect(preview().getByText("切出賽道邊界")).toBeInTheDocument();
    fireEvent.submit(screen.getByRole("button", { name: "開設賽事" }).closest("form") as HTMLFormElement);
    await waitFor(() => expect(screen.getByRole("combobox", { name: "伺服器" })).toHaveAccessibleDescription(message));
    // None was picked on purpose: the default does not come back.
    expect(screen.getByRole("combobox", { name: "歡迎訊息" })).toHaveValue("");
    expect(screen.getByText("車手進場時不會看到歡迎訊息。")).toBeInTheDocument();
  });

  it("previews the chosen welcome message line by line", () => {
    render(<CreateRaceEventForm action={action} options={options} />);
    const lines = () =>
      within(screen.getByRole("list", { name: "歡迎訊息預覽" }))
        .getAllByRole("listitem")
        .map((item) => item.textContent);
    expect(lines()).toEqual(["歡迎來到 XPA", "祝比賽順利"]);
    const welcome = screen.getByRole("combobox", { name: "歡迎訊息" });
    fireEvent.change(welcome, { target: { value: "winter" } });
    expect(lines()).toEqual(["冬季盃第 3 站"]);
    fireEvent.change(welcome, { target: { value: "" } });
    expect(screen.queryByRole("list", { name: "歡迎訊息預覽" })).not.toBeInTheDocument();
    expect(screen.getByText("車手進場時不會看到歡迎訊息。")).toBeInTheDocument();
  });

  it("starts with the default welcome message and offers every one and none", () => {
    const { unmount } = render(<CreateRaceEventForm action={action} options={options} />);
    const welcome = screen.getByRole("combobox", { name: "歡迎訊息" });
    expect(welcome).toHaveValue("usual");
    expect(
      within(welcome)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(["不顯示", "一般", "冬季盃"]);
    unmount();
    render(<CreateRaceEventForm action={action} options={{ ...options, defaultWelcomeTemplateId: null }} />);
    expect(screen.getByRole("combobox", { name: "歡迎訊息" })).toHaveValue("");
  });

  it("asks for both times only for a time attack", () => {
    const timed = { ...options.profiles[0], id: "timed", name: "計時", timeAttack: true };
    render(<CreateRaceEventForm action={action} options={{ ...options, profiles: [...options.profiles, timed] }} />);
    const profile = screen.getByRole("combobox", { name: "設定檔" });
    const tagOf = (label: string) => screen.getByText(label).nextElementSibling;
    for (const label of ["開始時間", "結束時間（計時賽）"]) {
      fireEvent.change(profile, { target: { value: "timed" } });
      expect(screen.getByLabelText(label)).toBeRequired();
      expect(tagOf(label)).toHaveTextContent("必填");
      fireEvent.change(profile, { target: { value: "sprint" } });
      expect(screen.getByLabelText(label)).not.toBeRequired();
      expect(tagOf(label)).toHaveTextContent("選填");
    }
  });

  it("says what is missing for a profile that cannot open", () => {
    render(<CreateRaceEventForm action={action} options={options} />);
    fireEvent.change(screen.getByRole("combobox", { name: "設定檔" }), { target: { value: "gone" } });
    const note = preview().getByRole("note");
    expect(note).toHaveTextContent("這份設定檔目前不能開場");
    expect(note).toHaveTextContent("賽道已不在清單");
    expect(note).toHaveTextContent("有 2 台車種已不在清單");
  });

  it("lists only the chosen server's bookings", () => {
    render(<CreateRaceEventForm action={action} options={options} />);
    expect(screen.queryByText(/已排的賽事/)).not.toBeInTheDocument();

    const server = screen.getByRole("combobox", { name: "伺服器" });
    fireEvent.change(server, { target: { value: "ac1" } });
    expect(screen.getByRole("heading", { name: "AC #1 已排的賽事" })).toBeInTheDocument();
    expect(screen.getByText("R12 週五 GT3：11/30 20:00–20:56")).toBeInTheDocument();

    fireEvent.change(server, { target: { value: "ac2" } });
    expect(screen.queryByText(/R12/)).not.toBeInTheDocument();
    expect(screen.getByText("目前沒有已排的賽事")).toBeInTheDocument();
  });

  it("without JavaScript, lists every server's bookings and says the preview needs it", () => {
    const html = renderToString(<CreateRaceEventForm action={action} options={options} />);
    expect(html).toContain("啟用 JavaScript 才能預覽設定檔。");
    expect(html).toContain("啟用 JavaScript 才能預覽歡迎訊息。");
    expect(html).toContain("AC #1 已排的賽事");
    expect(html).toContain("AC #2 已排的賽事");
  });

  it("shows a clash beside the start time", async () => {
    action.mockResolvedValue({
      ok: false,
      message: "AC #1 在這段時間已有 R12（11/30 20:00–20:56）",
      fields: { startsAt: "AC #1 在這段時間已有 R12（11/30 20:00–20:56）" },
      values: { title: "撞期", profileId: "sprint", serverId: "ac1", startsAt: "2026-11-30T20:30" },
    });
    render(<CreateRaceEventForm action={action} options={options} />);
    fireEvent.change(screen.getByRole("textbox", { name: /標題/ }), { target: { value: "撞期" } });
    fireEvent.change(screen.getByRole("combobox", { name: "設定檔" }), { target: { value: "sprint" } });
    fireEvent.change(screen.getByRole("combobox", { name: "伺服器" }), { target: { value: "ac1" } });
    fireEvent.click(screen.getByRole("button", { name: "開設賽事" }));

    await waitFor(() =>
      expect(screen.getByLabelText(/開始時間/)).toHaveAccessibleDescription(/AC #1 在這段時間已有 R12/),
    );
    // The values sent back keep the preview and the bookings on what was chosen.
    expect(preview().getByRole("heading", { name: "賽程" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "AC #1 已排的賽事" })).toBeInTheDocument();
  });
});
