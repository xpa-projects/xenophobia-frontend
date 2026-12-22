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
  addRaceEntryAction,
  assignRaceEntryAction,
  createRaceEventAction,
  setRaceEventMockAction,
  setRaceEventTitleAction,
  setRaceEventWelcomeAction,
  unassignRaceEntryAction,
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

beforeEach(() => {
  jest.clearAllMocks();
  cookieStore.get.mockReturnValue({ value: "member-token" });
});

describe("welcome message (spec race-server-chat)", () => {
  it("opens with the picked message, and none as null so the default is not used", async () => {
    respond(201, { id: "e9" });
    await expect(createRaceEventAction({}, form({ title: "週五", welcomeTemplateId: "winter" }))).rejects.toThrow(
      "REDIRECT",
    );
    expect(sentBody()).toMatchObject({ welcomeTemplateId: "winter" });
    respond(201, { id: "e9" });
    await expect(createRaceEventAction({}, form({ title: "週五", welcomeTemplateId: "" }))).rejects.toThrow("REDIRECT");
    expect(sentBody().welcomeTemplateId).toBeNull();
  });

  it("changes it before the start, or shows why not", async () => {
    respond(200);
    expect(await setRaceEventWelcomeAction("e1", {}, form({ welcomeTemplateId: "" }))).toEqual({
      ok: true,
      message: "已更改歡迎訊息",
    });
    expect(call()[0]).toMatch(/\/api\/race-events\/e1\/manage\/welcome$/);
    expect(call()[1].method).toBe("PUT");
    expect(sentBody()).toEqual({ welcomeTemplateId: null });
    respond(409, { message: "開服後不能再改歡迎訊息" });
    expect((await setRaceEventWelcomeAction("e1", {}, form({ welcomeTemplateId: "winter" }))).message).toBe(
      "開服後不能再改歡迎訊息",
    );
  });
});

describe("mock races (spec race-events 模擬賽)", () => {
  it("opens a mock race only when ticked", async () => {
    respond(201, { id: "e9" });
    await expect(createRaceEventAction({}, form({ title: "練習賽", mock: "on" }))).rejects.toThrow("REDIRECT");
    expect(sentBody()).toMatchObject({ mock: true });
    respond(201, { id: "e9" });
    await expect(createRaceEventAction({}, form({ title: "週五" }))).rejects.toThrow("REDIRECT");
    expect(sentBody()).not.toHaveProperty("mock");
  });

  it("switches before the start, or shows why not with what was ticked", async () => {
    respond(200);
    expect(await setRaceEventMockAction("e1", {}, form({ mock: "on" }))).toEqual({ ok: true, message: "已改為模擬賽" });
    expect(call()[0]).toMatch(/\/api\/race-events\/e1\/manage\/mock$/);
    expect(call()[1].method).toBe("PUT");
    expect(sentBody()).toEqual({ mock: true });
    respond(200);
    expect((await setRaceEventMockAction("e1", {}, form({}))).message).toBe("已改為正賽");
    expect(sentBody()).toEqual({ mock: false });
    respond(409, { message: "這場賽事在「冬季盃」裡，不能改成模擬賽" });
    expect(await setRaceEventMockAction("e1", {}, form({ mock: "on" }))).toMatchObject({
      ok: false,
      message: "這場賽事在「冬季盃」裡，不能改成模擬賽",
      values: { mock: "on" },
    });
  });

  it("renames with the trimmed title, or keeps what was typed with the backend's field error", async () => {
    respond(200);
    expect(await setRaceEventTitleAction("e1", {}, form({ title: "  週五決賽 " }))).toEqual({
      ok: true,
      message: "已改名為「週五決賽」",
    });
    expect(call()[0]).toMatch(/\/api\/race-events\/e1\/manage\/title$/);
    expect(call()[1].method).toBe("PUT");
    expect(sentBody()).toEqual({ title: "週五決賽" });
    respond(409, { message: "賽事結束後只有管理員可以改名稱" });
    expect(await setRaceEventTitleAction("e1", {}, form({ title: "x" }))).toMatchObject({
      ok: false,
      message: "賽事結束後只有管理員可以改名稱",
      values: { title: "x" },
    });
  });
});

describe("host assignment actions (spec race-events 指定與代報名的操作畫面)", () => {
  it("assigns a car and skin from one select value", async () => {
    respond(200);
    const state = await assignRaceEntryAction("e1", "n1", {}, form({ entry: "mx5|xpa_red" }));
    expect(call()[0]).toMatch(/\/api\/race-events\/e1\/manage\/entries\/n1$/);
    expect(call()[1].method).toBe("PUT");
    expect(sentBody()).toEqual({ carId: "mx5", skin: "xpa_red" });
    expect(state).toEqual({ ok: true, message: "已指定車" });
    expect(mockRevalidate).toHaveBeenCalledWith("/games/assetto-corsa/events/e1");
  });

  it("clears an assignment", async () => {
    respond(200);
    await unassignRaceEntryAction("e1", "n1");
    expect(call()[0]).toMatch(/\/manage\/entries\/n1\/assignment$/);
    expect(call()[1].method).toBe("DELETE");
  });

  it("adds by member number, 自選 as an empty skin, keeping what was typed on a refusal", async () => {
    respond(403, { message: "這位會員還沒綁定 Steam", fields: { memberNumber: "這位會員還沒綁定 Steam" } });
    const state = await addRaceEntryAction("e1", {}, form({ memberNumber: " XPA-0012 ", entry: "m235|" }));
    expect(call()[1].method).toBe("POST");
    expect(sentBody()).toEqual({ memberNumber: "XPA-0012", carId: "m235", skin: "" });
    expect(state.fields).toEqual({ memberNumber: "這位會員還沒綁定 Steam" });
    expect(state.values).toEqual({ memberNumber: " XPA-0012 ", entry: "m235|" });
  });

  it("signs in again on 401", async () => {
    respond(401);
    await expect(assignRaceEntryAction("e1", "n1", {}, form({ entry: "mx5|" }))).rejects.toThrow(
      "REDIRECT /member/login",
    );
  });
});
