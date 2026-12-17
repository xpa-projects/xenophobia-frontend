import type { RaceEventDetail, RaceEventStatus } from "@/types/race-event";
import {
  bookingText,
  entryChoiceOf,
  entryCards,
  entryLabel,
  eventPhase,
  keepsRefreshing,
  nextStepText,
  orderSessions,
  parseEntryChoice,
  ruleGroups,
  skinCell,
  eventPreviewText,
} from "./race-event";

const rules: RaceEventDetail["rules"] = {
  params: {
    schemaVersion: 1,
    trackId: "vl",
    cars: [],
    sessions: { practice: null, qualify: { minutes: 15 }, race: { laps: 12, minutes: null }, secondRace: null },
    assists: { abs: "factory", tc: "off", stability: false, autoClutch: true, tyreBlankets: true },
    damagePercent: 50,
    tyreWearPercent: 100,
    fuelPercent: 100,
    grip: "fast",
    weather: [{ graphics: "3_clear", ambientC: 22 }],
    timeOfDay: "14:00",
    timeMultiplier: 1,
    raceOverTimeSeconds: 120,
    resultScreenSeconds: 60,
    startRule: "drivethrough",
    allowedTyresOut: 2,
    penalties: { items: [], kick: true, massAccidentVsc: false, money: false },
    points: { table: [25, 18, 15], poleBonus: 1 },
  },
  track: { folder: "ks_vallelunga", layout: "club_circuit", name: "Vallelunga Club" },
  cars: [],
  labels: {
    abs: "依車種原廠",
    tc: "禁用",
    grip: "Fast（一開始就很抓地）",
    startRule: "進站通過",
    weathers: ["晴朗"],
    penalties: [{ label: "自動判罰", value: "由管理員賽後判罰" }],
  },
};

describe("ruleGroups", () => {
  it("puts every rule in one of four groups, in reading order", () => {
    const groups = ruleGroups(rules, "單場短賽");
    expect(groups.map((group) => [group.title, group.rows.map((row) => row.label)])).toEqual([
      ["賽程", ["賽道", "節次", "遊戲時間", "起步規則"]],
      ["輔助", ["ABS", "循跡控制", "車身穩定", "自動離合", "輪胎預熱"]],
      ["賽道條件", ["抓地力", "天氣", "損壞", "輪胎耗損", "油耗"]],
      ["計分與判罰", ["積分", "自動判罰", "金錢系統", "可出界輪數", "設定檔"]],
    ]);
    const value = (label: string) => groups.flatMap((group) => group.rows).find((row) => row.label === label)?.value;
    expect(value("節次")).toBe("排位 15 分鐘・正賽 12 圈");
    expect(value("天氣")).toBe("晴朗 22°C");
    expect(value("積分")).toBe("25, 18, 15（桿位 +1）");
    expect(value("自動判罰")).toBe("由管理員賽後判罰");
    expect(value("金錢系統")).toBe("關閉");
    expect(value("設定檔")).toBe("單場短賽");
  });

  it("says when nothing is scored", () => {
    const value = ruleGroups({ ...rules, params: { ...rules.params, points: null } }, "x")[3].rows[0].value;
    expect(value).toBe("不計分");
  });
});

describe("keepsRefreshing", () => {
  it("refreshes until the event is over, so a lock or a start from elsewhere shows up", () => {
    for (const status of ["registering", "locked", "scheduled", "starting", "running"] as const) {
      expect(keepsRefreshing(status)).toBe(true);
    }
    for (const status of ["finished", "aborted", "not_held"] as const) expect(keepsRefreshing(status)).toBe(false);
  });
});

describe("eventPhase", () => {
  it.each<[RaceEventStatus, string]>([
    ["registering", "prepare"],
    ["locked", "prepare"],
    ["scheduled", "prepare"],
    ["starting", "live"],
    ["running", "live"],
    ["finished", "over"],
    ["not_held", "over"],
    ["aborted", "over"],
  ])("%s is %s", (status, phase) => expect(eventPhase(status)).toBe(phase));
});

describe("nextStepText", () => {
  const event = { kind: "race" as const, startsAt: null, endsAt: null, finishedAt: null };
  it("words each status with its times in Taiwan time", () => {
    expect(nextStepText({ ...event, status: "registering" })).toBe("報名中，主辦鎖定名單後開服");
    expect(nextStepText({ ...event, status: "locked" })).toBe("名單已鎖定，等主辦開服");
    expect(
      nextStepText({
        ...event,
        kind: "timed",
        status: "scheduled",
        startsAt: "2026-11-20T12:30:00.000Z",
        endsAt: "2026-11-20T13:30:00.000Z",
      }),
    ).toBe("11/20 20:30 自動開服，11/20 21:30 結束");
    expect(nextStepText({ ...event, status: "running" })).toBe("比賽進行中");
    expect(nextStepText({ ...event, kind: "timed", status: "running", endsAt: "2026-11-20T13:30:00.000Z" })).toBe(
      "11/20 21:30 結束",
    );
    expect(nextStepText({ ...event, status: "finished", finishedAt: "2026-11-20T16:30:00.000Z" })).toBe("11/21 完賽");
    expect(nextStepText({ ...event, status: "not_held" })).toBe("沒有收到成績");
  });
});

describe("orderSessions", () => {
  it("puts races first, then qualifying and practice, each by index", () => {
    const sessions = [
      { sessionType: "PRACTICE", index: 1 },
      { sessionType: "RACE", index: 2 },
      { sessionType: "QUALIFY", index: 1 },
      { sessionType: "RACE", index: 1 },
    ];
    expect(orderSessions(sessions).map((s) => `${s.sessionType}${s.index}`)).toEqual([
      "RACE1",
      "RACE2",
      "QUALIFY1",
      "PRACTICE1",
    ]);
  });
});

describe("skins at sign-up", () => {
  const red = { folder: "xpa_red", name: "XPA 紅", imageUrl: "/media/images/red.jpg" };
  const black = { folder: "xpa_black", name: "XPA 黑", imageUrl: null };
  const base = { pictureUrl: null, taken: 0, full: false };
  const cars = [
    {
      ...base,
      carId: "gt3",
      name: "GT3",
      maxCount: 4,
      taken: 4,
      full: true,
      skins: [red, black],
      skinsRestricted: true,
    },
    { ...base, carId: "mx5", name: "MX-5", maxCount: null, taken: 1, skins: [red], skinsRestricted: false },
    {
      ...base,
      carId: "bmw",
      name: "BMW",
      maxCount: null,
      skins: [],
      skinsRestricted: false,
      pictureUrl: "/media/images/bmw.jpg",
    },
  ];
  const url = (path: string) => `https://api.example${path}`;

  it("offers only the allowed skins of a restricted car, 自選 first otherwise", () => {
    const cards = entryCards(cars, url);
    expect(cards.map((card) => card.options.map((option) => option.value))).toEqual([
      ["gt3|xpa_red", "gt3|xpa_black"],
      ["mx5|", "mx5|xpa_red"],
      ["bmw|"],
    ]);
    expect(cards[1].options.map((option) => option.label)).toEqual(["自選", "XPA 紅"]);
  });

  it("carries the backend's counts and full flag, and full picture addresses", () => {
    const [gt3, mx5, bmw] = entryCards(cars, url);
    expect(gt3).toMatchObject({ count: "4 / 4", full: true, pictureUrl: null });
    expect(gt3.options[0].imageUrl).toBe("https://api.example/media/images/red.jpg");
    expect(gt3.options[1].imageUrl).toBeNull();
    expect(mx5).toMatchObject({ count: "1 人", full: false });
    expect(mx5.options[0].imageUrl).toBeNull();
    expect(bmw.pictureUrl).toBe("https://api.example/media/images/bmw.jpg");
  });

  it("names a sign-up as 車名・車漆", () => {
    const cards = entryCards(cars, url);
    expect(entryLabel(cards, "gt3|xpa_black")).toBe("GT3・XPA 黑");
    expect(entryLabel(cards, "mx5|")).toBe("MX-5・自選");
    expect(entryLabel(cards, "gone|x")).toBeNull();
  });

  it("turns choices into the backend's fields and back", () => {
    expect(parseEntryChoice("gt3|xpa_red")).toEqual({ carId: "gt3", skin: "xpa_red" });
    expect(parseEntryChoice("bmw|")).toEqual({ carId: "bmw", skin: "" });
    expect(parseEntryChoice("bmw")).toEqual({ carId: "bmw", skin: "" });
    expect(entryChoiceOf({ carId: "mx5", skin: null })).toBe("mx5|");
  });

  it("says 不限 for a car that allows any skin", () => {
    expect(skinCell({ ...cars[0], bop: null })).toBe("XPA 紅、XPA 黑");
    expect(skinCell({ ...cars[1], bop: null })).toBe("不限");
  });
});

describe("bookingText", () => {
  it("writes the code, title and Taiwan times", () => {
    expect(
      bookingText({
        code: "R12",
        title: "週五 GT3",
        startsAt: "2026-11-30T12:00:00.000Z",
        endsAt: "2026-11-30T12:56:20.000Z",
      }),
    ).toBe("R12 週五 GT3：11/30 20:00–20:56");
  });

  it("writes the end date on another day", () => {
    expect(
      bookingText({
        code: "R3",
        title: "夜跑",
        startsAt: "2026-11-30T15:00:00.000Z",
        endsAt: "2026-11-30T17:10:00.000Z",
      }),
    ).toBe("R3 夜跑：11/30 23:00–12/1 01:10");
  });
});

describe("eventPreviewText", () => {
  it("joins code, track and the Taiwan start", () => {
    // 12:00Z is 20:00 in Taiwan.
    expect(eventPreviewText({ code: "R12", trackName: "Spa", startsAt: "2026-12-12T12:00:00.000Z" })).toBe(
      "R12・Spa・2026/12/12 20:00",
    );
  });

  it("leaves the start out when there is none", () => {
    expect(eventPreviewText({ code: "R3", trackName: "Monza", startsAt: null })).toBe("R3・Monza");
  });
});
