/**
 * @jest-environment node
 */
// The node environment has the Request/Response globals a Route Handler uses, and the handler talks
// to a real local HTTP server standing in for the backend.
import http from "node:http";
import type { AddressInfo } from "node:net";

const cookieStore = { get: jest.fn(), set: jest.fn(), delete: jest.fn() };
const requestHeaders = new Headers();
jest.mock("next/server", () => ({ connection: jest.fn().mockResolvedValue(undefined) }));
jest.mock("next/headers", () => ({
  cookies: () => Promise.resolve(cookieStore),
  headers: () => Promise.resolve(requestHeaders),
}));

import { GET } from "./route";

let backend: http.Server;
let received: { url?: string; headers: http.IncomingHttpHeaders }[] = [];
let answer = { status: 200, body: "" };

beforeAll(async () => {
  backend = http.createServer((req, res) => {
    received.push({ url: req.url, headers: req.headers });
    res.writeHead(answer.status, { "content-type": "application/json" });
    res.end(answer.body);
  });
  await new Promise<void>((resolve) => backend.listen(0, "127.0.0.1", resolve));
  process.env.BACKEND_URL = `http://127.0.0.1:${(backend.address() as AddressInfo).port}`;
});

afterAll(async () => {
  delete process.env.BACKEND_URL;
  await new Promise<void>((resolve) => backend.close(() => resolve()));
});

const signedIn = (token?: string) =>
  cookieStore.get.mockImplementation((name: string) => (name === "xpa_member" && token ? { value: token } : undefined));
const read = (ref: string) =>
  GET(new Request(`http://localhost/player-cards/${ref}`), { params: Promise.resolve({ ref }) });

beforeEach(() => {
  jest.clearAllMocks();
  received = [];
  answer = { status: 200, body: JSON.stringify({ identity: { nickname: "阿明" }, viewer: null }) };
  requestHeaders.set("x-forwarded-for", "203.0.113.5");
});

describe("GET /player-cards/[ref]", () => {
  it("reads a card for a visitor without a token, passing the visitor's address on", async () => {
    signedIn();
    const response = await read("11111111-1111-4111-8111-111111111111");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ identity: { nickname: "阿明" }, viewer: null });
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(received[0].url).toBe("/api/player-cards/11111111-1111-4111-8111-111111111111");
    expect(received[0].headers.authorization).toBeUndefined();
    expect(received[0].headers["x-forwarded-for"]).toBe("203.0.113.5");
  });

  it("asks as the signed-in member, so the card says how they stand", async () => {
    signedIn("member-token");
    await read("abc");
    expect(received[0].headers.authorization).toBe("Bearer member-token");
  });

  it("passes the backend's refusal on and escapes the reference", async () => {
    signedIn();
    answer = { status: 404, body: JSON.stringify({ message: "找不到這位會員" }) };
    const response = await read("a/../b");
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ message: "找不到這位會員" });
    expect(received[0].url).toBe("/api/player-cards/a%2F..%2Fb");
  });
});
