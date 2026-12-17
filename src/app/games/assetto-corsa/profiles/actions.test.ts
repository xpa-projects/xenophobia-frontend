/** @jest-environment node */
const cookieStore = { get: jest.fn(), set: jest.fn(), delete: jest.fn() };
const mockRedirect = jest.fn((path: string) => {
  throw new Error(`REDIRECT ${path}`);
});
const mockRevalidate = jest.fn();
jest.mock("next/server", () => ({ connection: jest.fn().mockResolvedValue(undefined) }));
jest.mock("next/headers", () => ({
  cookies: () => Promise.resolve(cookieStore),
  headers: () => Promise.resolve(new Headers({ "x-forwarded-for": "203.0.113.5" })),
}));
jest.mock("next/navigation", () => ({ redirect: (path: string) => mockRedirect(path) }));
jest.mock("next/cache", () => ({ revalidatePath: (path: string) => mockRevalidate(path) }));

import {
  copyRaceProfileAction,
  createRaceProfileAction,
  deleteRaceProfileAction,
  importRaceProfileAction,
  updateRaceProfileAction,
} from "./actions";

function respond(status: number, body: unknown = {}) {
  global.fetch = jest.fn().mockResolvedValue({
    status,
    ok: status >= 200 && status < 300,
    json: () => Promise.resolve(body),
  }) as unknown as typeof fetch;
}

const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};

const call = () => (global.fetch as jest.Mock).mock.calls[0] as [string, RequestInit];
const sentBody = () => JSON.parse(String(call()[1].body)) as Record<string, unknown>;

/** A minimal filled form: two of three cars ticked. */
const filled = (extra: Record<string, string> = {}) =>
  form({
    carIds: "bayro,mx5,lux",
    name: "週末短賽",
    visibility: "shared",
    trackId: "spa",
    "car.bayro.selected": "on",
    "car.bayro.maxCount": "6",
    "car.lux.selected": "on",
    "car.lux.ballastKg": "10",
    "car.lux.restrictor": "5",
    "race.enabled": "on",
    "race.mode": "laps",
    "race.value": "12",
    "weather.0.graphics": "3_clear",
    "weather.0.ambientC": "24",
    ...extra,
  });

beforeEach(() => {
  jest.clearAllMocks();
  cookieStore.get.mockReturnValue({ value: "jwt" });
});

describe("createRaceProfileAction", () => {
  it("sends the ticked cars as JSON and opens the new profile", async () => {
    respond(201, { id: "p1" });
    await expect(createRaceProfileAction({}, filled())).rejects.toThrow("REDIRECT /games/assetto-corsa/profiles/p1");
    expect(call()[0]).toMatch(/\/api\/member\/race-profiles$/);
    expect(sentBody()).toMatchObject({
      name: "週末短賽",
      trackId: "spa",
      cars: [
        { carId: "bayro", maxCount: 6, bop: null },
        { carId: "lux", maxCount: null, bop: { ballastKg: 10, restrictor: 5 } },
      ],
      sessions: { race: { laps: 12, minutes: null }, practice: null },
      penalties: { items: [], kick: false, massAccidentVsc: false, money: false },
    });
  });

  it("sends the penalties switched on", async () => {
    respond(201, { id: "p1" });
    const ticked = filled({ "penalties.item.max_collisions": "on", "penalties.massAccidentVsc": "on" });
    await expect(createRaceProfileAction({}, ticked)).rejects.toThrow("REDIRECT");
    expect(sentBody().penalties).toEqual({
      items: ["max_collisions"],
      kick: false,
      massAccidentVsc: true,
      money: false,
    });
  });

  it("puts the backend's errors on the form's fields and keeps what was typed", async () => {
    respond(400, {
      message: ["台數上限最少 1"],
      fields: { "cars.1.maxCount": "台數上限最少 1", "weather.1.ambientC": "氣溫最多 40" },
    });
    const result = await createRaceProfileAction({}, filled({ "car.lux.maxCount": "0" }));
    expect(result.ok).toBe(false);
    expect(result.fields).toEqual({ "car.lux.maxCount": "台數上限最少 1", "weather.1.ambientC": "氣溫最多 40" });
    expect(result.values).toMatchObject({ name: "週末短賽", "car.lux.maxCount": "0" });
  });

  it("signs in again on 401 and goes to the terms on 428", async () => {
    respond(401);
    await expect(createRaceProfileAction({}, filled())).rejects.toThrow("REDIRECT /member/login");
    expect(cookieStore.delete).toHaveBeenCalled();
    respond(428);
    await expect(createRaceProfileAction({}, filled())).rejects.toThrow("REDIRECT /member");
  });
});

describe("refusals from the permission and the private limit", () => {
  it("shows the 409 limit message on the form and keeps what was typed", async () => {
    const message = "私人設定檔最多 5 份，請先刪除不用的；常用的設定檔可以聯絡管理員加成共用設定檔";
    respond(409, { message });
    const result = await createRaceProfileAction({}, filled({ visibility: "private" }));
    expect(result).toMatchObject({ ok: false, message, values: { name: "週末短賽", visibility: "private" } });
  });

  it("shows the 403 for a shared profile the role may not change", async () => {
    respond(403, { message: "目前的角色不能修改共用賽車設定檔" });
    const result = await updateRaceProfileAction("p1", {}, filled({ version: "4" }));
    expect(result).toMatchObject({ ok: false, message: "目前的角色不能修改共用賽車設定檔" });
    expect(mockRedirect).not.toHaveBeenCalled();
  });
});

describe("updateRaceProfileAction", () => {
  it("sends the version read and shows the backend's 409 message", async () => {
    respond(409, { message: "設定檔已被其他人修改，請重新整理" });
    const result = await updateRaceProfileAction("p1", {}, filled({ version: "4" }));
    expect(call()[1].method).toBe("PUT");
    expect(sentBody()).toMatchObject({ version: 4 });
    expect(result).toMatchObject({ ok: false, message: "設定檔已被其他人修改，請重新整理" });
  });

  it("says it saved and refreshes the pages", async () => {
    respond(200, { id: "p1" });
    await expect(updateRaceProfileAction("p1", {}, filled({ version: "4" }))).resolves.toEqual({
      ok: true,
      message: "已儲存設定檔",
    });
    expect(mockRevalidate).toHaveBeenCalledWith("/games/assetto-corsa/profiles/p1");
  });
});

describe("copy and delete", () => {
  it("copies under a new name and opens the copy", async () => {
    respond(201, { id: "p2" });
    await expect(copyRaceProfileAction("p1", {}, form({ name: "我的練習", visibility: "private" }))).rejects.toThrow(
      "REDIRECT /games/assetto-corsa/profiles/p2",
    );
    expect(sentBody()).toEqual({ name: "我的練習", visibility: "private" });
  });

  it("deletes the version read and goes back to the list", async () => {
    respond(200, { deleted: true });
    await expect(deleteRaceProfileAction("p1", 3, {}, form({ confirm: "on" }))).rejects.toThrow(
      "REDIRECT /games/assetto-corsa/profiles",
    );
    expect(call()[0]).toMatch(/\/api\/member\/race-profiles\/p1\?version=3$/);
    expect(call()[1].method).toBe("DELETE");
  });
});

describe("importRaceProfileAction", () => {
  const files = (serverCfg: string | null, entryList: string | null = null) => {
    const data = new FormData();
    if (serverCfg !== null) data.set("serverCfg", new File([serverCfg], "server_cfg.ini"));
    if (entryList !== null) data.set("entryList", new File([entryList], "entry_list.ini"));
    return data;
  };
  const draft = {
    name: "Yun_GT2023",
    trackId: "spa",
    cars: [{ carId: "bayro", maxCount: 2, bop: { ballastKg: 225, restrictor: 0 }, skinIds: ["red"] }],
    sessions: { practice: { minutes: 180 }, qualify: null, race: { laps: 4, minutes: null }, secondRace: null },
    assists: { abs: "factory", tc: "off", stability: false, autoClutch: false, tyreBlankets: false },
    damagePercent: 100,
    tyreWearPercent: 500,
    fuelPercent: 100,
    grip: "fast",
    weather: [{ graphics: "3_clear", ambientC: 15 }],
    timeOfDay: "08:00",
    timeMultiplier: 1,
    raceOverTimeSeconds: 600,
    resultScreenSeconds: 60,
    startRule: "locked",
    allowedTyresOut: 2,
    penalties: { items: [], kick: false, massAccidentVsc: false, money: false },
    points: null,
  };

  it("sends both files' text and turns the draft into form values with the notes", async () => {
    respond(201, { draft, bop: [], notes: ["練習 185 分鐘超過上限，改為 180 分鐘"] });
    const state = await importRaceProfileAction({}, files("[SERVER]\nNAME=Yun_GT2023", "[CAR_0]\nMODEL=x"));
    expect(call()[0]).toContain("/api/member/race-profiles/import");
    expect(sentBody()).toEqual({ serverCfg: "[SERVER]\nNAME=Yun_GT2023", entryList: "[CAR_0]\nMODEL=x" });
    expect(state.notes).toEqual(["練習 185 分鐘超過上限，改為 180 分鐘"]);
    expect(state.values).toMatchObject({
      name: "Yun_GT2023",
      trackId: "spa",
      "car.bayro.selected": "on",
      "car.bayro.maxCount": "2",
      "car.bayro.ballastKg": "225",
      "car.bayro.skin.red": "on",
      "practice.minutes": "180",
    });
    expect(state.importId).toBeTruthy();
  });

  it("needs server_cfg.ini, refuses files over 64 KB and sends nothing", async () => {
    respond(201, {});
    expect((await importRaceProfileAction({}, files(null))).fields).toEqual({ serverCfg: "請選擇 server_cfg.ini" });
    const big = await importRaceProfileAction({}, files("x".repeat(64 * 1024 + 1)));
    expect(big.fields?.serverCfg).toBe("server_cfg.ini 最多 64 KB");
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("shows the backend's file errors, signs in again on 401", async () => {
    respond(400, { message: ["讀不到 [SERVER] 區段"], fields: { serverCfg: "讀不到 [SERVER] 區段" } });
    expect((await importRaceProfileAction({}, files("nope"))).fields).toEqual({ serverCfg: "讀不到 [SERVER] 區段" });
    respond(401);
    await expect(importRaceProfileAction({}, files("[SERVER]"))).rejects.toThrow("REDIRECT /member/login");
  });
});
