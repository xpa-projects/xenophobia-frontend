import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { RaceEventActionState } from "@/types/race-event";
import type { EntryCard } from "@/utils/race-event";
import {
  ADD_ENTRY_DIALOG_ID,
  AddEntryButton,
  AssignCarButton,
  ConfirmedStepForm,
  ENTRY_PICKER_ID,
  JoinRaceEventForm,
  RaceEventMockForm,
  RaceEventTitleForm,
  RaceEventStepForm,
} from "./event-forms";

const cards: EntryCard[] = [
  {
    carId: "gt3",
    name: "URD Bayro GT3",
    count: "2 / 2",
    full: true,
    pictureUrl: null,
    options: [{ value: "gt3|xpa_red", label: "XPA 紅", imageUrl: "https://api/red.jpg" }],
  },
  {
    carId: "mx5",
    name: "Mazda MX-5 Cup",
    count: "1 人",
    full: false,
    pictureUrl: "https://api/mx5.jpg",
    options: [
      { value: "mx5|", label: "自選", imageUrl: null },
      { value: "mx5|xpa_black", label: "XPA 黑", imageUrl: "https://api/black.jpg" },
      { value: "mx5|bare", label: "無圖", imageUrl: null },
    ],
  },
];

const action = jest.fn(async () => ({}));
const picker = () => within(document.getElementById(ENTRY_PICKER_ID)!);

describe("JoinRaceEventForm", () => {
  it("opens the cars in a popover dialog from a button, with the submit inside it", () => {
    render(<JoinRaceEventForm action={action} cards={cards} current={null} />);
    const open = screen.getByRole("button", { name: "選擇車種與車漆報名" });
    expect(open).toHaveAttribute("popovertarget", ENTRY_PICKER_ID);
    expect(document.getElementById(ENTRY_PICKER_ID)).toHaveAttribute("popover", "auto");
    expect(picker().getByRole("button", { name: "報名", hidden: true })).toHaveAttribute("type", "submit");
    expect(screen.getByText("尚未報名")).toBeInTheDocument();
  });

  it("keeps a full car listed but not pickable, marked 已額滿", () => {
    render(<JoinRaceEventForm action={action} cards={cards} current={null} />);
    const gt3 = picker().getByRole("group", { name: "URD Bayro GT3", hidden: true });
    expect(gt3).toBeDisabled();
    expect(gt3.closest("[data-full]")).not.toBeNull();
    expect(picker().getByText("已額滿")).toBeInTheDocument();
    expect(picker().getByRole("group", { name: "Mazda MX-5 Cup", hidden: true })).toBeEnabled();
  });

  it("gives each skin preview its car and skin as alt text, the car picture its name, and none to 自選", () => {
    render(<JoinRaceEventForm action={action} cards={cards} current={null} />);
    expect(picker().getByRole("img", { name: "Mazda MX-5 Cup・XPA 黑", hidden: true })).toHaveAttribute(
      "src",
      "https://api/black.jpg",
    );
    expect(picker().getByRole("img", { name: "Mazda MX-5 Cup", hidden: true })).toHaveAttribute(
      "src",
      "https://api/mx5.jpg",
    );
    // A car without a picture shows its name in the picture area.
    expect(picker().getAllByText("URD Bayro GT3")).toHaveLength(2);
    const bare = picker().getByRole("radio", { name: "無圖", hidden: true }).closest(".skin-option")!;
    expect(bare.querySelector("img")).toBeNull();
    const own = picker().getByRole("radio", { name: "自選", hidden: true }).closest(".skin-option")!;
    expect(own.querySelector("img")).toBeNull();
  });

  it("preselects and names the viewer's sign-up", () => {
    render(<JoinRaceEventForm action={action} cards={cards} current="mx5|xpa_black" />);
    expect(picker().getByRole("radio", { name: "XPA 黑", hidden: true })).toBeChecked();
    expect(screen.getByText("Mazda MX-5 Cup・XPA 黑")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "更改車種與車漆" })).toBeInTheDocument();
    expect(picker().getByRole("button", { name: "更改", hidden: true })).toBeInTheDocument();
  });
});

const groups = [
  {
    label: "Mazda MX-5 Cup",
    options: [
      { value: "mx5|", label: "Mazda MX-5 Cup・自選" },
      { value: "mx5|xpa_black", label: "Mazda MX-5 Cup・XPA 黑" },
    ],
  },
];

/** jsdom has no popovers: stands in for hidePopover() on the dialog. */
function hideSpy(id: string) {
  const hide = jest.fn();
  document.getElementById(id)!.hidePopover = hide;
  return hide;
}

describe("AssignCarButton", () => {
  it("names the button with the nickname and gives every row its own dialog", () => {
    render(
      <>
        <AssignCarButton action={action} entryId="e1" nickname="阿明" groups={groups} current="mx5|" assigned={false} />
        <AssignCarButton action={action} entryId="e2" nickname="小華" groups={groups} current="mx5|" assigned />
      </>,
    );
    const ming = screen.getByRole("button", { name: /^指定車\s?：阿明$/ });
    const hua = screen.getByRole("button", { name: /^改車\s?：小華$/ });
    expect(ming).toHaveAttribute("popovertarget", "event-assign-e1-dialog");
    expect(hua).toHaveAttribute("popovertarget", "event-assign-e2-dialog");
    const ids = [...document.querySelectorAll("[id]")].map((element) => element.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("shows a refusal by its field in the dialog and again beside the button", async () => {
    const refuse = jest.fn(async (): Promise<RaceEventActionState> => ({
      message: "這台車已經額滿",
      fields: { carId: "這台車已經額滿" },
      values: { entry: "mx5|xpa_black" },
    }));
    render(
      <AssignCarButton action={refuse} entryId="e1" nickname="阿明" groups={groups} current="mx5|" assigned={false} />,
    );
    const dialog = within(document.getElementById("event-assign-e1-dialog")!);
    fireEvent.click(dialog.getByRole("button", { name: "指定", hidden: true }));
    await waitFor(() => expect(refuse).toHaveBeenCalled());
    // The refusal re-keys the select with the values sent back, so it remounts: query it again each time instead
    // of holding the element found before the answer.
    const select = () => dialog.getByRole("combobox", { name: "車與車漆", hidden: true });
    await waitFor(() => expect(select()).toHaveAccessibleDescription("這台車已經額滿"));
    expect(select()).toHaveValue("mx5|xpa_black");
    // Beside the button, outside the dialog, for the page a no-JavaScript submit comes back to.
    await waitFor(() =>
      expect(
        screen
          .getAllByText("這台車已經額滿")
          .filter((element) => !document.getElementById("event-assign-e1-dialog")!.contains(element)),
      ).toHaveLength(1),
    );
  });

  it("closes the dialog once the backend agrees", async () => {
    const agree = jest.fn(async (): Promise<RaceEventActionState> => ({ ok: true, message: "已指定阿明的車" }));
    render(
      <AssignCarButton action={agree} entryId="e1" nickname="阿明" groups={groups} current="mx5|" assigned={false} />,
    );
    const hide = hideSpy("event-assign-e1-dialog");
    fireEvent.click(
      within(document.getElementById("event-assign-e1-dialog")!).getByRole("button", { name: "指定", hidden: true }),
    );
    expect(await screen.findByRole("status")).toHaveTextContent("已指定阿明的車");
    await waitFor(() => expect(hide).toHaveBeenCalled());
  });
});

describe("AddEntryButton", () => {
  it("opens its own dialog with the member number and the car, and closes it on success", async () => {
    const agree = jest.fn(async (): Promise<RaceEventActionState> => ({ ok: true, message: "已幫阿明報名" }));
    render(<AddEntryButton action={agree} groups={groups} />);
    const [open] = screen.getAllByRole("button", { name: "代報名" });
    expect(open).toHaveAttribute("popovertarget", ADD_ENTRY_DIALOG_ID);
    const dialog = within(document.getElementById(ADD_ENTRY_DIALOG_ID)!);
    const number = dialog.getByRole("textbox", { name: /會員編號/, hidden: true });
    expect(number).toBeRequired();
    fireEvent.change(number, { target: { value: "XPA-0012" } });
    fireEvent.change(dialog.getByRole("combobox", { name: "車與車漆", hidden: true }), {
      target: { value: "mx5|xpa_black" },
    });
    const hide = hideSpy(ADD_ENTRY_DIALOG_ID);
    fireEvent.click(dialog.getByRole("button", { name: "代報名", hidden: true }));
    expect(await screen.findByRole("status")).toHaveTextContent("已幫阿明報名");
    await waitFor(() => expect(hide).toHaveBeenCalled());
  });
});

describe("step buttons", () => {
  it("keeps steps that end an event red and gives 開服 the main look", () => {
    render(
      <>
        <ConfirmedStepForm id="event-abort" action={action} label="中止賽事" confirmLabel="確認中止">
          <p>伺服器會立刻關閉。</p>
        </ConfirmedStepForm>
        <ConfirmedStepForm id="event-start" action={action} label="開服" confirmLabel="確認開服" tone="primary">
          <p>會占用伺服器。</p>
        </ConfirmedStepForm>
      </>,
    );
    const abort = screen.getByRole("button", { name: "中止賽事" });
    const start = screen.getByRole("button", { name: "開服" });
    expect(abort).toHaveClass("text-destructive");
    expect(start).not.toHaveClass("text-destructive");
    expect(start.className).not.toMatch(/destructive/);
    expect(start).toHaveAttribute("popovertarget", "event-start-dialog");
  });

  it("names 解除指定 with the nickname", () => {
    render(<RaceEventStepForm id="event-unassign-e1" action={action} label="解除指定" srLabel="：阿明" />);
    expect(screen.getByRole("button", { name: /^解除指定\s?：阿明$/ })).toHaveAttribute("type", "submit");
  });
});

describe("RaceEventMockForm (spec race-events 模擬賽)", () => {
  it("starts from the event's setting and shows a refusal beside the button, keeping what was ticked", async () => {
    const refuse = jest.fn(async () => ({
      ok: false,
      message: "這場賽事在「冬季盃」裡，不能改成模擬賽",
      values: { mock: "on" },
    }));
    render(<RaceEventMockForm action={refuse} mock={false} />);
    const box = screen.getByRole("checkbox", { name: "模擬賽" });
    expect(box).not.toBeChecked();
    fireEvent.click(box);
    fireEvent.submit(screen.getByRole("button", { name: "儲存模擬賽設定" }).closest("form") as HTMLFormElement);
    await waitFor(() => expect(screen.getByText("這場賽事在「冬季盃」裡，不能改成模擬賽")).toBeInTheDocument());
    expect(screen.getByRole("checkbox", { name: "模擬賽" })).toBeChecked();
  });
});

describe("RaceEventTitleForm (spec race-events 修改賽事名稱)", () => {
  it("starts from the title, notes the server keeps its name while up, and keeps a refused value", async () => {
    const refuse = jest.fn(async () => ({
      ok: false,
      message: "請檢查欄位",
      fields: { title: "請填寫標題" },
      values: { title: "新名稱" },
    }));
    render(<RaceEventTitleForm action={refuse} title="週五 GT3" serverUp />);
    const field = screen.getByRole("textbox", { name: /賽事名稱/ });
    expect(field).toHaveValue("週五 GT3");
    expect(field).toHaveAccessibleDescription(/下次開服才會換/);
    fireEvent.submit(screen.getByRole("button", { name: "儲存名稱" }).closest("form") as HTMLFormElement);
    await waitFor(() => expect(screen.getByText("請填寫標題")).toBeInTheDocument());
    expect(screen.getByRole("textbox", { name: /賽事名稱/ })).toHaveValue("新名稱");
  });

  it("has no server note before the start", () => {
    render(<RaceEventTitleForm action={jest.fn()} title="週五 GT3" serverUp={false} />);
    expect(screen.queryByText(/下次開服才會換/)).not.toBeInTheDocument();
  });
});
