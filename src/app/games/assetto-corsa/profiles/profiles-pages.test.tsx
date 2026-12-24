import { act, fireEvent, render, screen, within } from "@testing-library/react";
import RaceProfilesPage from "./page";
import NewRaceProfilePage from "./new/page";
import RaceProfilePage from "./[id]/page";
import { ProfileForm } from "@/components/racing/profile-form";
import { ProfileImportSection } from "@/components/racing/profile-import";
import { fetchRaceProfile, fetchRaceProfileOptions, fetchRaceProfiles } from "@/lib/member-session";
import { fetchGuide } from "@/lib/public-content-client";
import type { ProfileDefaults, ProfileOptions, RaceProfileDetail } from "@/types/race-profile";
import { profileFormValues } from "@/utils/race-profile-form";

const NOT_FOUND = new Error("NEXT_NOT_FOUND");
jest.mock("next/navigation", () => ({
  notFound: () => {
    throw NOT_FOUND;
  },
}));
jest.mock("@/lib/member-session", () => ({
  fetchRaceProfiles: jest.fn(),
  fetchRaceProfileOptions: jest.fn(),
  fetchRaceProfile: jest.fn(),
}));
jest.mock("@/lib/public-content-client", () => ({ fetchGuide: jest.fn() }));
// The forms post to Server Actions; the pages bind them, so each mock keeps a working bind.
jest.mock("@/app/games/assetto-corsa/profiles/actions", () => {
  const action = () => {
    const fn = jest.fn().mockResolvedValue({});
    (fn as unknown as { bind: () => jest.Mock }).bind = () => fn;
    return fn;
  };
  return {
    createRaceProfileAction: action(),
    updateRaceProfileAction: action(),
    copyRaceProfileAction: action(),
    deleteRaceProfileAction: action(),
    importRaceProfileAction: action(),
  };
});

const shortRace: ProfileDefaults = {
  sessions: { practice: null, qualify: { minutes: 15 }, race: { laps: 12, minutes: null }, secondRace: null },
  assists: { abs: "factory", tc: "factory", stability: false, autoClutch: true, tyreBlankets: true },
  damagePercent: 50,
  tyreWearPercent: 100,
  fuelPercent: 100,
  grip: "fast",
  weather: [{ graphics: "3_clear", ambientC: 24 }],
  timeOfDay: "14:00",
  timeMultiplier: 1,
  raceOverTimeSeconds: 120,
  resultScreenSeconds: 60,
  startRule: "drivethrough",
  allowedTyresOut: 2,
  penalties: { items: [], kick: false, massAccidentVsc: false },
  points: { table: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], poleBonus: 0 },
};

const options: ProfileOptions = {
  templates: [{ code: "ac.short-race", label: "單場短賽", description: "排位與一場正賽", defaults: shortRace }],
  pointTables: [{ code: "fia", label: "FIA 標準", table: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], poleBonus: 0 }],
  cars: [
    { id: "mx5", name: "Mazda MX-5 Cup", folder: "ks_mazda_mx5_cup", pictureUrl: null, skins: [] },
    {
      id: "bayro",
      name: "URD Bayro GT3",
      folder: "urd_bayro_gt3_v2",
      pictureUrl: "/media/images/bayro.jpg",
      skins: [
        { id: "red", folder: "xpa_red", name: "XPA 紅", imageUrl: null },
        { id: "black", folder: "xpa_black", name: "XPA 黑", imageUrl: null },
      ],
    },
  ],
  tracks: [
    {
      id: "spa",
      name: "Spa",
      folder: "spa",
      layout: "",
      boundaries: [{ server: "AC #2", pit: "yes", track: "no" }],
    },
  ],
  penaltyItems: [
    { code: "track_boundary_cut", label: "切出賽道邊界", kicks: false, needsTrackBoundary: true, hint: null },
    { code: "max_collisions", label: "碰撞累計過多", kicks: true, needsTrackBoundary: false, hint: null },
  ],
  assistLevels: [
    { code: "off", label: "禁用" },
    { code: "factory", label: "依車種原廠" },
  ],
  gripPresets: [{ code: "fast", label: "Fast" }],
  weathers: [
    { code: "3_clear", label: "晴朗" },
    { code: "6_mid_clouds", label: "多雲" },
  ],
  startRules: [{ code: "drivethrough", label: "進站通過" }],
  visibilities: [
    { code: "shared", label: "共用" },
    { code: "private", label: "私人" },
  ],
  limits: {},
};

const detail: RaceProfileDetail = {
  id: "p1",
  name: "週末短賽",
  visibility: "shared",
  trackName: "Spa",
  carCount: 2,
  sessionSummary: "排位・正賽",
  timeAttack: false,
  version: 3,
  updatedAt: "2026-11-28T04:00:00.000Z",
  updatedBy: "阿明",
  mine: false,
  canDelete: false,
  canEdit: true,
  createdBy: "阿明",
  params: {
    schemaVersion: 1,
    trackId: "spa",
    cars: [
      { carId: "bayro", maxCount: null, bop: null, skinIds: ["red"] },
      { carId: "mx5", maxCount: 4, bop: { ballastKg: 10, restrictor: 5 }, skinIds: [] },
    ],
    ...shortRace,
  },
  track: { id: "spa", name: "Spa", folder: "spa", layout: "" },
  cars: [
    {
      carId: "bayro",
      name: "URD Bayro GT3",
      folder: "urd_bayro_gt3_v2",
      maxCount: null,
      bop: null,
      effectiveBop: { ballastKg: null, restrictor: null, source: "none" },
      skins: [{ id: "red", folder: "xpa_red", name: "XPA 紅" }],
    },
    {
      carId: "mx5",
      name: "Mazda MX-5 Cup",
      folder: "ks_mazda_mx5_cup",
      maxCount: 4,
      bop: { ballastKg: 10, restrictor: 5 },
      effectiveBop: { ballastKg: 10, restrictor: 5, source: "profile" },
      skins: [],
    },
  ],
  missing: { track: false, carIds: [] },
  labels: { abs: "依車種原廠", tc: "依車種原廠", grip: "Fast", startRule: "進站通過", weathers: ["晴朗"] },
};

/** What the backend offers a member with race.manage only: private profiles, here all five used. */
const privateOnly: ProfileOptions = {
  ...options,
  visibilities: [{ code: "private", label: "私人" }],
  privateQuota: { used: 5, limit: 5 },
};
const FULL_NOTE = "私人設定檔已達 5 份上限，請先刪除不用的；常用的設定檔可以聯絡管理員加成共用設定檔。";

beforeEach(() => {
  jest.clearAllMocks();
  (fetchRaceProfileOptions as jest.Mock).mockResolvedValue({ status: "ok", data: options });
  (fetchGuide as jest.Mock).mockResolvedValue(null);
});

describe("「怎麼設定？」 (spec member-guides 功能旁的說明)", () => {
  const hostGuide = {
    ref: "race-host",
    title: "開設與管理賽事",
    content: "內文",
    imageUrl: null,
    imageAlt: "開設與管理賽事",
    video: null,
  };
  const pages = [
    ["the list", () => RaceProfilesPage()],
    ["the new page", () => NewRaceProfilePage({ searchParams: Promise.resolve({}) })],
    ["a profile", () => RaceProfilePage({ params: Promise.resolve({ id: "p1" }) })],
  ] as const;

  it.each(pages)("sits in the header of %s once the guide is published", async (_name, page) => {
    (fetchRaceProfiles as jest.Mock).mockResolvedValue({ status: "ok", data: [detail] });
    (fetchRaceProfile as jest.Mock).mockResolvedValue({ status: "ok", data: detail });
    const { unmount } = render(await page());
    expect(screen.queryByRole("button", { name: "怎麼設定？" })).toBeNull();
    unmount();
    (fetchGuide as jest.Mock).mockResolvedValue(hostGuide);
    render(await page());
    expect(screen.getByRole("button", { name: "怎麼設定？" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "看完整手冊" })).toHaveAttribute("href", "/guide/race-host");
  });

  it.each(pages)("is not on %s when the member may not manage profiles", async (_name, page) => {
    (fetchGuide as jest.Mock).mockResolvedValue(hostGuide);
    (fetchRaceProfiles as jest.Mock).mockResolvedValue({ status: "denied" });
    (fetchRaceProfile as jest.Mock).mockResolvedValue({ status: "signed-out" });
    (fetchRaceProfileOptions as jest.Mock).mockResolvedValue({ status: "denied" });
    render(await page());
    expect(screen.queryByRole("button", { name: "怎麼設定？" })).toBeNull();
  });
});

describe("/games/assetto-corsa/profiles", () => {
  it("explains the permission and lists nothing without race.manage", async () => {
    (fetchRaceProfiles as jest.Mock).mockResolvedValue({ status: "denied" });
    render(await RaceProfilesPage());
    expect(screen.getByText(/目前的角色不能管理賽車設定檔/)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "新增設定檔" })).not.toBeInTheDocument();
  });

  it("lists profiles with scope, track and sessions", async () => {
    (fetchRaceProfiles as jest.Mock).mockResolvedValue({ status: "ok", data: [detail] });
    render(await RaceProfilesPage());
    expect(screen.getByRole("link", { name: "週末短賽" })).toHaveAttribute("href", "/games/assetto-corsa/profiles/p1");
    expect(screen.getByText("共用・Spa・2 台車・排位・正賽")).toBeInTheDocument();
  });

  it("shows how many private profiles the member has of the limit", async () => {
    (fetchRaceProfiles as jest.Mock).mockResolvedValue({ status: "ok", data: [] });
    (fetchRaceProfileOptions as jest.Mock).mockResolvedValue({
      status: "ok",
      data: { ...privateOnly, privateQuota: { used: 2, limit: 5 } },
    });
    render(await RaceProfilesPage());
    expect(screen.getByText("私人設定檔 2 / 5")).toBeInTheDocument();
  });
});

describe("/games/assetto-corsa/profiles/new", () => {
  it("offers only private profiles without the shared permission, and says when they are all used", async () => {
    (fetchRaceProfileOptions as jest.Mock).mockResolvedValue({ status: "ok", data: privateOnly });
    const { container } = render(await NewRaceProfilePage({ searchParams: Promise.resolve({}) }));
    expect(screen.queryByRole("combobox", { name: /範圍/ })).toBeNull();
    expect(screen.getByText("範圍：私人")).toBeInTheDocument();
    expect(container.querySelector('input[type="hidden"][name="visibility"]')).toHaveValue("private");
    expect(screen.getByRole("note")).toHaveTextContent(FULL_NOTE);
  });

  it("says nothing about the limit while there is room", async () => {
    (fetchRaceProfileOptions as jest.Mock).mockResolvedValue({
      status: "ok",
      data: { ...options, privateQuota: { used: 4, limit: 5 } },
    });
    render(await NewRaceProfilePage({ searchParams: Promise.resolve({}) }));
    expect(screen.getByRole("combobox", { name: /範圍/ })).toBeInTheDocument();
    expect(screen.queryByText(FULL_NOTE)).toBeNull();
  });

  it("fills the form from a template, track and cars still empty", async () => {
    render(await NewRaceProfilePage({ searchParams: Promise.resolve({ template: "ac.short-race" }) }));
    expect(screen.getByRole("link", { name: "單場短賽" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByLabelText("排位時長（分鐘）")).toHaveValue(15);
    expect(screen.getByLabelText("正賽圈數或分鐘")).toHaveValue(12);
    expect(screen.getByLabelText(/成績畫面時間/)).toHaveValue(60);
    expect(screen.getByLabelText("各名次積分")).toHaveValue("25,18,15,12,10,8,6,4,2,1");
    expect(screen.getByRole("combobox", { name: /賽道/ })).toHaveValue("");
    expect(screen.getByRole("checkbox", { name: /Mazda MX-5 Cup/ })).not.toBeChecked();
    expect(screen.getByRole("combobox", { name: /範圍/ })).toBeInTheDocument();
  });
});

describe("ProfileImportSection", () => {
  const draft = {
    ...shortRace,
    trackId: "spa",
    points: null,
    cars: [{ carId: "bayro", maxCount: 2, bop: { ballastKg: 225, restrictor: 0 }, skinIds: ["red"] }],
  };

  it("fills the form with the imported draft and lists the backend's notes", async () => {
    const importAction = jest.fn().mockResolvedValue({
      values: profileFormValues(draft, { name: "Yun_GT2023" }),
      notes: ["練習 185 分鐘超過上限，改為 180 分鐘"],
      importId: "i1",
    });
    render(
      <ProfileImportSection
        importAction={importAction}
        createAction={jest.fn()}
        options={options}
        initial={profileFormValues(shortRace)}
        formKey="blank"
      />,
    );
    expect(screen.getByLabelText("server_cfg.ini")).toBeRequired();
    expect(screen.getByLabelText("entry_list.ini")).not.toBeRequired();
    await act(async () => {
      fireEvent.submit(screen.getByRole("button", { name: "匯入" }).closest("form") as HTMLFormElement);
    });
    expect(
      within(screen.getByRole("list", { name: "匯入說明" })).getByText("練習 185 分鐘超過上限，改為 180 分鐘"),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("名稱")).toHaveValue("Yun_GT2023");
    expect(screen.getByRole("combobox", { name: /賽道/ })).toHaveValue("spa");
    expect(screen.getByRole("checkbox", { name: /URD Bayro GT3/ })).toBeChecked();
    expect(screen.getByLabelText("URD Bayro GT3 台數上限")).toHaveValue(2);
    const skins = document.querySelectorAll<HTMLInputElement>('input[name^="car.bayro.skin."]');
    expect([...skins].map((box) => [box.name, box.checked])).toEqual([
      ["car.bayro.skin.red", true],
      ["car.bayro.skin.black", false],
    ]);
  });

  it("shows a refused file beside its field and keeps the template's form", async () => {
    const importAction = jest.fn().mockResolvedValue({
      message: "讀不到 [SERVER] 區段，這不是 server_cfg.ini",
      fields: { serverCfg: "讀不到 [SERVER] 區段，這不是 server_cfg.ini" },
    });
    render(
      <ProfileImportSection
        importAction={importAction}
        createAction={jest.fn()}
        options={options}
        initial={profileFormValues(shortRace, { name: "原本" })}
        formKey="blank"
      />,
    );
    await act(async () => {
      fireEvent.submit(screen.getByRole("button", { name: "匯入" }).closest("form") as HTMLFormElement);
    });
    expect(screen.getByLabelText("server_cfg.ini")).toHaveAccessibleDescription(
      expect.stringContaining("讀不到 [SERVER] 區段"),
    );
    expect(screen.getByLabelText("名稱")).toHaveValue("原本");
  });
});

describe("ProfileForm", () => {
  it("shows the backend's errors beside their fields and keeps what was typed", async () => {
    const action = jest.fn().mockResolvedValue({
      ok: false,
      message: "氣溫最多 40",
      fields: { "weather.1.ambientC": "氣溫最多 40", "car.mx5.maxCount": "台數上限最少 1" },
      values: {
        ...profileFormValues(shortRace, { name: "我的短賽" }),
        "weather.1.enabled": "on",
        "weather.1.ambientC": "45",
        "car.mx5.selected": "on",
        "car.mx5.maxCount": "0",
      },
    });
    render(
      <ProfileForm
        action={action}
        options={options}
        initial={profileFormValues(shortRace)}
        submitLabel="建立設定檔"
        chooseVisibility
      />,
    );
    await act(async () => {
      fireEvent.submit(document.getElementById("profile-form") as HTMLFormElement);
    });
    const ambient = screen.getByLabelText("第二組天氣的氣溫（°C）");
    expect(ambient).toHaveValue(45);
    expect(ambient).toHaveAccessibleDescription("氣溫最多 40");
    expect(screen.getByLabelText("Mazda MX-5 Cup 台數上限")).toHaveAccessibleDescription("台數上限最少 1");
    expect(screen.getByLabelText("名稱")).toHaveValue("我的短賽");
    expect(screen.getByRole("checkbox", { name: /Mazda MX-5 Cup/ })).toBeChecked();
  });
});

describe("penalties on the form (spec race-profiles 設定檔表單的判罰區)", () => {
  const renderForm = (extra: Partial<ProfileDefaults["penalties"]> = {}) =>
    render(
      <ProfileForm
        action={jest.fn()}
        options={options}
        initial={profileFormValues(
          { ...shortRace, trackId: "spa", penalties: { ...shortRace.penalties, ...extra } },
          { name: "x" },
        )}
        submitLabel="儲存設定檔"
      />,
    );
  const note = () => document.querySelector("[data-boundary-notes]");
  const group = () => screen.getByRole("group", { name: "判罰" });

  it("has every switch in one group, all off, saying the admins judge then and which ones kick", () => {
    renderForm();
    const boxes = within(group()).getAllByRole("checkbox");
    // Two items, kicking and the pile-up; the money system is the host's and always off.
    expect(boxes).toHaveLength(4);
    expect(within(group()).queryByRole("checkbox", { name: /金錢系統/ })).toBeNull();
    for (const box of boxes) expect(box).not.toBeChecked();
    expect(group()).toHaveTextContent("全部不勾＝由管理員賽後判罰");
    expect(
      within(group())
        .getByRole("checkbox", { name: /碰撞累計過多/ })
        .closest("li"),
    ).toHaveTextContent("允許踢人時會踢出伺服器，否則是進站通過");
  });

  it("reminds of missing track boundaries once a penalty needs them, following the form", () => {
    renderForm();
    expect(note()).toBeNull();
    fireEvent.click(within(group()).getByRole("checkbox", { name: /切出賽道邊界/ }));
    expect(note()).toHaveTextContent("Spa 在 AC #2 沒有賽道邊界，「切出賽道邊界」在那裡不會生效。");
    fireEvent.click(within(group()).getByRole("checkbox", { name: /切出賽道邊界/ }));
    expect(note()).toBeNull();
  });

  it("shows the reminder from the server for a saved profile, without JavaScript", () => {
    renderForm({ items: ["track_boundary_cut"] });
    expect(note()).not.toBeNull();
  });
});

describe("/games/assetto-corsa/profiles/[id]", () => {
  it("shows the real BOP with its source, and marks a car with none", async () => {
    (fetchRaceProfile as jest.Mock).mockResolvedValue({ status: "ok", data: detail });
    render(await RaceProfilePage({ params: Promise.resolve({ id: "p1" }) }));
    const bop = screen.getByRole("region", { name: "實際的 BOP" });
    expect(within(bop).getByText("10 kg・5%（設定檔覆寫）")).toBeInTheDocument();
    expect(within(bop).getByText("沒有 BOP")).toBeInTheDocument();
    expect(screen.getByLabelText("Mazda MX-5 Cup 台數上限")).toHaveValue(4);
    expect(within(bop).getByText("・車漆 XPA 紅")).toBeInTheDocument();
    const skins = screen.getByRole("group", { name: /URD Bayro GT3 允許的車漆/ });
    expect(within(skins).getByRole("checkbox", { name: /XPA 紅/ })).toBeChecked();
    expect(within(skins).getByRole("checkbox", { name: /XPA 黑/ })).not.toBeChecked();
    // A car without skins has no skin group.
    expect(screen.queryByRole("group", { name: /Mazda MX-5 Cup 允許的車漆/ })).toBeNull();
    // Scope only changes by copying: no scope field in the edit form.
    const form = document.getElementById("profile-form") as HTMLFormElement;
    expect(within(form).queryByRole("combobox", { name: /範圍/ })).toBeNull();
  });

  it("offers deleting only when the backend allows it", async () => {
    (fetchRaceProfile as jest.Mock).mockResolvedValue({ status: "ok", data: detail });
    const { unmount } = render(await RaceProfilePage({ params: Promise.resolve({ id: "p1" }) }));
    const shared = screen.getByRole("region", { name: "刪除" });
    expect(shared).toHaveTextContent("共用設定檔只能由管理員刪除");
    expect(within(shared).queryByRole("button")).toBeNull();
    unmount();
    (fetchRaceProfile as jest.Mock).mockResolvedValue({
      status: "ok",
      data: { ...detail, visibility: "private", mine: true, canDelete: true },
    });
    render(await RaceProfilePage({ params: Promise.resolve({ id: "p1" }) }));
    expect(within(screen.getByRole("region", { name: "刪除" })).getByRole("button")).toBeInTheDocument();
  });

  it("names the BOP table each car's numbers came from and offers the BOP table field", async () => {
    (fetchRaceProfile as jest.Mock).mockResolvedValue({
      status: "ok",
      data: {
        ...detail,
        params: { ...detail.params, bopScope: "spa" },
        cars: [
          { ...detail.cars[0], effectiveBop: { ballastKg: 137, restrictor: 0, source: "track", tableName: "Spa" } },
          detail.cars[1],
        ],
      },
    });
    render(await RaceProfilePage({ params: Promise.resolve({ id: "p1" }) }));
    expect(
      within(screen.getByRole("region", { name: "實際的 BOP" })).getByText("137 kg・0%（Spa 的表）"),
    ).toBeInTheDocument();
    const field = screen.getByRole("combobox", { name: /BOP 表/ });
    expect(field).toHaveValue("spa");
    expect(within(field).getByRole("option", { name: "跟著賽道（預設）" })).toBeInTheDocument();
    expect(within(field).getByRole("option", { name: "通用組" })).toBeInTheDocument();
  });

  it("warns when the borrowed BOP table's track left the list", async () => {
    (fetchRaceProfile as jest.Mock).mockResolvedValue({
      status: "ok",
      data: { ...detail, missing: { track: false, carIds: [], bopTrack: true } },
    });
    render(await RaceProfilePage({ params: Promise.resolve({ id: "p1" }) }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "BOP 表選的賽道已不在賽道清單，目前跟著設定檔的賽道；儲存時會改回跟著賽道。",
    );
  });

  it("lists the BOP table in the read-only rules", async () => {
    (fetchRaceProfile as jest.Mock).mockResolvedValue({
      status: "ok",
      data: { ...detail, canEdit: false, labels: { ...detail.labels, bopTable: "通用組" } },
    });
    (fetchRaceProfileOptions as jest.Mock).mockResolvedValue({ status: "ok", data: privateOnly });
    render(await RaceProfilePage({ params: Promise.resolve({ id: "p1" }) }));
    const rules = screen.getByRole("region", { name: "規則" });
    expect(within(rules).getByText("BOP 表")).toBeInTheDocument();
    expect(within(rules).getByText("通用組")).toBeInTheDocument();
  });

  it("warns about cars that left the list", async () => {
    (fetchRaceProfile as jest.Mock).mockResolvedValue({
      status: "ok",
      data: { ...detail, missing: { track: false, carIds: ["mx5"] } },
    });
    render(await RaceProfilePage({ params: Promise.resolve({ id: "p1" }) }));
    expect(screen.getByRole("alert")).toHaveTextContent("有 1 台已刪除的車種不在車種清單，儲存時會從設定檔移除。");
  });

  it("shows a shared profile read only, with copying to private, when the backend says it cannot be edited", async () => {
    (fetchRaceProfile as jest.Mock).mockResolvedValue({ status: "ok", data: { ...detail, canEdit: false } });
    (fetchRaceProfileOptions as jest.Mock).mockResolvedValue({ status: "ok", data: privateOnly });
    render(await RaceProfilePage({ params: Promise.resolve({ id: "p1" }) }));
    expect(screen.queryByRole("region", { name: "編輯" })).toBeNull();
    expect(screen.queryByRole("button", { name: "儲存設定檔" })).toBeNull();
    const rules = screen.getByRole("region", { name: "規則" });
    expect(rules).toHaveTextContent("修改共用設定檔需要管理員開放權限，可以先複製成私人設定檔。");
    expect(within(rules).getByText("Spa")).toBeInTheDocument();
    expect(within(rules).getByText("晴朗 24°C")).toBeInTheDocument();
    // The real BOP stays.
    expect(within(screen.getByRole("region", { name: "實際的 BOP" })).getByText("沒有 BOP")).toBeInTheDocument();
    const copy = screen.getByRole("region", { name: "複製" });
    const scope = within(copy).getByRole("combobox", { name: /範圍/ });
    expect(within(scope).queryByRole("option", { name: "共用" })).toBeNull();
    expect(within(scope).getByRole("option", { name: "私人" })).toBeInTheDocument();
    expect(within(copy).getByRole("note")).toHaveTextContent(FULL_NOTE);
  });

  it("is a real 404 for someone else's private profile", async () => {
    (fetchRaceProfile as jest.Mock).mockResolvedValue({ status: "not-found" });
    await expect(RaceProfilePage({ params: Promise.resolve({ id: "x" }) })).rejects.toBe(NOT_FOUND);
  });
});

describe("ProfileForm car blocks", () => {
  const pictured: ProfileOptions = {
    ...options,
    cars: options.cars.map((car) =>
      car.id === "bayro"
        ? {
            ...car,
            skins: [
              { id: "red", folder: "xpa_red", name: "XPA 紅", imageUrl: "/media/images/red.jpg" },
              { id: "black", folder: "xpa_black", name: "XPA 黑", imageUrl: "/media/images/black.jpg" },
              { id: "plain", folder: "plain", name: "素色", imageUrl: null },
            ],
          }
        : car,
    ),
  };
  const formWith = (values: Record<string, string>) => (
    <ProfileForm
      action={jest.fn()}
      options={pictured}
      initial={{ ...profileFormValues(shortRace), ...values }}
      submitLabel="建立設定檔"
    />
  );
  const thumbSrc = (name: string) => screen.getByRole("img", { name }).getAttribute("src");

  it("shows each car's thumbnail, or an icon named after the car without a picture", () => {
    render(formWith({}));
    expect(thumbSrc("URD Bayro GT3")).toMatch(/\/media\/images\/bayro\.jpg$/);
    expect(screen.getByRole("img", { name: "Mazda MX-5 Cup" }).tagName).toBe("SPAN");
  });

  it("lists skins as tiles with their ticks, and says when one has no preview", () => {
    render(formWith({ "car.bayro.selected": "on", "car.bayro.skin.black": "on" }));
    const group = screen.getByRole("group", { name: /URD Bayro GT3 允許的車漆/ });
    expect(within(group).getByRole("checkbox", { name: /XPA 紅/ })).not.toBeChecked();
    expect(within(group).getByRole("checkbox", { name: /XPA 黑/ })).toBeChecked();
    expect(within(group).getByRole("checkbox", { name: /素色/ })).toHaveAttribute("name", "car.bayro.skin.plain");
    expect(within(group).getByText("沒有預覽圖")).toBeInTheDocument();
  });

  it("follows the only ticked skin, then the skin pointed at, and goes back", () => {
    render(formWith({ "car.bayro.selected": "on", "car.bayro.skin.black": "on" }));
    expect(thumbSrc("URD Bayro GT3・XPA 黑")).toMatch(/black\.jpg$/);
    const red = screen.getByRole("checkbox", { name: /XPA 紅/ }).closest("label") as HTMLElement;
    fireEvent.mouseEnter(red);
    expect(thumbSrc("URD Bayro GT3・XPA 紅")).toMatch(/red\.jpg$/);
    fireEvent.mouseLeave(screen.getByRole("group", { name: /URD Bayro GT3 允許的車漆/ }));
    expect(thumbSrc("URD Bayro GT3・XPA 黑")).toMatch(/black\.jpg$/);
    // Two ticked: the car's own picture again.
    fireEvent.click(screen.getByRole("checkbox", { name: /XPA 紅/ }));
    expect(thumbSrc("URD Bayro GT3")).toMatch(/bayro\.jpg$/);
  });
});

describe("profile page layout", () => {
  const tocLinks = () =>
    within(screen.getByRole("navigation", { name: "設定檔目錄" }))
      .getAllByRole("link")
      .map((link) => [link.textContent, link.getAttribute("href")]);
  const FORM_GROUPS = [
    ["基本資料", "#profile-basic"],
    ["車種", "#profile-cars"],
    ["節次", "#profile-sessions"],
    ["輔助與損壞", "#profile-assists"],
    ["賽道與天氣", "#profile-conditions"],
    ["比賽規則", "#profile-race-rules"],
    ["判罰", "#profile-penalties"],
    ["積分", "#profile-points"],
  ];
  const AFTER = [
    ["實際的 BOP", "#profile-bop"],
    ["複製", "#profile-copy"],
    ["刪除", "#profile-delete"],
  ];

  it("lists the import and the form's groups in the new page's contents, each with its anchor", async () => {
    (fetchRaceProfileOptions as jest.Mock).mockResolvedValue({ status: "ok", data: options });
    render(await NewRaceProfilePage({ searchParams: Promise.resolve({}) }));
    expect(tocLinks()).toEqual([["從 ini 匯入", "#profile-import"], ...FORM_GROUPS]);
    for (const [, href] of tocLinks()) expect(document.getElementById(href!.slice(1))).not.toBeNull();
    // The save button beside the contents submits the form from outside it.
    const saves = screen.getAllByRole("button", { name: "建立設定檔" });
    expect(saves).toHaveLength(2);
    expect(saves.filter((button) => button.getAttribute("form") === "profile-form")).toHaveLength(1);
  });

  it("puts the form first on a profile, then the real BOP, copy and delete", async () => {
    (fetchRaceProfile as jest.Mock).mockResolvedValue({ status: "ok", data: detail });
    (fetchRaceProfileOptions as jest.Mock).mockResolvedValue({ status: "ok", data: options });
    render(await RaceProfilePage({ params: Promise.resolve({ id: "p1" }) }));
    expect(tocLinks()).toEqual([...FORM_GROUPS, ...AFTER]);
    const form = document.getElementById("profile-form") as HTMLElement;
    const bop = screen.getByRole("region", { name: "實際的 BOP" });
    expect(form.compareDocumentPosition(bop) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // The other blocks sit outside the form.
    expect(form.contains(screen.getByRole("region", { name: "複製" }))).toBe(false);
  });

  it("lists the rules, then the real BOP, copy and delete when the profile is read only", async () => {
    (fetchRaceProfile as jest.Mock).mockResolvedValue({ status: "ok", data: { ...detail, canEdit: false } });
    (fetchRaceProfileOptions as jest.Mock).mockResolvedValue({ status: "ok", data: options });
    render(await RaceProfilePage({ params: Promise.resolve({ id: "p1" }) }));
    expect(tocLinks()).toEqual([["規則", "#profile-rules"], ...AFTER]);
    expect(document.getElementById("profile-form")).toBeNull();
  });

  it("refuses a second submit while the first is still being sent", async () => {
    let finish: (value: object) => void = () => {};
    const action = jest.fn(() => new Promise<object>((resolve) => (finish = resolve)));
    render(
      <ProfileForm action={action} options={options} initial={profileFormValues(shortRace)} submitLabel="建立設定檔" />,
    );
    const form = document.getElementById("profile-form") as HTMLFormElement;
    await act(async () => {
      fireEvent.submit(form);
    });
    await act(async () => {
      fireEvent.submit(form);
    });
    await act(async () => finish({}));
    // useActionState would have queued the second one and run it now.
    expect(action).toHaveBeenCalledTimes(1);
  });
});

describe("ProfileForm car cards", () => {
  const skinOptions = (skins: ProfileOptions["cars"][number]["skins"]): ProfileOptions => ({
    ...options,
    cars: options.cars.map((car) => (car.id === "bayro" ? { ...car, skins } : car)),
  });
  const LONG = [
    { id: "a", folder: "FF_IMSA_2023_Vasser_Sullivan_14", name: "FF_IMSA_2023_Vasser_Sullivan_14", imageUrl: null },
    {
      id: "b",
      folder: "SuperGT_2023_ANEST_IWATA_Racing_50",
      name: "superGT_2023_anest_iwata_racing_50 ",
      imageUrl: null,
    },
    { id: "c", folder: "xpa_red", name: "XPA 紅", imageUrl: null },
  ];
  const fold = () => screen.getByText(/^車漆 \d+ 款・/).closest("details") as HTMLDetailsElement;

  it("folds the skins under a summary that counts them and the ticked ones", () => {
    render(
      <ProfileForm
        action={jest.fn()}
        options={options}
        initial={{ ...profileFormValues(shortRace), "car.bayro.selected": "on" }}
        submitLabel="建立設定檔"
      />,
    );
    expect(screen.getByText("車漆 2 款・不限")).toBeInTheDocument();
    expect(fold().open).toBe(false);
    fireEvent.click(screen.getByRole("checkbox", { name: /XPA 紅/ }));
    expect(screen.getByText("車漆 2 款・已選 1 款")).toBeInTheDocument();
  });

  it("opens the fold when the backend refused the skins, keeping the ticks", async () => {
    const action = jest.fn().mockResolvedValue({
      ok: false,
      message: "請檢查車漆",
      fields: { "car.bayro.skinIds": "車漆不在清單" },
      values: { ...profileFormValues(shortRace), "car.bayro.selected": "on", "car.bayro.skin.black": "on" },
    });
    render(
      <ProfileForm action={action} options={options} initial={profileFormValues(shortRace)} submitLabel="建立設定檔" />,
    );
    await act(async () => {
      fireEvent.submit(document.getElementById("profile-form") as HTMLFormElement);
    });
    expect(fold().open).toBe(true);
    expect(screen.getByText("車漆 2 款・已選 1 款")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: /URD Bayro GT3 允許的車漆/ })).toHaveAccessibleDescription("車漆不在清單");
  });

  it("names the numbers by car and column while the card shows short labels", () => {
    render(
      <ProfileForm
        action={jest.fn()}
        options={options}
        initial={profileFormValues(shortRace)}
        submitLabel="建立設定檔"
      />,
    );
    expect(screen.getByLabelText("URD Bayro GT3 加重（kg）")).toHaveAttribute("name", "car.bayro.ballastKg");
    expect(screen.getByLabelText("URD Bayro GT3 進氣限制（%）")).toHaveAttribute("name", "car.bayro.restrictor");
  });

  it("wraps long skin names inside their tile and shows a name equal to its folder once", () => {
    render(
      <ProfileForm
        action={jest.fn()}
        options={skinOptions(LONG)}
        initial={{ ...profileFormValues(shortRace), "car.bayro.selected": "on" }}
        submitLabel="建立設定檔"
      />,
    );
    const tile = (id: string) => document.querySelector(`[data-skin-tile="${id}"]`) as HTMLElement;
    expect(within(tile("a")).getAllByText("FF_IMSA_2023_Vasser_Sullivan_14")).toHaveLength(1);
    // Same ignoring case and spaces: the folder is not repeated either.
    expect(within(tile("b")).queryByText("SuperGT_2023_ANEST_IWATA_Racing_50")).toBeNull();
    // A real name keeps its folder line.
    expect(within(tile("c")).getByText("xpa_red")).toBeInTheDocument();
    expect(tile("a").querySelector("[data-skin-name]")?.className).toContain("[overflow-wrap:anywhere]");
  });
});
