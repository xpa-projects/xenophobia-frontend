import { act, render } from "@testing-library/react";
import { ServiceWorkerRegistration } from "./service-worker-registration";

const register = jest.fn();

function inEnvironment(value: string) {
  jest.replaceProperty(process, "env", { ...process.env, NODE_ENV: value as "production" });
}
function withServiceWorker(value: unknown) {
  Object.defineProperty(navigator, "serviceWorker", { configurable: true, value });
}

describe("ServiceWorkerRegistration (spec site-pwa)", () => {
  beforeEach(() => {
    register.mockReset().mockResolvedValue({});
    withServiceWorker({ register });
  });
  afterEach(() => {
    jest.restoreAllMocks();
    Reflect.deleteProperty(navigator, "serviceWorker");
  });

  it("registers the worker in production, never from the HTTP cache", async () => {
    inEnvironment("production");
    await act(async () => void render(<ServiceWorkerRegistration />));
    expect(register).toHaveBeenCalledWith("/sw.js", { scope: "/", updateViaCache: "none" });
  });

  it("waits until the page has loaded", async () => {
    inEnvironment("production");
    const state = jest.spyOn(document, "readyState", "get").mockReturnValue("interactive");
    await act(async () => void render(<ServiceWorkerRegistration />));
    expect(register).not.toHaveBeenCalled();
    state.mockReturnValue("complete");
    await act(async () => void window.dispatchEvent(new Event("load")));
    expect(register).toHaveBeenCalledTimes(1);
  });

  it("does nothing in development", async () => {
    inEnvironment("development");
    await act(async () => void render(<ServiceWorkerRegistration />));
    expect(register).not.toHaveBeenCalled();
  });

  it("stays silent when the browser has no service workers or refuses", async () => {
    inEnvironment("production");
    const error = jest.spyOn(console, "error").mockImplementation(() => undefined);
    withServiceWorker(undefined);
    await act(async () => void render(<ServiceWorkerRegistration />));
    withServiceWorker({ register: register.mockRejectedValue(new Error("SecurityError")) });
    await act(async () => void render(<ServiceWorkerRegistration />));
    expect(register).toHaveBeenCalledTimes(1);
    expect(error).not.toHaveBeenCalled();
  });
});
