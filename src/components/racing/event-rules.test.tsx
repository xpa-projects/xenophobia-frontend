import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { options as rulesOptions, shortRace } from "@/test-fixtures/race-profile";
import type { RaceEventOptions, SaveChoices } from "@/types/race-event";
import { profileFormValues } from "@/utils/race-profile-form";
import { CreateRaceEventForm, EventRulesForm, RulesSourcePicker, saveOptions, type RulesSource } from "./event-rules";
import { PROFILE_FORM_ID } from "./profile-form";

const options: RaceEventOptions = {
  welcomeTemplates: [
    { id: "usual", name: "一般", lines: ["歡迎來到 XPA", "祝比賽順利"] },
    { id: "winter", name: "冬季盃", lines: ["冬季盃第 3 站"] },
  ],
  defaultWelcomeTemplateId: "usual",
  parties: [{ id: "night", title: "11/8 賽車夜", startDate: "2026-11-08" }],
  profiles: [],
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

const allChoices: SaveChoices = {
  update: "all",
  copyVisibilities: ["private", "shared"],
  privateQuota: { used: 2, limit: 5 },
};
const eventOnly: SaveChoices = { update: "none", copyVisibilities: [], privateQuota: { used: 0, limit: 5 } };
const shared: RulesSource = { kind: "profile", id: "sprint", name: "GT3 Sprint", version: 3, visibility: "shared" };
const template: RulesSource = { kind: "template", code: "ac.short-race", name: "單場短賽" };
const initial = profileFormValues({
  ...shortRace,
  trackId: "spa",
  cars: [{ carId: "mx5", maxCount: 4, bop: null, skinIds: [] }],
});

function renderCreate(props: Partial<Parameters<typeof CreateRaceEventForm>[0]> = {}) {
  return render(
    <CreateRaceEventForm
      action={jest.fn().mockResolvedValue({})}
      options={options}
      rulesOptions={rulesOptions}
      saveChoices={allChoices}
      source={shared}
      initial={initial}
      timed={false}
      {...props}
    />,
  );
}

const form = () => document.getElementById(PROFILE_FORM_ID) as HTMLFormElement;

describe("CreateRaceEventForm", () => {
  it("holds the event, the loaded rules and 這次的調整 in one form, with where they came from", () => {
    renderCreate();
    const contents = screen.getByRole("navigation", { name: "開設賽事目錄" });
    expect(
      within(contents)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["賽事", "賽道", "車種", "節次", "輔助與損壞", "賽道與天氣", "比賽規則", "判罰", "積分", "這次的調整"]);
    // No profile name or scope: the rules belong to the event.
    expect(document.querySelector('input[name="name"]')).toBeNull();
    expect(document.querySelector('[name="visibility"]')).toBeNull();
    expect(screen.getByRole("combobox", { name: /賽道/ })).toHaveValue("spa");
    const data = new FormData(form());
    expect(data.get("source")).toBe("profile:sprint");
    expect(data.get("sourceVersion")).toBe("3");
    expect(data.get("title")).toBe("");
    expect(data.get("save")).toBe("event");
  });

  it("offers every save choice the backend allows; 另存 asks a name and a scope", () => {
    renderCreate();
    expect(screen.getByRole("radio", { name: "只用在這場" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "更新設定檔「GT3 Sprint」" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "另存新設定檔" }));
    expect(screen.getByRole("combobox", { name: /範圍/ })).toBeInTheDocument();
    expect(screen.getByText("私人設定檔 2 / 5")).toBeInTheDocument();
  });

  it("gives a host without race.manage only 只用在這場", () => {
    renderCreate({ saveChoices: eventOnly });
    expect(screen.getAllByRole("radio").map((radio) => (radio as HTMLInputElement).value)).toEqual(["event"]);
  });

  it("never offers updating a template", () => {
    renderCreate({ source: template });
    expect(screen.queryByRole("radio", { name: /更新設定檔/ })).toBeNull();
    expect(new FormData(form()).get("source")).toBe("template:ac.short-race");
  });

  it("offers the mock race switch to members who may open races, off for a time attack", () => {
    const { unmount } = renderCreate();
    expect(screen.getByRole("checkbox", { name: "模擬賽" })).toBeEnabled();
    unmount();
    const timed = renderCreate({ timed: true });
    expect(screen.getByRole("checkbox", { name: "模擬賽" })).toBeDisabled();
    expect(screen.getByLabelText(/開始時間/)).toBeRequired();
    expect(screen.getByLabelText(/結束時間/)).toBeRequired();
    timed.unmount();
    renderCreate({ options: { ...options, kinds: { race: false, timed: true } } });
    expect(screen.queryByRole("checkbox", { name: "模擬賽" })).toBeNull();
  });

  it("starts with the default welcome message and lists only the chosen server's bookings", () => {
    renderCreate();
    expect(screen.getByRole("combobox", { name: "歡迎訊息" })).toHaveValue("usual");
    const server = screen.getByRole("combobox", { name: /伺服器/ });
    fireEvent.change(server, { target: { value: "ac1" } });
    expect(screen.getByText("R12 週五 GT3：11/30 20:00–20:56")).toBeInTheDocument();
  });

  it("works without JavaScript: every field and the choices are in the form, 另存's fields shown by CSS", () => {
    const html = renderToString(
      <CreateRaceEventForm
        action={jest.fn()}
        options={options}
        rulesOptions={rulesOptions}
        saveChoices={allChoices}
        source={shared}
        initial={initial}
        timed={false}
      />,
    );
    document.body.innerHTML = html;
    const sent = new FormData(form());
    expect(sent.get("serverId")).toBe("");
    expect(sent.get("save")).toBe("event");
    expect(document.querySelector("[data-save-copy]")?.className).toContain("group-has-[[value=copy]:checked]");
    expect(html).toContain("AC #1 已排的賽事");
    document.body.innerHTML = "";
  });

  it("shows a clash beside the start time and keeps the rules typed", async () => {
    const message = "AC #1 在這段時間已有 R12（11/30 20:00–20:56）";
    const refuse = jest.fn().mockResolvedValue({
      ok: false,
      message,
      fields: { startsAt: message },
      values: { ...initial, title: "撞期", serverId: "ac1", startsAt: "2026-11-30T20:30", "race.value": "20" },
    });
    renderCreate({ action: refuse });
    fireEvent.submit(form());
    await waitFor(() => expect(screen.getByLabelText(/開始時間/)).toHaveAccessibleDescription(message));
    expect(screen.getByRole("textbox", { name: /標題/ })).toHaveValue("撞期");
    expect(new FormData(form()).get("race.value")).toBe("20");
    expect(screen.getByText("R12 週五 GT3：11/30 20:00–20:56")).toBeInTheDocument();
  });
});

describe("RulesSourcePicker", () => {
  const picker = (selected = "") =>
    render(
      <>
        <RulesSourcePicker
          action="/games/assetto-corsa/new"
          profiles={[{ value: "profile:sprint", label: "GT3 Sprint（共用・Spa）" }]}
          templates={[{ value: "template:ac.short-race", label: "範本：單場短賽" }]}
          selected={selected}
        />
        <form id={PROFILE_FORM_ID} />
      </>,
    );

  it("is a GET form that loads `?from=` and says what loading does", () => {
    picker();
    const select = screen.getByRole("combobox", { name: "從設定檔或範本帶入" });
    expect(select).toHaveAccessibleDescription("帶入後，下面的規則會換成它的內容，可以直接調整");
    const get = select.closest("form") as HTMLFormElement;
    expect(get.getAttribute("method")).toBe("get");
    expect(select).toHaveAttribute("name", "from");
    expect(screen.getByRole("button", { name: "帶入" })).toBeInTheDocument();
  });

  it("asks before loading over changed rules, and keeps the choice when refused", () => {
    picker("profile:sprint");
    const select = screen.getByRole("combobox", { name: "從設定檔或範本帶入" }) as HTMLSelectElement;
    const submit = jest.fn();
    (select.form as HTMLFormElement).requestSubmit = submit;
    document.getElementById(PROFILE_FORM_ID)!.dataset.dirty = "true";
    const confirm = jest.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.change(select, { target: { value: "template:ac.short-race" } });
    expect(confirm).toHaveBeenCalledWith("換掉會蓋過你調整的規則，確定要帶入嗎？");
    expect(submit).not.toHaveBeenCalled();
    expect(select.value).toBe("profile:sprint");
    confirm.mockReturnValue(true);
    fireEvent.change(select, { target: { value: "template:ac.short-race" } });
    expect(submit).toHaveBeenCalled();
    confirm.mockRestore();
  });
});

describe("saveOptions", () => {
  it("lets update follow the profile's scope", () => {
    const priv: RulesSource = { ...shared, visibility: "private" };
    const privateOnly: SaveChoices = { ...allChoices, update: "private", copyVisibilities: ["private"] };
    expect(saveOptions(privateOnly, priv)).toEqual({ update: true, copy: true });
    expect(saveOptions(privateOnly, shared)).toEqual({ update: false, copy: true });
    expect(saveOptions(eventOnly, shared)).toEqual({ update: false, copy: false });
  });
});

describe("EventRulesForm", () => {
  it("marks each car whose BOP the table would change", () => {
    render(
      <EventRulesForm
        action={jest.fn()}
        rulesOptions={rulesOptions}
        saveChoices={allChoices}
        source={shared}
        initial={initial}
        bopChanges={[
          {
            carId: "mx5",
            name: "Mazda MX-5 Cup",
            now: { ballastKg: 137, restrictor: 0 },
            after: { ballastKg: 150, restrictor: 0 },
          },
        ]}
      />,
    );
    const marks = document.querySelectorAll("[data-bop-change]");
    expect(marks).toHaveLength(1);
    expect(marks[0]).toHaveTextContent("目前 137 kg・0% → 送出後 150 kg・0%");
    expect(marks[0].closest("[data-profile-car]")).toHaveAttribute("data-profile-car", "mx5");
    expect(screen.getAllByRole("button", { name: "儲存規則" }).length).toBeGreaterThan(0);
  });
});
