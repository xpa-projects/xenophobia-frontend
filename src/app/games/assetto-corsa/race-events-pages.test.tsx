import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import AssettoCorsaPage from "./page";
import NewRaceEventPage from "./new/page";
import { options as rulesOptions, shortRace } from "@/test-fixtures/race-profile";
import RaceEventPage, { generateMetadata as raceEventMetadata } from "./events/[id]/page";
import {
  fetchMemberProfile,
  fetchRaceEvent,
  fetchRaceEventOptions,
  fetchRaceEventRules,
  fetchRaceEvents,
} from "@/lib/member-session";
import RaceEventRulesPage from "./events/[id]/rules/page";
import { fetchGuide } from "@/lib/public-content-client";
import type { Guide } from "@/types/guide";
import type { ChatAdminView, RaceEventDetail, RaceEventSummary } from "@/types/race-event";
import { lapTime, toTaipeiLocal } from "@/utils/race-event";
import { removePlayerCards } from "@/test-fixtures/player-cards";
import { identity } from "@/test-fixtures/identity";

const NOT_FOUND = new Error("NEXT_NOT_FOUND");
jest.mock("next/navigation", () => ({
  notFound: () => {
    throw NOT_FOUND;
  },
  useRouter: () => ({ refresh: jest.fn() }),
}));
jest.mock("@/lib/member-session", () => ({
  fetchMemberProfile: jest.fn(),
  fetchRaceEvents: jest.fn(),
  fetchRaceEvent: jest.fn(),
  fetchRaceEventOptions: jest.fn(),
  fetchRaceEventRules: jest.fn(),
}));
jest.mock("@/lib/public-content-client", () => ({ fetchGuide: jest.fn() }));
// The pages bind the actions; each mock keeps a working bind.
jest.mock("@/app/games/assetto-corsa/actions", () => {
  const action = () => {
    const fn = jest.fn().mockResolvedValue({});
    (fn as unknown as { bind: () => jest.Mock }).bind = () => fn;
    return fn;
  };
  return {
    createRaceEventAction: action(),
    joinRaceEventAction: action(),
    leaveRaceEventAction: action(),
    manageRaceEventAction: action(),
    extendRaceEventAction: action(),
    setRaceEventRulesAction: action(),
    setRaceEventPartyAction: action(),
    setRaceEventWelcomeAction: action(),
    setRaceEventMockAction: action(),
    setRaceEventTitleAction: action(),
    assignRaceEntryAction: action(),
    unassignRaceEntryAction: action(),
    addRaceEntryAction: action(),
  };
});

const newPage = (query: { from?: string } = {}) => NewRaceEventPage({ searchParams: Promise.resolve(query) });

const summary: RaceEventSummary = {
  id: "e1",
  code: "R12",
  title: "週五 GT3",
  kind: "race",
  status: "registering",
  trackName: "Vallelunga Club",
  serverName: "AC #1",
  hostName: "阿明",
  entryCount: 2,
  startsAt: null,
  endsAt: null,
  finishedAt: null,
  createdAt: "2026-11-20T12:00:00.000Z",
  party: null,
  championship: null,
};

const detail = (extra: Partial<RaceEventDetail> = {}): RaceEventDetail => ({
  ...summary,
  profileName: "單場短賽",
  rules: {
    params: {
      schemaVersion: 1,
      trackId: "vl",
      cars: [],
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
      points: null,
    },
    track: { folder: "ks_vallelunga", layout: "club_circuit", name: "Vallelunga Club" },
    cars: [
      {
        carId: "mx5",
        name: "Mazda MX-5 Cup",
        maxCount: 2,
        bop: { ballastKg: 15, restrictor: 0 },
        skins: [
          { folder: "xpa_red", name: "XPA 紅", imageUrl: "/media/images/red.png" },
          { folder: "xpa_black", name: "XPA 黑", imageUrl: null },
        ],
        skinsRestricted: true,
        pictureUrl: "/media/images/mx5.png",
        taken: 2,
        full: false,
      },
      {
        carId: "m235",
        name: "BMW M235i",
        maxCount: null,
        bop: null,
        skins: [],
        skinsRestricted: false,
        pictureUrl: null,
        taken: 0,
        full: false,
      },
    ],
    labels: {
      abs: "依車種原廠",
      tc: "依車種原廠",
      grip: "Fast（一開始就很抓地）",
      startRule: "進站通過",
      weathers: ["晴朗"],
    },
  },
  entries: [
    {
      id: "n1",
      nickname: "阿明",
      identity: identity("阿明"),
      carId: "mx5",
      carName: "Mazda MX-5 Cup",
      skin: "xpa_red",
      skinName: "XPA 紅",
      assigned: false,
    },
    {
      id: "n2",
      nickname: "小華",
      identity: identity("小華"),
      carId: "mx5",
      carName: "Mazda MX-5 Cup",
      skin: "xpa_black",
      skinName: "XPA 黑",
      assigned: true,
    },
  ],
  results: [],
  timedStandings: null,
  didNotStart: [],
  championship: null,
  trackId: null,
  downloads: {
    locked: false,
    install: { url: "https://drive.example.com/xpa-ac" },
    track: { name: "Vallelunga Club", download: null },
    cars: [{ carId: "mx5", name: "Mazda MX-5 Cup", download: { url: "https://example.com/mx5.zip" } }],
  },
  viewer: {
    entry: null,
    canManage: false,
    profileId: null,
    join: null,
    partyRequired: false,
    welcomeTemplate: null,
    chatAdmin: null,
  },
  ...extra,
});

const guide = (ref: string, title: string): Guide => ({
  ref,
  title,
  content: "內文",
  imageUrl: null,
  imageAlt: title,
  video: null,
});
/** Both racing guides published: fetchGuide answers by ref. */
const publishGuides = () =>
  (fetchGuide as jest.Mock).mockImplementation(async (ref: string) =>
    ref === "race-join"
      ? guide("race-join", "參加賽車")
      : ref === "race-host"
        ? guide("race-host", "開設與管理賽事")
        : null,
  );

beforeEach(() => {
  jest.clearAllMocks();
  (fetchMemberProfile as jest.Mock).mockResolvedValue(null);
  (fetchGuide as jest.Mock).mockResolvedValue(null);
});

describe("racing guide buttons (spec member-guides 功能旁的說明)", () => {
  const eventPage = () => RaceEventPage({ params: Promise.resolve({ id: "e1" }) });
  const okOptions = {
    status: "ok",
    data: {
      profiles: [],
      servers: [{ id: "ac", name: "AC #1", maxClients: 12 }],
      parties: [],
      welcomeTemplates: [],
      defaultWelcomeTemplateId: null,
    },
  };

  it("puts 「怎麼參加？」 in the events list header once 參加賽車 is published", async () => {
    (fetchRaceEvents as jest.Mock).mockResolvedValue([]);
    const { unmount } = render(await AssettoCorsaPage());
    expect(screen.queryByRole("button", { name: "怎麼參加？" })).toBeNull();
    unmount();
    publishGuides();
    render(await AssettoCorsaPage());
    expect(screen.getByRole("button", { name: "怎麼參加？" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "看完整手冊" })).toHaveAttribute("href", "/guide/race-join");
  });

  it("puts 「怎麼參加？」 beside 準備清單, and none once the event is over", async () => {
    publishGuides();
    (fetchRaceEvent as jest.Mock).mockResolvedValue(detail());
    const { unmount } = render(await eventPage());
    const prepare = screen.getByRole("region", { name: "準備清單" });
    expect(within(prepare).getByRole("button", { name: "怎麼參加？" })).toBeInTheDocument();
    unmount();
    (fetchGuide as jest.Mock).mockClear();
    (fetchRaceEvent as jest.Mock).mockResolvedValue(detail({ status: "finished", downloads: null }));
    render(await eventPage());
    expect(screen.queryByRole("button", { name: "怎麼參加？" })).toBeNull();
    expect(fetchGuide).not.toHaveBeenCalledWith("race-join");
  });

  it("puts 「怎麼管理？」 beside 管理 for managers only, never fetching it for others", async () => {
    publishGuides();
    (fetchRaceEvent as jest.Mock).mockResolvedValue(detail());
    const { unmount } = render(await eventPage());
    expect(screen.queryByRole("button", { name: "怎麼管理？" })).toBeNull();
    expect(fetchGuide).not.toHaveBeenCalledWith("race-host");
    unmount();
    (fetchRaceEvent as jest.Mock).mockResolvedValue(
      detail({
        viewer: {
          entry: null,
          canManage: true,
          profileId: "p1",
          join: null,
          partyRequired: false,
          welcomeTemplate: null,
          chatAdmin: null,
        },
      }),
    );
    (fetchRaceEventOptions as jest.Mock).mockResolvedValue(okOptions);
    render(await eventPage());
    const manage = screen.getByRole("region", { name: "管理" });
    expect(within(manage).getByRole("button", { name: "怎麼管理？" })).toBeInTheDocument();
  });

  it("hides both while unpublished, the features unchanged", async () => {
    (fetchRaceEvent as jest.Mock).mockResolvedValue(
      detail({
        viewer: {
          entry: null,
          canManage: true,
          profileId: "p1",
          join: null,
          partyRequired: false,
          welcomeTemplate: null,
          chatAdmin: null,
        },
      }),
    );
    (fetchRaceEventOptions as jest.Mock).mockResolvedValue(okOptions);
    render(await eventPage());
    expect(screen.getByRole("region", { name: "準備清單" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "管理" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /怎麼/ })).toBeNull();
  });

  it("puts 「怎麼管理？」 in the open-event header only beside the form", async () => {
    publishGuides();
    (fetchRaceEventOptions as jest.Mock).mockResolvedValue({ status: "denied" });
    const { unmount } = render(await newPage());
    expect(screen.queryByRole("button", { name: "怎麼管理？" })).toBeNull();
    unmount();
    (fetchRaceEventOptions as jest.Mock).mockResolvedValue(okOptions);
    render(await newPage());
    expect(screen.getByRole("button", { name: "怎麼管理？" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "看完整手冊" })).toHaveAttribute("href", "/guide/race-host");
  });
});

describe("/games/assetto-corsa", () => {
  it("groups the events and offers 開設賽事 only to hosts", async () => {
    (fetchRaceEvents as jest.Mock).mockResolvedValue([
      summary,
      { ...summary, id: "e2", code: "R11", title: "上週", status: "finished" },
    ]);
    const { unmount } = render(await AssettoCorsaPage());
    expect(screen.getByRole("heading", { name: "報名中" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "最近完賽" })).toBeInTheDocument();
    const statusOf = (name: RegExp) => screen.getByRole("link", { name }).closest("li")!.querySelector("[data-status]");
    expect(statusOf(/R12 週五 GT3/)).toHaveTextContent("報名中");
    expect(statusOf(/R11 上週/)).toHaveTextContent("已完賽");
    expect(screen.getByRole("link", { name: /R12 週五 GT3/ })).toHaveAttribute(
      "href",
      "/games/assetto-corsa/events/e1",
    );
    expect(screen.queryByRole("link", { name: "開設賽事" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "設定檔" })).not.toBeInTheDocument();
    unmount();

    (fetchMemberProfile as jest.Mock).mockResolvedValue({ canHostRaceEvents: true, canManageRaceProfiles: true });
    render(await AssettoCorsaPage());
    expect(screen.getByRole("link", { name: "開設賽事" })).toHaveAttribute("href", "/games/assetto-corsa/new");
    expect(screen.getByRole("link", { name: "設定檔" })).toBeInTheDocument();
  });

  it("leads a card with the track's photo, as decoration (spec race-events 賽事的賽道照片)", async () => {
    (fetchRaceEvents as jest.Mock).mockResolvedValue([
      { ...summary, trackImageUrl: "/media/images/vallelunga.jpg" },
      { ...summary, id: "e2", code: "R11", title: "上週", status: "finished", trackImageUrl: null },
    ]);
    render(await AssettoCorsaPage());
    const card = (name: RegExp) => screen.getByRole("link", { name });
    const photo = card(/R12 週五 GT3/).querySelector("img");
    expect(photo).toHaveAttribute("alt", "");
    expect(photo).toHaveAttribute("src", expect.stringContaining("/media/images/vallelunga.jpg"));
    expect(card(/R11 上週/).querySelector("img")).toBeNull();
  });

  it("names each event's party as text on its card", async () => {
    (fetchRaceEvents as jest.Mock).mockResolvedValue([{ ...summary, party: { id: "night", title: "11/8 賽車夜" } }]);
    render(await AssettoCorsaPage());
    expect(screen.getByRole("link", { name: /R12 週五 GT3/ })).toHaveTextContent("11/8 賽車夜");
    expect(screen.queryByRole("link", { name: "11/8 賽車夜" })).not.toBeInTheDocument();
  });
});

describe("/games/assetto-corsa/new", () => {
  const withRules = {
    status: "ok",
    data: {
      profiles: [
        {
          id: "p1",
          name: "單場短賽",
          visibility: "shared",
          trackName: "Spa",
          timeAttack: false,
          preview: { rules: null, missing: { track: false, carCount: 1 } },
          params: {
            ...shortRace,
            schemaVersion: 1,
            trackId: "spa",
            cars: [{ carId: "mx5", maxCount: 4, bop: null, skinIds: [] }],
          },
          version: 3,
        },
      ],
      servers: [{ id: "ac", name: "AC #1", maxClients: 12, bookings: [] }],
      parties: [{ id: "night", title: "11/8 賽車夜", startDate: "2026-11-08" }],
      welcomeTemplates: [],
      defaultWelcomeTemplateId: null,
      rulesOptions,
      templates: rulesOptions.templates,
      saveChoices: { update: "all", copyVisibilities: ["private", "shared"], privateQuota: { used: 0, limit: 5 } },
    },
  };

  it("explains a missing permission", async () => {
    (fetchRaceEventOptions as jest.Mock).mockResolvedValue({ status: "denied" });
    render(await newPage());
    expect(screen.getByText(/不能開設賽車賽事/)).toBeInTheDocument();
  });

  it("asks for a profile or template first, with the open button disabled (spec 開設賽事頁「還沒選」)", async () => {
    (fetchRaceEventOptions as jest.Mock).mockResolvedValue(withRules);
    render(await newPage());
    const source = screen.getByRole("combobox", { name: "從設定檔或範本帶入" });
    expect(within(source).getByRole("option", { name: "單場短賽（共用・Spa）" })).toHaveValue("profile:p1");
    expect(within(source).getByRole("option", { name: "範本：單場短賽" })).toHaveValue("template:ac.short-race");
    expect(screen.getByText("請先選設定檔或範本")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "開設賽事" })).toBeDisabled();
    expect(screen.queryByRole("radio", { name: "只用在這場" })).toBeNull();
  });

  it("loads `?from=` into the form without JavaScript, noting cars no longer listed (spec「不靠 JavaScript 帶入」)", async () => {
    (fetchRaceEventOptions as jest.Mock).mockResolvedValue(withRules);
    render(await newPage({ from: "profile:p1" }));
    expect(screen.getByRole("combobox", { name: "從設定檔或範本帶入" })).toHaveValue("profile:p1");
    expect(screen.getByRole("combobox", { name: /賽道/ })).toHaveValue("spa");
    expect(screen.getByRole("checkbox", { name: /Mazda MX-5 Cup/ })).toBeChecked();
    expect(screen.getByRole("radio", { name: "更新設定檔「單場短賽」" })).toBeInTheDocument();
    expect(screen.getByRole("note")).toHaveTextContent("有 1 台車已不在車種清單");
    const party = screen.getByRole("combobox", { name: /所屬派對/ });
    expect(within(party).getByRole("option", { name: "11/8 賽車夜（2026-11-08）" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "開設賽事" })[0]).toBeEnabled();
  });

  it("loads a template", async () => {
    (fetchRaceEventOptions as jest.Mock).mockResolvedValue(withRules);
    render(await newPage({ from: "template:ac.short-race" }));
    expect(screen.getByRole("radio", { name: "只用在這場" })).toBeChecked();
    expect(screen.queryByRole("radio", { name: /更新設定檔/ })).toBeNull();
  });
});

describe("/games/assetto-corsa/events/[id]", () => {
  it("shows the track's photo above the title when the track has one", async () => {
    (fetchRaceEvent as jest.Mock).mockResolvedValue(detail({ trackImageUrl: "/media/images/vallelunga.jpg" }));
    const { unmount } = render(await page());
    expect(screen.getByRole("img", { name: "Vallelunga Club 賽道" })).toHaveClass("media-reveal");
    unmount();
    (fetchRaceEvent as jest.Mock).mockResolvedValue(detail({ trackImageUrl: null }));
    const { container } = render(await page());
    expect(container.querySelector("[data-track-photo]")).toBeNull();
  });

  const page = () => RaceEventPage({ params: Promise.resolve({ id: "e1" }) });

  it("shows the rules and entries, and the sign-up form to members while registering", async () => {
    (fetchRaceEvent as jest.Mock).mockResolvedValue(detail());
    (fetchMemberProfile as jest.Mock).mockResolvedValue({ nickname: "小美" });
    render(await page());
    const group = (title: string) => screen.getByRole("region", { name: title });
    const ruleValue = (label: string) => {
      const term = screen.getAllByText(label, { selector: "dt" })[0];
      return term.nextElementSibling!.textContent;
    };
    expect(within(group("輔助")).getByText("ABS")).toBeInTheDocument();
    expect(within(group("賽道條件")).getByText("天氣")).toBeInTheDocument();
    expect(within(group("計分與判罰")).getByText("積分")).toBeInTheDocument();
    expect(ruleValue("節次")).toBe("排位 15 分鐘・正賽 12 圈");
    expect(ruleValue("ABS")).toBe("依車種原廠");
    expect(ruleValue("天氣")).toBe("晴朗 24°C");
    expect(ruleValue("損壞")).toBe("50%");
    expect(ruleValue("積分")).toBe("不計分");
    expect(ruleValue("設定檔")).toBe("單場短賽");
    const cars = within(screen.getByRole("region", { name: "車種表" })).getAllByRole("row");
    expect(cars[1]).toHaveTextContent("Mazda MX-5 Cup215 kg0%XPA 紅XPA 黑");
    expect(cars[2]).toHaveTextContent("BMW M235i不限沒有 BOP—不限");
    // The cars are in the dialog, one card each; a restricted car offers no 自選, a car without skins only 自選.
    const picker = within(screen.getByRole("dialog", { hidden: true }));
    const mx5 = within(picker.getByRole("group", { name: "Mazda MX-5 Cup", hidden: true }));
    expect(mx5.getAllByRole("radio", { hidden: true }).map((radio) => (radio as HTMLInputElement).value)).toEqual([
      "mx5|xpa_red",
      "mx5|xpa_black",
    ]);
    expect(picker.getByText("2 / 2")).toBeInTheDocument();
    const bmw = picker.getByRole("radio", { name: "自選", hidden: true });
    expect(bmw).toHaveAttribute("value", "m235|");
    expect(picker.getByRole("img", { name: "Mazda MX-5 Cup・XPA 紅", hidden: true })).toBeInTheDocument();
    expect(picker.getByRole("img", { name: "Mazda MX-5 Cup", hidden: true })).toHaveAttribute(
      "src",
      expect.stringContaining("/media/images/mx5.png"),
    );
    expect(picker.getByText("BMW M235i", { selector: "span" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "選擇車種與車漆報名" })).toBeInTheDocument();
    const entries = within(screen.getByRole("list", { name: "報名名單" })).getAllByRole("listitem");
    expect(entries[0]).toHaveTextContent("阿明車種・車漆 Mazda MX-5 Cup・XPA 紅");
    expect(screen.getByRole("button", { name: "報名" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "加入伺服器" })).not.toBeInTheDocument();
  });

  it("gives the join details only when the backend sends them", async () => {
    (fetchRaceEvent as jest.Mock).mockResolvedValue(
      detail({
        status: "running",
        viewer: {
          entry: { carId: "mx5", skin: "xpa_red", assigned: false },
          canManage: false,
          profileId: null,
          partyRequired: false,
          welcomeTemplate: null,
          chatAdmin: null,
          join: {
            address: "ac.example.com",
            httpPort: 8081,
            password: "Abc123",
            link: "acmanager://race/online/join?ip=x",
          },
        },
      }),
    );
    render(await page());
    const join = screen.getByRole("region", { name: "加入伺服器" });
    expect(within(join).getByRole("link", { name: "用 Content Manager 加入" })).toHaveAttribute(
      "href",
      "acmanager://race/online/join?ip=x",
    );
    expect(within(join).getByText("Abc123")).toBeInTheDocument();
    expect(within(join).getByText(/handshake failed/)).toBeInTheDocument();
    expect(within(join).getByText(/報名時選的車/)).toBeInTheDocument();
  });

  it("tells timed-event drivers to pick a free car instead of a signed-up one", async () => {
    (fetchRaceEvent as jest.Mock).mockResolvedValue(
      detail({
        kind: "timed",
        status: "running",
        viewer: {
          entry: null,
          canManage: false,
          profileId: null,
          partyRequired: false,
          welcomeTemplate: null,
          chatAdmin: null,
          join: {
            address: "ac.example.com",
            httpPort: 8081,
            password: "Abc123",
            link: "acmanager://race/online/join?ip=x",
          },
        },
      }),
    );
    render(await page());
    const join = screen.getByRole("region", { name: "加入伺服器" });
    expect(within(join).getByText(/計時賽不用報名/)).toBeInTheDocument();
    expect(within(join).queryByText(/報名時選的車/)).not.toBeInTheDocument();
  });

  it("lists each session's results and who did not start, with no SteamIDs", async () => {
    (fetchRaceEvent as jest.Mock).mockResolvedValue(
      detail({
        status: "finished",
        results: [
          {
            sessionType: "RACE",
            index: 1,
            rows: [
              {
                rowId: "r1",
                position: 1,
                name: "小華",
                identity: identity("小華"),
                carName: "Mazda MX-5 Cup",
                laps: 12,
                totalTimeMs: 965432,
                bestLapMs: 80123,
                dsq: false,
                penalties: [],
              },
              {
                rowId: "r2",
                position: 2,
                name: "非會員車手",
                identity: identity("非會員車手", { kind: "nonmember" }),
                carName: "Mazda MX-5 Cup",
                laps: 11,
                totalTimeMs: 0,
                bestLapMs: null,
                dsq: false,
                penalties: [],
              },
            ],
          },
        ],
        didNotStart: [{ nickname: "阿明", identity: identity("阿明") }],
      }),
    );
    render(await page());
    const race = within(screen.getByRole("list", { name: "正賽成績" })).getAllByRole("listitem");
    expect(race[0]).toHaveTextContent("名次 1小華車種 Mazda MX-5 Cup・圈數 12・總時間 16:05.432・最快圈 1:20.123");
    expect(race[1]).toHaveTextContent("非會員車手");
    const didNotStart = within(screen.getByRole("list", { name: "未出賽" })).getAllByRole("listitem");
    expect(didNotStart.map((row) => row.textContent)).toEqual(["阿明"]);
    // Without a face the person outline keeps the face's place; no helmet anywhere.
    expect(didNotStart[0].querySelector("[data-driver-face] [data-face-fallback]")).not.toBeNull();
    expect(race[1].querySelector("[data-driver-face] [data-face-fallback]")).not.toBeNull();
    expect(document.querySelector("[data-helmet-icon]")).toBeNull();
  });

  it("gives a timed event one list of driver rows: best clean lap, every lap, a dash for only cut laps (spec 計時成績表)", async () => {
    const hua = {
      kind: "member" as const,
      nickname: "小華",
      faceUrl: "/api/avatar-thumbs/0123456789abcdef0123456789abcdef.webp",
      memberTitle: null,
      frame: null,
      cardRef: "c",
    };
    (fetchRaceEvent as jest.Mock).mockResolvedValue(
      detail({
        kind: "timed",
        status: "running",
        timedStandings: [
          { position: 1, name: "小華", carName: "URD Bayro GT3", bestLapMs: 139000, laps: 3, identity: hua },
          {
            position: 2,
            name: "阿明",
            carName: "URD Bayro GT3",
            bestLapMs: 139400,
            laps: 12,
            identity: identity("阿明"),
          },
          {
            position: null,
            name: "非會員車手",
            carName: "URD Bayro GT3",
            bestLapMs: null,
            laps: 2,
            identity: identity("非會員車手", { kind: "nonmember" }),
          },
        ],
      }),
    );
    render(await page());
    expect(screen.queryByRole("region", { name: "計時成績表" })).not.toBeInTheDocument();
    const list = screen.getByRole("list", { name: "計時成績" });
    removePlayerCards();
    expect(list.tagName).toBe("OL");
    const rows = within(list).getAllByRole("listitem");
    expect(rows.map((row) => row.textContent)).toEqual([
      "名次 1小華車種 URD Bayro GT3・最快圈 2:19.000・圈數 3",
      "名次 2阿明車種 URD Bayro GT3・最快圈 2:19.400・圈數 12",
      "名次 —非會員車手車種 URD Bayro GT3・最快圈 —沒有不切彎的圈・圈數 2",
    ]);
    expect(rows[0].querySelector("[data-driver-face] [data-face-thumb]")).not.toBeNull();
    expect(rows[2].querySelector("[data-driver-face] [data-face-fallback]")).not.toBeNull();
    expect(screen.queryByRole("list", { name: "練習成績" })).not.toBeInTheDocument();
  });

  it("frames a member's row and shows their title and face in the results and sign-ups (spec race-driver-display)", async () => {
    const looks = {
      identity: {
        kind: "member" as const,
        nickname: "阿明",
        faceUrl: "/api/avatar-thumbs/0123456789abcdef0123456789abcdef.webp",
        memberTitle: { template: "title.basic", params: { text: "銀河車神", textColor: "#ffffff" }, imageUrl: null },
        frame: {
          template: "frame.pulse",
          params: { mainColor: "#00e5ff", accentColor: "#ff3df0", speed: "slow" },
          imageUrl: null,
        },
        cardRef: "c",
      },
    };
    (fetchRaceEvent as jest.Mock).mockResolvedValue(
      detail({
        status: "finished",
        entries: [
          {
            id: "n1",
            nickname: "阿明",
            carId: "mx5",
            carName: "Mazda MX-5 Cup",
            skin: null,
            skinName: "自選",
            assigned: false,
            ...looks,
          },
        ],
        results: [
          {
            sessionType: "RACE",
            index: 1,
            rows: [
              {
                rowId: "r1",
                position: 2,
                name: "阿明",
                carName: "Mazda MX-5 Cup",
                laps: 12,
                totalTimeMs: 965432,
                bestLapMs: 80123,
                dsq: false,
                penalties: [],
                ...looks,
              },
            ],
          },
        ],
      }),
    );
    render(await page());
    for (const name of ["正賽成績", "報名名單"]) {
      const [row] = within(screen.getByRole("list", { name })).getAllByRole("listitem");
      expect(row).toHaveAttribute("data-frame", "frame.pulse");
      expect(row).toHaveTextContent("稱號：銀河車神");
      // The face wears the helmet (composed by the backend); no helmet place or button of its own.
      expect(row.querySelector("[data-driver-face] [data-face-thumb]")).not.toBeNull();
      expect(row.querySelector("[data-helmet-icon]")).toBeNull();
    }
    expect(screen.queryByRole("button", { name: /的頭盔$/ })).not.toBeInTheDocument();
  });

  it("shows each penalty with its reason, and DSQ in place of the position", async () => {
    const line = {
      carName: "Mazda MX-5 Cup",
      laps: 12,
      totalTimeMs: 965432,
      bestLapMs: 80123,
    };
    (fetchRaceEvent as jest.Mock).mockResolvedValue(
      detail({
        status: "finished",
        results: [
          {
            sessionType: "RACE",
            index: 1,
            rows: [
              {
                ...line,
                rowId: "r1",
                position: 1,
                name: "小華",
                identity: identity("小華"),
                dsq: false,
                penalties: [
                  { id: "x1", kind: "time", seconds: 5, points: null, reason: "第 3 圈切彎", label: "+5 秒" },
                ],
              },
              {
                ...line,
                rowId: "r2",
                position: 2,
                name: "阿明",
                identity: identity("阿明"),
                dsq: true,
                penalties: [{ id: "x2", kind: "dsq", seconds: null, points: null, reason: "危險駕駛", label: "DSQ" }],
              },
            ],
          },
        ],
      }),
    );
    render(await page());
    // Direct children: each row's penalties are a nested list.
    const rows = Array.from(screen.getByRole("list", { name: "正賽成績" }).children);
    expect(rows[0]).toHaveTextContent("判罰：+5 秒：第 3 圈切彎");
    expect(rows[1].querySelector("[data-driver-place]")).toHaveTextContent("名次 DSQ");
    expect(rows[1]).toHaveTextContent("DSQ：危險駕駛");
  });

  it("marks a mock race beside the status and lets the host switch it in the settings", async () => {
    (fetchRaceEvent as jest.Mock).mockResolvedValue(
      detail({
        mock: true,
        status: "registering",
        viewer: {
          entry: null,
          canManage: true,
          profileId: "p1",
          join: null,
          partyRequired: false,
          welcomeTemplate: null,
          chatAdmin: null,
        },
      }),
    );
    (fetchRaceEventOptions as jest.Mock).mockResolvedValue({ status: "denied" });
    const { container } = render(await page());
    const status = container.querySelector("[data-event-status]") as HTMLElement;
    expect(within(status).getByText("模擬賽")).toBeInTheDocument();
    expect(container.querySelector("[data-mock-note]")).toHaveTextContent("不給出賽點數");
    expect(screen.getByText(/^模擬賽・/)).toBeInTheDocument();
    const manage = screen.getByRole("region", { name: "管理" });
    expect(within(manage).getByRole("checkbox", { name: "模擬賽" })).toBeChecked();
  });

  it("lets the host rename in the settings before the start (spec race-events 修改賽事名稱)", async () => {
    (fetchRaceEvent as jest.Mock).mockResolvedValue(
      detail({
        kind: "timed",
        status: "scheduled",
        viewer: {
          entry: null,
          canManage: true,
          profileId: "p1",
          join: null,
          partyRequired: false,
          welcomeTemplate: null,
          chatAdmin: null,
        },
      }),
    );
    (fetchRaceEventOptions as jest.Mock).mockResolvedValue({ status: "denied" });
    const { container } = render(await page());
    const settings = container.querySelector("[data-manage-settings]") as HTMLElement;
    expect(within(settings).getByRole("textbox", { name: /賽事名稱/ })).toHaveValue("週五 GT3");
    expect(within(settings).queryByText(/下次開服才會換/)).not.toBeInTheDocument();
  });

  it("offers the host's steps by status", async () => {
    (fetchRaceEvent as jest.Mock).mockResolvedValue(
      detail({
        status: "locked",
        viewer: {
          entry: null,
          canManage: true,
          profileId: "p1",
          join: null,
          partyRequired: false,
          welcomeTemplate: null,
          chatAdmin: null,
        },
      }),
    );
    (fetchRaceEventOptions as jest.Mock).mockResolvedValue({
      status: "ok",
      data: {
        profiles: [
          { id: "p1", name: "單場短賽", visibility: "shared", trackName: "Spa", timeAttack: false },
          { id: "p2", name: "夜場", visibility: "private", trackName: "Spa", timeAttack: false },
          { id: "p3", name: "計時", visibility: "shared", trackName: "Spa", timeAttack: true },
        ],
        servers: [],
        parties: [
          { id: "night", title: "11/8 賽車夜", startDate: "2026-11-08" },
          { id: "later", title: "11/22 賽車夜", startDate: "" },
        ],
        welcomeTemplates: [{ id: "winter", name: "冬季盃", lines: ["冬季盃第 3 站"] }],
        defaultWelcomeTemplateId: null,
      },
    });
    render(await page());
    const manage = screen.getByRole("region", { name: "管理" });
    expect(within(manage).getByRole("button", { name: "開服" })).toBeInTheDocument();
    expect(within(manage).getByRole("button", { name: "解除鎖定" })).toBeInTheDocument();
    // Rules are changed on their own page (spec race-events「開服前修改規則」).
    expect(within(manage).getByRole("link", { name: "修改規則" })).toHaveAttribute(
      "href",
      "/games/assetto-corsa/events/e1/rules",
    );
    const party = within(manage).getByRole("combobox", { name: /所屬派對/ });
    expect(party).toHaveValue("");
    expect(within(party).getByRole("option", { name: "11/22 賽車夜（日期待定）" })).toBeInTheDocument();
    expect(within(manage).getByRole("button", { name: "更改所屬派對" })).toBeInTheDocument();
    const welcome = within(manage).getByRole("combobox", { name: "歡迎訊息" });
    expect(welcome).toHaveValue("");
    expect(within(welcome).getByRole("option", { name: "冬季盃" })).toBeInTheDocument();
    fireEvent.change(welcome, { target: { value: "winter" } });
    expect(within(manage).getByRole("list", { name: "歡迎訊息預覽" })).toHaveTextContent("冬季盃第 3 站");
    expect(within(manage).getByRole("button", { name: "更改歡迎訊息" })).toBeInTheDocument();
  });

  describe("chat admins (spec race-server-chat)", () => {
    const guide: ChatAdminView["guide"] = {
      commands: [
        { command: "/kmr login <密碼>", description: "進入伺服器後先登入", label: "登入指令", target: "login" },
        {
          command: "/kmr player_give_drive_through <格位號碼>|1",
          description: "判一次進站通過",
          label: "進站通過",
          target: "driver",
        },
        {
          command: "/kmr virtual_safety_car_deploy 60",
          description: "出安全車",
          label: "虛擬安全車",
          target: "everyone",
        },
        { command: "/kmr admin_say <文字>", description: "說話", label: "說話", target: "typed" },
      ],
      notes: ["那是遊戲伺服器的回應，不代表失敗。"],
    };
    const chat = (extra: object = {}) => ({
      password: "Secret234567",
      note: null,
      slots: [
        { slot: 0, nickname: "阿明" },
        { slot: 1, nickname: "小華" },
      ],
      slotsNote: null,
      guide,
      ...extra,
    });
    const open = async (status: RaceEventDetail["status"], viewer: Partial<RaceEventDetail["viewer"]>) => {
      const base = detail({ status });
      (fetchRaceEvent as jest.Mock).mockResolvedValue({ ...base, viewer: { ...base.viewer, ...viewer } });
      (fetchRaceEventOptions as jest.Mock).mockResolvedValue({ status: "denied" });
      render(await page());
    };

    it("tells the host how it works before the start, inside 管理", async () => {
      const note = "密碼在開服後顯示，每次開服都會換一組。";
      await open("registering", { canManage: true, chatAdmin: chat({ password: null, slots: null, note }) });
      // Folded in 管理 (spec race-events 準備階段的管理區), opened by its summary.
      const fold = screen.getByRole("region", { name: "管理" }).querySelector("[data-manage-chat]") as HTMLElement;
      expect(fold.tagName).toBe("DETAILS");
      expect(fold).not.toHaveAttribute("open");
      expect(within(fold).getByText("聊天室管理員", { selector: "summary" })).toBeInTheDocument();
      const region = within(fold);
      expect(region.getByRole("note")).toHaveTextContent(note);
      expect(region.getByText("/kmr login <密碼>")).toBeInTheDocument();
      expect(region.getByText("那是遊戲伺服器的回應，不代表失敗。")).toBeInTheDocument();
      expect(region.queryByText("聊天室密碼")).not.toBeInTheDocument();
    });

    it("gives a fixed chat admin the password and every slot number while running", async () => {
      await open("running", { chatAdmin: chat() });
      expect(screen.queryByRole("region", { name: "管理" })).not.toBeInTheDocument();
      const region = screen.getByRole("region", { name: "聊天室管理員" });
      expect(within(region).getByText("Secret234567")).toBeInTheDocument();
      const slots = within(region).getByRole("list", { name: "格位號碼" });
      expect(
        within(slots)
          .getAllByRole("listitem")
          .map((item) => item.firstElementChild?.textContent),
      ).toEqual(["0：阿明", "1：小華"]);
    });

    it("copies ready commands: the password and each driver's slot filled in", async () => {
      const writeText = jest.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
      await open("running", { canManage: true, chatAdmin: chat() });
      const region = within(screen.getByRole("region", { name: "聊天室管理員" }));
      for (const [name, command] of [
        ["複製登入指令", "/kmr login Secret234567"],
        [/^複製進站通過.*小華/, "/kmr player_give_drive_through 1|1"],
        ["複製虛擬安全車", "/kmr virtual_safety_car_deploy 60"],
      ]) {
        await act(async () => void fireEvent.click(region.getByRole("button", { name })));
        expect(writeText).toHaveBeenLastCalledWith(command);
      }
      // What needs typing has no button; it is in the folded list.
      expect(region.queryByRole("button", { name: /說話/ })).not.toBeInTheDocument();
      expect(region.getByText("所有指令").closest("details")).not.toHaveAttribute("open");
      Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
    });

    it("keeps ending the event apart, behind a confirmation", async () => {
      await open("running", { canManage: true, chatAdmin: chat() });
      const control = within(screen.getByRole("region", { name: "賽事控制" }));
      expect(control.getByRole("button", { name: "中止賽事" })).toHaveAttribute("popovertarget", "event-abort-dialog");
      const dialog = document.getElementById("event-abort-dialog") as HTMLElement;
      expect(dialog).toHaveTextContent("伺服器會立刻關閉");
      expect(within(dialog).getByText("確認中止")).toHaveAttribute("type", "submit");
      expect(control.queryByText("提早結束")).not.toBeInTheDocument();
    });

    it("keeps the name form under the controls while running (spec race-events 修改賽事名稱)", async () => {
      await open("running", { canManage: true, chatAdmin: chat() });
      const control = within(screen.getByRole("region", { name: "賽事控制" }));
      expect(control.getByRole("textbox", { name: /賽事名稱/ })).toHaveAccessibleDescription(/下次開服才會換/);
    });

    it("says a timed event has no fixed slots", async () => {
      await open("running", { chatAdmin: chat({ slots: null, slotsNote: "計時賽沒有固定的格位號碼。" }) });
      expect(screen.getByText("計時賽沒有固定的格位號碼。")).toBeInTheDocument();
    });

    it("shows a host without Steam what to do, and other drivers nothing", async () => {
      const note = "你還沒有綁定 Steam 帳號，要先綁定並重新開服才能登入。";
      await open("running", { canManage: true, chatAdmin: chat({ password: null, slots: null, note }) });
      expect(screen.getByText(note)).toBeInTheDocument();
      cleanup();
      await open("running", {});
      expect(screen.queryByRole("region", { name: "聊天室管理員" })).not.toBeInTheDocument();
    });
  });

  it("hides the reapply form once the server starts", async () => {
    (fetchRaceEvent as jest.Mock).mockResolvedValue(
      detail({
        status: "running",
        viewer: {
          entry: null,
          canManage: true,
          profileId: "p1",
          join: null,
          partyRequired: false,
          welcomeTemplate: null,
          chatAdmin: null,
        },
      }),
    );
    render(await page());
    expect(screen.queryByRole("link", { name: "修改規則" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "更改所屬派對" })).not.toBeInTheDocument();
    expect(fetchRaceEventOptions).not.toHaveBeenCalled();
  });

  it("links its championship round", async () => {
    (fetchRaceEvent as jest.Mock).mockResolvedValue(
      detail({ championship: { id: "c1", title: "2026 冬季 GT3 盃", round: 2 } }),
    );
    render(await page());
    expect(screen.getByRole("link", { name: "2026 冬季 GT3 盃・第 2 站" })).toHaveAttribute(
      "href",
      "/games/assetto-corsa/championships/c1",
    );
  });

  it("links its party, and sends a member not on it to sign up there first", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue({});
    (fetchRaceEvent as jest.Mock).mockResolvedValue(
      detail({
        party: { id: "night", title: "11/8 賽車夜" },
        viewer: {
          entry: null,
          canManage: false,
          profileId: null,
          join: null,
          partyRequired: true,
          welcomeTemplate: null,
          chatAdmin: null,
        },
      }),
    );
    render(await page());
    expect(screen.getAllByRole("link", { name: "11/8 賽車夜" })[0]).toHaveAttribute("href", "/party/night");
    const note = screen.getByRole("note");
    expect(note).toHaveTextContent("請先報名派對，才能報名這場賽事");
    expect(within(note).getByRole("link", { name: "報名派對" })).toHaveAttribute("href", "/party/night");
    expect(screen.queryByRole("button", { name: /報名/ })).not.toBeInTheDocument();
  });

  it("tells a member not on the party how to see a running timed event's join details", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue({});
    (fetchRaceEvent as jest.Mock).mockResolvedValue(
      detail({
        kind: "timed",
        status: "running",
        party: { id: "night", title: "11/8 賽車夜" },
        viewer: {
          entry: null,
          canManage: false,
          profileId: null,
          join: null,
          partyRequired: true,
          welcomeTemplate: null,
          chatAdmin: null,
        },
      }),
    );
    render(await page());
    expect(screen.getByRole("note")).toHaveTextContent("請先報名派對，才能看到加入伺服器的方式");
  });

  it("links the track's lap board when the track is listed", async () => {
    (fetchRaceEvent as jest.Mock).mockResolvedValue(detail({ trackId: "vl" }));
    render(await page());
    expect(screen.getByRole("link", { name: "本賽道計時排行" })).toHaveAttribute(
      "href",
      "/games/assetto-corsa/tracks/vl",
    );
  });

  it("marks assigned sign-ups as 主辦指定 for everyone (spec race-events 名單標示主辦指定)", async () => {
    (fetchRaceEvent as jest.Mock).mockResolvedValue(detail());
    (fetchMemberProfile as jest.Mock).mockResolvedValue(null);
    const { container } = render(await page());
    const list = screen.getByRole("list", { name: "報名名單" });
    expect(within(list).getAllByText("主辦指定")).toHaveLength(1);
    expect(container.querySelectorAll("[data-assigned]")).toHaveLength(1);
  });

  it("tells an assigned driver the host picked their car, leaving only 取消報名", async () => {
    (fetchRaceEvent as jest.Mock).mockResolvedValue(
      detail({
        viewer: {
          entry: { carId: "mx5", skin: "xpa_black", assigned: true },
          canManage: false,
          profileId: null,
          join: null,
          partyRequired: false,
          welcomeTemplate: null,
          chatAdmin: null,
        },
      }),
    );
    (fetchMemberProfile as jest.Mock).mockResolvedValue({ nickname: "小華" });
    render(await page());
    expect(screen.getByRole("note")).toHaveTextContent("你的車由主辦指定");
    expect(screen.queryByText(/目前的選擇/)).toBeNull();
    expect(screen.getByRole("button", { name: "取消報名" })).toBeInTheDocument();
  });

  const hostViewer = {
    entry: null,
    canManage: true,
    profileId: "p1",
    join: null,
    partyRequired: false,
    welcomeTemplate: null,
    chatAdmin: null,
  };
  const entriesList = () => screen.getByRole("list", { name: "報名名單" });
  const entriesRegion = () => screen.getByRole("region", { name: "報名名單" });

  it("gives the host 指定車／改車, 解除指定 and 代報名 on the sign-up list, outside the player frames", async () => {
    (fetchRaceEvent as jest.Mock).mockResolvedValue(detail({ viewer: hostViewer }));
    (fetchMemberProfile as jest.Mock).mockResolvedValue({ nickname: "阿明" });
    render(await page());
    const [ming, hua] = within(entriesList()).getAllByRole("listitem");
    const assignMing = within(ming).getByRole("button", { name: /^指定車\s?：阿明$/ });
    expect(ming.querySelector("[data-frame]")).toBeNull();
    expect(ming.querySelector("[data-driver-actions]")).toContainElement(assignMing);
    // 小華's car was assigned: 改車 and 解除指定.
    expect(within(hua).getByRole("button", { name: /^改車\s?：小華$/ })).toBeInTheDocument();
    expect(within(hua).getByRole("button", { name: /^解除指定\s?：小華$/ })).toBeInTheDocument();
    expect(within(ming).queryByRole("button", { name: /解除指定/ })).toBeNull();
    // The dialog holds one select of car・skin, preset and grouped by car.
    const dialog = document.getElementById(assignMing.getAttribute("popovertarget")!)!;
    const select = within(dialog).getByRole("combobox", { name: "車與車漆", hidden: true });
    expect(select).toHaveValue("mx5|xpa_red");
    expect(select.querySelector("optgroup")).toHaveAttribute("label", "Mazda MX-5 Cup");
    // 代報名 beside the heading, its dialog with the member number.
    const [add] = within(entriesRegion()).getAllByRole("button", { name: "代報名" });
    const addDialog = document.getElementById(add.getAttribute("popovertarget")!)!;
    expect(within(addDialog).getByRole("textbox", { name: /會員編號/, hidden: true })).toBeRequired();
    // 管理 lists no drivers any more.
    const manage = screen.getByRole("region", { name: "管理" });
    expect(within(manage).queryByRole("combobox", { name: "車與車漆", hidden: true })).toBeNull();
    expect(within(manage).queryByRole("button", { name: /指定車|改車|代報名/ })).toBeNull();
    const ids = [...document.querySelectorAll("[id]")].map((element) => element.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives other viewers no list actions", async () => {
    (fetchRaceEvent as jest.Mock).mockResolvedValue(detail());
    (fetchMemberProfile as jest.Mock).mockResolvedValue({ nickname: "小美" });
    const member = render(await page());
    expect(within(entriesList()).queryByRole("button", { name: /指定車|改車|解除指定/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "代報名" })).toBeNull();
    expect(document.querySelector("[data-driver-actions]")).toBeNull();
    member.unmount();
    (fetchMemberProfile as jest.Mock).mockResolvedValue(null);
    render(await page());
    expect(screen.queryByRole("button", { name: /指定車|改車|代報名/ })).toBeNull();
  });

  it("has no list actions once the server starts", async () => {
    (fetchRaceEvent as jest.Mock).mockResolvedValue(detail({ status: "running", viewer: hostViewer }));
    render(await page());
    expect(screen.queryByRole("button", { name: /指定車|改車|解除指定|代報名/ })).toBeNull();
  });

  describe("prepare-phase management (spec race-events 準備階段的管理區)", () => {
    const options = {
      status: "ok",
      data: {
        profiles: [{ id: "p1", name: "單場短賽", visibility: "shared", trackName: "Spa", timeAttack: false }],
        servers: [],
        parties: [],
        welcomeTemplates: [],
        defaultWelcomeTemplateId: null,
      },
    };

    it("puts the flow first, the settings folded, and 開服 behind a confirmation", async () => {
      (fetchRaceEvent as jest.Mock).mockResolvedValue(detail({ status: "locked", viewer: hostViewer }));
      (fetchRaceEventOptions as jest.Mock).mockResolvedValue(options);
      render(await page());
      const manage = screen.getByRole("region", { name: "管理" });
      const flow = within(manage).getByRole("region", { name: "流程" });
      const start = within(flow).getByRole("button", { name: "開服" });
      expect(start).toHaveAttribute("type", "button");
      const dialog = document.getElementById(start.getAttribute("popovertarget")!)!;
      expect(dialog).toHaveTextContent("開服失敗時賽事會回到「名單已鎖定」");
      expect(within(dialog).getByRole("button", { name: "確認開服", hidden: true })).toHaveAttribute("type", "submit");
      expect(within(flow).getByRole("button", { name: "解除鎖定" })).toBeInTheDocument();
      const settings = manage.querySelector("[data-manage-settings]") as HTMLElement;
      expect(settings.tagName).toBe("DETAILS");
      expect(settings).not.toHaveAttribute("open");
      expect(within(settings).getByRole("link", { name: "修改規則" })).toBeInTheDocument();
      expect(within(settings).getByRole("button", { name: "更改所屬派對" })).toBeInTheDocument();
      expect(within(settings).getByRole("button", { name: "更改歡迎訊息" })).toBeInTheDocument();
    });

    it("keeps the live panel as it was", async () => {
      (fetchRaceEvent as jest.Mock).mockResolvedValue(detail({ status: "running", viewer: hostViewer }));
      const { container } = render(await page());
      expect(container.querySelector("[data-live-manage]")).not.toBeNull();
      expect(container.querySelector("[data-prepare-manage]")).toBeNull();
      expect(container.querySelector("[data-host-next-step]")).toBeNull();
    });
  });

  describe("the host's next step under the title", () => {
    const nextStep = () => document.querySelector("[data-host-next-step]") as HTMLElement | null;

    it("is 鎖定名單 while registering", async () => {
      (fetchRaceEvent as jest.Mock).mockResolvedValue(detail({ viewer: hostViewer }));
      render(await page());
      const step = within(nextStep()!);
      expect(step.getByRole("button", { name: "鎖定名單" })).toHaveAttribute("type", "submit");
      expect(step.getByRole("link", { name: "前往管理" })).toHaveAttribute("href", "#event-manage");
      expect(document.getElementById("event-manage")).toHaveTextContent("管理");
    });

    it("is 開服 behind its own confirmation once locked", async () => {
      (fetchRaceEvent as jest.Mock).mockResolvedValue(detail({ status: "locked", viewer: hostViewer }));
      render(await page());
      const start = within(nextStep()!).getByRole("button", { name: "開服" });
      expect(start).toHaveAttribute("popovertarget", "header-event-start-dialog");
      expect(screen.getAllByRole("button", { name: "開服" })).toHaveLength(2);
      const ids = [...document.querySelectorAll("[id]")].map((element) => element.id);
      expect(new Set(ids).size).toBe(ids.length);
    });

    it("is only 前往管理 for a timed event waiting for its start", async () => {
      (fetchRaceEvent as jest.Mock).mockResolvedValue(
        detail({
          kind: "timed",
          status: "scheduled",
          startsAt: "2099-01-01T12:00:00.000Z",
          endsAt: "2099-01-01T14:00:00.000Z",
          viewer: hostViewer,
        }),
      );
      render(await page());
      expect(within(nextStep()!).queryByRole("button")).toBeNull();
      expect(within(nextStep()!).getByRole("link", { name: "前往管理" })).toBeInTheDocument();
    });

    it("is not there for other viewers", async () => {
      (fetchRaceEvent as jest.Mock).mockResolvedValue(detail({ status: "locked" }));
      (fetchMemberProfile as jest.Mock).mockResolvedValue({ nickname: "小美" });
      render(await page());
      expect(nextStep()).toBeNull();
      expect(screen.queryByRole("button", { name: "開服" })).toBeNull();
    });
  });

  describe("by phase", () => {
    const sectionNamed = (name: string) => screen.getByRole("region", { name });
    const before = (a: HTMLElement, b: HTMLElement) =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    const sessionRows = (sessionType: "PRACTICE" | "QUALIFY" | "RACE") => ({
      sessionType,
      index: 1,
      rows: [
        {
          rowId: `${sessionType}-1`,
          position: 1,
          name: "小華",
          identity: identity("小華"),
          carName: "Mazda MX-5 Cup",
          laps: 3,
          totalTimeMs: 240000,
          bestLapMs: 80000,
          dsq: false,
          penalties: [],
        },
      ],
    });

    it("leads with the sign-ups while registering, with the status badge and the next step", async () => {
      (fetchRaceEvent as jest.Mock).mockResolvedValue(detail());
      (fetchMemberProfile as jest.Mock).mockResolvedValue({ nickname: "小美" });
      render(await page());
      expect(document.querySelector("[data-event-status] [data-status]")).toHaveTextContent("報名中");
      expect(screen.getByText("報名中，主辦鎖定名單後開服")).toBeInTheDocument();
      expect(before(sectionNamed("報名名單"), sectionNamed("準備清單"))).toBe(true);
      expect(before(sectionNamed("準備清單"), sectionNamed("規則"))).toBe(true);
    });

    it("leads with joining while running, then the results so far", async () => {
      (fetchRaceEvent as jest.Mock).mockResolvedValue(
        detail({
          status: "running",
          results: [sessionRows("QUALIFY")],
          viewer: {
            entry: { carId: "mx5", skin: "xpa_red", assigned: false },
            canManage: true,
            profileId: null,
            partyRequired: false,
            welcomeTemplate: null,
            chatAdmin: null,
            join: { address: "ac.example.com", httpPort: 8081, password: "x", link: "acmanager://x" },
          },
        }),
      );
      render(await page());
      expect(document.querySelector("[data-live-dot]")).not.toBeNull();
      const join = sectionNamed("加入伺服器");
      expect(before(join, sectionNamed("管理"))).toBe(true);
      expect(before(sectionNamed("管理"), sectionNamed("準備清單"))).toBe(true);
      expect(before(sectionNamed("準備清單"), sectionNamed("成績"))).toBe(true);
      expect(before(sectionNamed("成績"), sectionNamed("規則"))).toBe(true);
    });

    const live = {
      stale: false,
      waiting: false,
      session: { type: "RACE" as const, label: "正賽・第 8 / 12 圈" },
      standings: [],
      map: { viewBox: [1000, 600] as [number, number], outline: null, cars: [] },
    };

    it("puts 即時賽況 after joining and before the host's area (spec race-live-timing)", async () => {
      (fetchRaceEvent as jest.Mock).mockResolvedValue(
        detail({
          status: "running",
          live,
          viewer: {
            entry: null,
            canManage: true,
            profileId: null,
            partyRequired: false,
            welcomeTemplate: null,
            chatAdmin: null,
            join: { address: "ac.example.com", httpPort: 8081, password: "x", link: "acmanager://x" },
          },
        }),
      );
      render(await page());
      expect(before(sectionNamed("加入伺服器"), sectionNamed("即時賽況"))).toBe(true);
      expect(before(sectionNamed("即時賽況"), sectionNamed("管理"))).toBe(true);
    });

    it("shows 即時賽況 first to someone who cannot join, and only the map for a timed event", async () => {
      (fetchRaceEvent as jest.Mock).mockResolvedValue(
        detail({ status: "running", kind: "timed", live: { ...live, standings: null } }),
      );
      render(await page());
      const section = sectionNamed("即時賽況");
      expect(section).toBeInTheDocument();
      expect(within(section).queryByRole("list", { name: "即時排行" })).toBeNull();
      expect(before(section, sectionNamed("準備清單"))).toBe(true);
    });

    it("has no 即時賽況 once the event is over", async () => {
      (fetchRaceEvent as jest.Mock).mockResolvedValue(
        detail({ status: "finished", finishedAt: "2026-11-20T14:00:00.000Z", downloads: null, live: null }),
      );
      render(await page());
      expect(screen.queryByRole("region", { name: "即時賽況" })).toBeNull();
    });

    it("leads with the results once finished, races first, the rules folded away", async () => {
      (fetchRaceEvent as jest.Mock).mockResolvedValue(
        detail({
          status: "finished",
          finishedAt: "2026-11-20T14:00:00.000Z",
          results: [sessionRows("PRACTICE"), sessionRows("QUALIFY"), sessionRows("RACE")],
          downloads: null,
        }),
      );
      render(await page());
      expect(screen.getByText("11/20 完賽")).toBeInTheDocument();
      expect(screen.queryByRole("region", { name: "準備清單" })).toBeNull();
      const sessions = screen.getAllByRole("list").map((list) => list.getAttribute("aria-label"));
      expect(sessions.filter((name) => name?.endsWith("成績"))).toEqual(["正賽成績", "排位成績", "練習成績"]);
      const folded = document.querySelector("details[data-folded-details]")!;
      expect(folded).not.toHaveAttribute("open");
      expect(folded).toContainElement(sectionNamed("規則"));
      expect(folded).toContainElement(sectionNamed("報名名單"));
      expect(before(sectionNamed("成績"), folded as HTMLElement)).toBe(true);
    });

    it("keeps wide tables in their own sideways scroller, and the rule groups one column on phones", async () => {
      (fetchRaceEvent as jest.Mock).mockResolvedValue(detail({ status: "finished", results: [sessionRows("RACE")] }));
      render(await page());
      for (const table of screen.getAllByRole("table")) {
        expect(table.parentElement).toHaveClass("relative", "overflow-x-auto");
      }
      const grid = document.querySelector("[data-rule-group]")!.parentElement!;
      expect(grid).toHaveClass("grid", "md:grid-cols-2", "xl:grid-cols-4");
      expect(grid.className).not.toMatch(/(^| )grid-cols-/);
    });

    it("shows a timed event's opening times before its start", async () => {
      (fetchRaceEvent as jest.Mock).mockResolvedValue(
        detail({
          kind: "timed",
          status: "scheduled",
          startsAt: "2026-11-20T12:30:00.000Z",
          endsAt: "2026-11-20T13:30:00.000Z",
        }),
      );
      render(await page());
      expect(screen.getByText("11/20 20:30 自動開服，11/20 21:30 結束")).toBeInTheDocument();
      const schedule = sectionNamed("開放時間");
      expect(schedule).toHaveTextContent("2026/11/20 20:30 – 2026/11/20 21:30");
      expect(before(schedule, sectionNamed("規則"))).toBe(true);
      expect(screen.queryByRole("region", { name: "報名名單" })).not.toBeInTheDocument();
    });
  });

  it("is a real 404 for an unknown event", async () => {
    (fetchRaceEvent as jest.Mock).mockResolvedValue(null);
    await expect(page()).rejects.toBe(NOT_FOUND);
  });
});

describe("formatting", () => {
  it("prints lap times and Taiwan local times", () => {
    expect(lapTime(83766)).toBe("1:23.766");
    expect(lapTime(null)).toBe("—");
    expect(toTaipeiLocal("2026-11-20T13:30:00.000Z")).toBe("2026-11-20T21:30");
  });
});

describe("/games/assetto-corsa/events/[id] link preview (spec link-previews)", () => {
  const metadataOf = () => raceEventMetadata({ params: Promise.resolve({ id: "e1" }) });

  it("names the event and describes it with code, track and start, under the track's photo", async () => {
    (fetchRaceEvent as jest.Mock).mockResolvedValue(
      detail({ startsAt: "2026-12-12T12:00:00.000Z", trackImageUrl: "/media/images/vallelunga.jpg" }),
    );
    expect((await metadataOf()).openGraph).toMatchObject({
      title: "R12 週五 GT3 | XenoPhobiA",
      description: "R12・Vallelunga Club・2026/12/12 20:00",
      url: "/games/assetto-corsa/events/e1",
      images: [{ url: "http://localhost:3001/media/images/vallelunga.jpg", alt: "Vallelunga Club 賽道" }],
    });
  });

  it("uses the default card without a track photo", async () => {
    (fetchRaceEvent as jest.Mock).mockResolvedValue(detail({ trackImageUrl: null }));
    expect((await metadataOf()).openGraph?.images).toEqual([expect.objectContaining({ url: "/og/default" })]);
  });

  it("says so for an unknown event", async () => {
    (fetchRaceEvent as jest.Mock).mockResolvedValue(null);
    expect((await metadataOf()).title).toBe("找不到賽事");
  });
});

describe("本場已調整 (spec race-events 本場已調整的標示)", () => {
  const page = () => RaceEventPage({ params: Promise.resolve({ id: "e1" }) });
  const ruleValue = (label: string) =>
    screen.getAllByText(label, { selector: "dt" })[0].nextElementSibling!.textContent;

  it("names the profile, with the mark when the rules were changed for this event", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue(null);
    (fetchRaceEvent as jest.Mock).mockResolvedValue(detail({ profileName: "GT3 Sprint", rulesAdjusted: true }));
    const { unmount } = render(await page());
    expect(ruleValue("設定檔")).toBe("GT3 Sprint（本場已調整）");
    unmount();
    (fetchRaceEvent as jest.Mock).mockResolvedValue(detail({ profileName: "GT3 Sprint", rulesAdjusted: false }));
    render(await page());
    expect(ruleValue("設定檔")).toBe("GT3 Sprint");
  });

  it("names a template", async () => {
    (fetchMemberProfile as jest.Mock).mockResolvedValue(null);
    (fetchRaceEvent as jest.Mock).mockResolvedValue(
      detail({ profileName: "單場短賽", rulesAdjusted: true, rulesFromTemplate: "ac.short-race" }),
    );
    render(await page());
    expect(ruleValue("範本")).toBe("單場短賽（本場已調整）");
  });
});

describe("/games/assetto-corsa/events/[id]/rules (spec race-events 開服前修改規則)", () => {
  const rulesPage = (from?: string) =>
    RaceEventRulesPage({ params: Promise.resolve({ id: "e1" }), searchParams: Promise.resolve({ from }) });
  const eventRules = {
    eventId: "e1",
    code: "R12",
    title: "週五 GT3",
    editable: true,
    params: {
      ...shortRace,
      schemaVersion: 1,
      trackId: "spa",
      cars: [{ carId: "mx5", maxCount: 4, bop: null, skinIds: [] }],
    },
    source: { kind: "profile", id: "p1", name: "GT3 Sprint", version: 3, visibility: "shared" },
    profileName: "GT3 Sprint",
    rulesAdjusted: false,
    bopChanges: [
      {
        carId: "mx5",
        name: "Mazda MX-5 Cup",
        now: { ballastKg: 137, restrictor: 0 },
        after: { ballastKg: 150, restrictor: 0 },
      },
    ],
  };
  const night = {
    id: "p2",
    name: "GT3 Sprint 夜場",
    visibility: "shared",
    trackName: "Spa",
    timeAttack: false,
    preview: { rules: null, missing: { track: false, carCount: 0 } },
    params: {
      ...shortRace,
      schemaVersion: 1,
      trackId: "spa",
      cars: [{ carId: "bayro", maxCount: null, bop: null, skinIds: [] }],
    },
    version: 7,
  };
  const options = {
    status: "ok",
    data: {
      profiles: [night],
      servers: [],
      parties: [],
      welcomeTemplates: [],
      defaultWelcomeTemplateId: null,
      rulesOptions,
      templates: rulesOptions.templates,
      saveChoices: { update: "none", copyVisibilities: [], privateQuota: { used: 0, limit: 5 } },
    },
  };

  beforeEach(() => {
    (fetchRaceEventRules as jest.Mock).mockResolvedValue({ status: "ok", data: eventRules });
    (fetchRaceEventOptions as jest.Mock).mockResolvedValue(options);
  });

  it("starts from the event's rules, marks the BOP the table would change, and offers this host only 只用在這場", async () => {
    render(await rulesPage());
    expect(screen.getByRole("link", { name: /R12 週五 GT3/ })).toHaveAttribute(
      "href",
      "/games/assetto-corsa/events/e1",
    );
    expect(screen.getByRole("checkbox", { name: /Mazda MX-5 Cup/ })).toBeChecked();
    expect(document.querySelector("[data-bop-change]")).toHaveTextContent("目前 137 kg・0% → 送出後 150 kg・0%");
    expect(screen.getAllByRole("radio").map((radio) => (radio as HTMLInputElement).value)).toEqual(["event"]);
    const form = document.getElementById("profile-form") as HTMLFormElement;
    expect(new FormData(form).get("source")).toBe("profile:p1");
    expect(new FormData(form).get("sourceVersion")).toBe("3");
  });

  it("loads another profile over the rules through `?from=`", async () => {
    render(await rulesPage("profile:p2"));
    expect(screen.getByRole("combobox", { name: "改從設定檔帶入" })).toHaveValue("profile:p2");
    expect(screen.getByRole("checkbox", { name: /URD Bayro GT3/ })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: /Mazda MX-5 Cup/ })).not.toBeChecked();
    // The marks compare the event's snapshot, so they leave with its rules.
    expect(document.querySelector("[data-bop-change]")).toBeNull();
    const form = document.getElementById("profile-form") as HTMLFormElement;
    expect(new FormData(form).get("source")).toBe("profile:p2");
    expect(new FormData(form).get("sourceVersion")).toBe("7");
  });

  it("explains why someone else, or a started event, cannot change the rules", async () => {
    (fetchRaceEventRules as jest.Mock).mockResolvedValue({ status: "denied" });
    const { unmount } = render(await rulesPage());
    expect(screen.getByRole("note")).toHaveTextContent("只有這場賽事的開場者可以修改規則");
    expect(document.getElementById("profile-form")).toBeNull();
    unmount();
    (fetchRaceEventRules as jest.Mock).mockResolvedValue({ status: "ok", data: { ...eventRules, editable: false } });
    render(await rulesPage());
    expect(screen.getByRole("note")).toHaveTextContent("伺服器已經開啟或賽事已結束");
    expect(within(screen.getByRole("note")).getByRole("link", { name: "回到賽事頁" })).toBeInTheDocument();
  });
});
