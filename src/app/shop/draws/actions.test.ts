import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { clearMemberToken, memberFetch } from "@/lib/member-session";
import { drawPart } from "@/test-fixtures/avatar-draw";
import { drawAvatarPartAction } from "./actions";

jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));
jest.mock("next/navigation", () => ({
  redirect: jest.fn((path: string) => {
    throw new Error(`redirect ${path}`);
  }),
}));
jest.mock("@/lib/member-session", () => ({ clearMemberToken: jest.fn(), memberFetch: jest.fn() }));

const answer = (status: number, body: unknown) => ({
  ok: status < 400,
  status,
  json: () => Promise.resolve(body),
});

const form = (extra: Record<string, string> = {}) => {
  const data = new FormData();
  for (const [name, value] of Object.entries({ price: "2", number: "5", ...extra })) data.set(name, value);
  return data;
};

describe("drawAvatarPartAction", () => {
  beforeEach(() => jest.clearAllMocks());
  const sent = () => JSON.parse((memberFetch as jest.Mock).mock.calls[0][1].body as string) as unknown;

  it("sends what the member saw, and hands back the part", async () => {
    const result = { method: "normal", part: drawPart("cap"), needsBase: null };
    (memberFetch as jest.Mock).mockResolvedValue(answer(200, { result, results: [result], stopped: null, pool: {} }));
    await expect(drawAvatarPartAction("a/b", {}, form({ count: "1" }))).resolves.toEqual({
      ok: true,
      results: [result],
      stopped: null,
    });
    expect((memberFetch as jest.Mock).mock.calls[0][0]).toBe("/api/member/avatar-draws/a%2Fb");
    expect(sent()).toEqual({ price: 2, number: 5 });
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
  });

  it("sends the count of a multi-draw, and hands back what was drawn when it stopped early", async () => {
    const results = ["a", "b", "c", "d", "e", "f"].map((id) => ({
      method: "normal",
      part: drawPart(id),
      needsBase: null,
    }));
    (memberFetch as jest.Mock).mockResolvedValue(answer(200, { results, requested: 10, stopped: "抽獎失敗" }));
    await expect(drawAvatarPartAction("xmas", {}, form({ count: "10" }))).resolves.toEqual({
      ok: true,
      results,
      stopped: "抽獎失敗",
    });
    expect(sent()).toEqual({ price: 2, number: 5, count: 10 });
  });

  it("sends the picked part, and shows the backend's error at it", async () => {
    const fields = { partId: "不能選這個部件，請重新選擇" };
    (memberFetch as jest.Mock).mockResolvedValue(answer(400, { message: [fields.partId], fields }));
    await expect(drawAvatarPartAction("xmas", {}, form({ partId: "cap" }))).resolves.toEqual({
      ok: false,
      message: fields.partId,
      fields,
    });
    expect(sent()).toEqual({ price: 2, number: 5, partId: "cap" });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("refreshes the pool when it changed meanwhile", async () => {
    (memberFetch as jest.Mock).mockResolvedValue(answer(409, { message: "抽獎進度已更新，請重新確認" }));
    await expect(drawAvatarPartAction("xmas", {}, form())).resolves.toMatchObject({
      ok: false,
      message: "抽獎進度已更新，請重新確認",
    });
    expect(revalidatePath).toHaveBeenCalledWith("/shop/draws", "layout");
  });

  it("signs in again on 401, asks for the terms on 428, and says when it cannot connect", async () => {
    (memberFetch as jest.Mock).mockResolvedValue(answer(401, {}));
    await expect(drawAvatarPartAction("xmas", {}, form())).rejects.toThrow("redirect /member/login");
    expect(clearMemberToken).toHaveBeenCalled();
    (memberFetch as jest.Mock).mockResolvedValue(answer(428, {}));
    await expect(drawAvatarPartAction("xmas", {}, form())).rejects.toThrow("redirect /member");
    expect(redirect).toHaveBeenLastCalledWith("/member");
    (memberFetch as jest.Mock).mockRejectedValue(new Error("down"));
    await expect(drawAvatarPartAction("xmas", {}, form())).resolves.toMatchObject({ ok: false });
  });
});
