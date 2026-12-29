const mockRedirect = jest.fn((path: string) => {
  throw new Error(`REDIRECT ${path}`);
});
const mockFetch = jest.fn();
const mockClear = jest.fn();
const mockRevalidate = jest.fn();
jest.mock("next/navigation", () => ({ redirect: (path: string) => mockRedirect(path) }));
jest.mock("next/cache", () => ({ revalidatePath: (...args: unknown[]) => mockRevalidate(...args) }));
jest.mock("@/lib/member-session", () => ({
  memberFetch: (...args: unknown[]) => mockFetch(...args),
  clearMemberToken: () => mockClear(),
}));

import { postWallAction, replyWallAction, reportWallAction, revealWallAction, voteWallAction } from "./actions";

const respond = (status: number, body: unknown = {}) =>
  mockFetch.mockResolvedValue({ status, ok: status < 300, json: () => Promise.resolve(body) });

const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};

const sent = () => {
  const [path, init] = mockFetch.mock.calls[0] as [string, RequestInit];
  return [init.method, path, init.body === undefined ? undefined : JSON.parse(init.body as string)];
};

describe("wall actions", () => {
  beforeEach(() => jest.clearAllMocks());

  it("posts a message and refreshes the wall's pages", async () => {
    respond(201, { id: "p1" });
    const state = await postWallAction({}, form({ kind: "wish", text: "願望", anonymous: "on" }));
    expect(sent()).toEqual(["POST", "/api/member/wall", { kind: "wish", text: "願望", anonymous: true }]);
    expect(state).toMatchObject({ ok: true });
    expect(state.values).toBeUndefined();
    expect(mockRevalidate).toHaveBeenCalledWith("/wall", "layout");
  });

  it.each([400, 409, 429])("keeps what was typed when refused with %i", async (status) => {
    respond(status, { message: "不行", fields: { text: "太長" } });
    expect(await postWallAction({}, form({ kind: "wish", text: "字", anonymous: "on" }))).toEqual({
      ok: false,
      message: "不行",
      fields: { text: "太長" },
      values: { kind: "wish", text: "字", anonymous: "on" },
    });
    expect(mockRevalidate).not.toHaveBeenCalled();
  });

  it("keeps what was typed when the backend cannot be reached", async () => {
    mockFetch.mockRejectedValue(new Error("down"));
    expect(await replyWallAction("p1", {}, form({ text: "回覆" }))).toMatchObject({
      ok: false,
      message: "目前無法連線，請稍後再試",
      values: { text: "回覆" },
    });
  });

  it("replies, with or without a quote", async () => {
    respond(201, { id: "r1" });
    await replyWallAction("p1", {}, form({ text: "回覆", quoteReplyId: "r0" }));
    expect(sent()).toEqual([
      "POST",
      "/api/member/wall/p1/replies",
      { text: "回覆", anonymous: false, quoteReplyId: "r0" },
    ]);
    mockFetch.mockClear();
    await replyWallAction("p1", {}, form({ text: "回覆" }));
    expect(sent()[2]).toEqual({ text: "回覆", anonymous: false });
  });

  it("votes, takes back, reports and reveals", async () => {
    respond(200);
    await voteWallAction("p1", {}, form({ vote: "dislike" }));
    expect(sent()).toEqual(["PUT", "/api/member/wall/p1/vote", { vote: "dislike" }]);
    mockFetch.mockClear();
    await voteWallAction("p1", {}, form({ vote: "" }));
    expect(sent()[2]).toEqual({ vote: null });
    mockFetch.mockClear();
    await reportWallAction("p1", "r1", {}, form({ category: "other", detail: "說明" }));
    expect(sent()).toEqual([
      "POST",
      "/api/member/wall/p1/reports",
      { category: "other", detail: "說明", replyId: "r1" },
    ]);
    mockFetch.mockClear();
    await reportWallAction("p1", null, {}, form({ category: "other", detail: "說明" }));
    expect(sent()[2]).toEqual({ category: "other", detail: "說明" });
    mockFetch.mockClear();
    await revealWallAction("p1");
    expect(sent()).toEqual(["POST", "/api/member/wall/p1/reveal", undefined]);
  });

  it("signs in again on 401 and asks for consent on 428", async () => {
    respond(401);
    await expect(postWallAction({}, form({}))).rejects.toThrow("REDIRECT /member/login");
    expect(mockClear).toHaveBeenCalled();
    respond(428);
    await expect(postWallAction({}, form({}))).rejects.toThrow("REDIRECT /member");
  });
});
