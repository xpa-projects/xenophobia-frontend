/** @jest-environment node */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import sharp from "sharp";
import manifest from "./manifest";

const publicFile = (path: string) => join(process.cwd(), "public", path);

describe("web app manifest (spec site-pwa)", () => {
  it("installs as XPA, opening the home page in its own window", () => {
    expect(manifest()).toMatchObject({
      id: "/",
      name: "XenoPhobiA",
      short_name: "XPA",
      start_url: "/",
      scope: "/",
      display: "standalone",
      background_color: "#09090b",
      theme_color: "#09090b",
    });
  });

  it("lists icons that exist in the size they claim", async () => {
    const icons = manifest().icons ?? [];
    expect(icons.map((icon) => `${icon.sizes} ${icon.purpose}`)).toEqual([
      "192x192 any",
      "512x512 any",
      "512x512 maskable",
    ]);
    for (const icon of icons) {
      const { width, height, format } = await sharp(publicFile(icon.src)).metadata();
      expect(`${width}x${height} ${format}`).toBe(`${icon.sizes} png`);
    }
  });

  it.each(["icon-maskable-512.png", "apple-icon-180.png"])(
    "%s is opaque and keeps the logo inside the circle",
    async (file) => {
      const { data, info } = await sharp(publicFile(`app-icons/${file}`))
        .raw()
        .toBuffer({ resolveWithObject: true });
      expect(info.channels).toBe(3);
      // Maskable icons are cropped to the central 80% at worst, the iPhone icon to the whole circle.
      const radius = (info.width / 2) * (file.includes("maskable") ? 0.8 : 1);
      let outside = 0;
      for (let y = 0; y < info.height; y++) {
        for (let x = 0; x < info.width; x++) {
          const red = data[(y * info.width + x) * 3];
          if (red > 40 && Math.hypot(x - info.width / 2, y - info.height / 2) > radius) outside++;
        }
      }
      expect(outside).toBe(0);
    },
  );
});

describe("the offline page (spec site-pwa 離線頁)", () => {
  const html = readFileSync(publicFile("offline.html"), "utf8");

  it("needs nothing from the network", () => {
    const addresses = [...html.matchAll(/(?:src|href|action|srcset)\s*=\s*"([^"]*)"/g)].map((match) => match[1]);
    // Only the inlined logo and the link to the page being looked at.
    expect(addresses.map((address) => address.slice(0, 22))).toEqual(["data:image/png;base64,", ""]);
    expect(html).not.toMatch(/url\(|@import|<link|https?:/);
    expect(html).toContain("重新載入</a>");
    expect(existsSync(publicFile("sw.js"))).toBe(true);
  });

  it("reloads by itself once the site really answers, not on the first sign of a connection", async () => {
    const script = /<script>([\s\S]*?)<\/script>/.exec(html)?.[1] ?? "";
    const run = (pathname: string) => {
      const listeners: Record<string, () => void> = {};
      let tick: (() => void) | undefined;
      const reload = jest.fn();
      const ask = jest.fn();
      const navigator = { onLine: true };
      runInNewContext(script, {
        location: { pathname, reload },
        navigator,
        document: { hidden: false },
        fetch: ask,
        addEventListener: (type: string, listener: () => void) => (listeners[type] = listener),
        setInterval: (callback: () => void) => (tick = callback),
      });
      return { listeners, tick: () => tick?.(), reload, ask, navigator };
    };
    const settle = () => new Promise((resolve) => setImmediate(resolve));

    const page = run("/party");
    page.ask.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    page.listeners.online();
    await settle();
    expect(page.reload).not.toHaveBeenCalled();

    page.navigator.onLine = false;
    page.tick();
    expect(page.ask).toHaveBeenCalledTimes(1);

    page.navigator.onLine = true;
    page.ask.mockResolvedValueOnce({ status: 502 });
    page.tick();
    await settle();
    expect(page.reload).toHaveBeenCalledTimes(1);

    // Opened by its own address it has no page to return to.
    expect(run("/offline.html").listeners.online).toBeUndefined();
  });
});
