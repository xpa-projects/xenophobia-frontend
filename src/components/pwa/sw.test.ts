/** @jest-environment node */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { runInNewContext } from "node:vm";

const publicFile = (name: string) => readFileSync(join(process.cwd(), "public", name), "utf8").replaceAll("\r\n", "\n");
const source = publicFile("sw.js");
const version = /const VERSION = "([^"]*)"/.exec(source)?.[1];

type Handler = (event: Record<string, unknown>) => void;

/** Runs public/sw.js against an imitation of the worker's globals. */
function startWorker(existing: string[] = []) {
  const handlers: Record<string, Handler> = {};
  const stored = new Map<string, string[]>(existing.map((name) => [name, []]));
  const fetchPage = jest.fn();
  const enable = jest.fn().mockResolvedValue(undefined);
  const skipWaiting = jest.fn();
  const offline = new Response("offline page");
  runInNewContext(source, {
    self: {
      addEventListener: (type: string, handler: Handler) => (handlers[type] = handler),
      skipWaiting,
      registration: { navigationPreload: { enable } },
    },
    caches: {
      open: async (name: string) => ({
        add: async (request: { url: string }) => void stored.set(name, [...(stored.get(name) ?? []), request.url]),
      }),
      keys: async () => [...stored.keys()],
      delete: async (name: string) => stored.delete(name),
      match: async (path: string) => (path === "/offline.html" ? offline : undefined),
    },
    fetch: fetchPage,
    Request: class {
      constructor(
        public url: string,
        public init: object,
      ) {}
    },
    Response,
  });
  const run = async (type: string) => {
    let work: unknown;
    handlers[type]({ waitUntil: (promise: unknown) => (work = promise) });
    await work;
  };
  /** The answer the worker gives, or "untouched" when it leaves the request to the browser. */
  const request = (init: { method: string; mode: string }, preload?: Promise<Response>) => {
    let answer: Promise<Response> | "untouched" = "untouched";
    handlers.fetch({
      request: init,
      preloadResponse: preload ?? Promise.resolve(undefined),
      respondWith: (response: Promise<Response>) => (answer = response),
    });
    return answer;
  };
  return { run, request, stored, fetchPage, enable, skipWaiting, offline };
}

const PAGE = { method: "GET", mode: "navigate" };

describe("service worker (spec site-pwa)", () => {
  it("carries the offline page's hash as its version (run `npm run app:icons` after changing it)", () => {
    expect(version).toBe(createHash("sha256").update(publicFile("offline.html")).digest("hex").slice(0, 12));
  });

  it("stores only the offline page", async () => {
    const worker = startWorker();
    await worker.run("install");
    expect([...worker.stored]).toEqual([[`xpa-offline-${version}`, ["/offline.html"]]]);
    expect(worker.skipWaiting).toHaveBeenCalled();
  });

  it("removes older offline pages and nothing else", async () => {
    const worker = startWorker(["xpa-offline-old", `xpa-offline-${version}`, "something-else"]);
    await worker.run("activate");
    expect([...worker.stored.keys()]).toEqual([`xpa-offline-${version}`, "something-else"]);
    expect(worker.enable).toHaveBeenCalled();
  });

  it.each([
    ["a form or Server Action", { method: "POST", mode: "navigate" }],
    ["an upload", { method: "POST", mode: "cors" }],
    ["an image or video", { method: "GET", mode: "no-cors" }],
    ["an API call", { method: "GET", mode: "cors" }],
  ])("leaves %s alone", (_, init) => {
    const worker = startWorker();
    expect(worker.request(init)).toBe("untouched");
    expect(worker.fetchPage).not.toHaveBeenCalled();
  });

  it("shows whatever the server answers, errors too, and keeps none of it", async () => {
    const worker = startWorker();
    const broken = new Response("bad gateway", { status: 502 });
    worker.fetchPage.mockResolvedValue(broken);
    expect(await worker.request(PAGE)).toBe(broken);
    expect(worker.stored.size).toBe(0);
  });

  it("uses the preloaded answer without asking twice", async () => {
    const worker = startWorker();
    const preloaded = new Response("page");
    expect(await worker.request(PAGE, Promise.resolve(preloaded))).toBe(preloaded);
    expect(worker.fetchPage).not.toHaveBeenCalled();
  });

  it("shows the offline page when the connection fails", async () => {
    const worker = startWorker();
    worker.fetchPage.mockRejectedValue(new TypeError("Failed to fetch"));
    expect(await worker.request(PAGE)).toBe(worker.offline);
    expect(await worker.request(PAGE, Promise.reject(new TypeError("preload failed")))).toBe(worker.offline);
  });
});
