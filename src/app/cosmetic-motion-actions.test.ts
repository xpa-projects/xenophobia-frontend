/** @jest-environment node */
const cookieStore = { set: jest.fn(), delete: jest.fn() };
const mockRevalidate = jest.fn();
jest.mock("next/headers", () => ({ cookies: () => Promise.resolve(cookieStore) }));
jest.mock("next/cache", () => ({ revalidatePath: (...args: unknown[]) => mockRevalidate(...args) }));

import { toggleCosmeticMotionAction } from "@/app/cosmetic-motion-actions";

const form = (motion: string) => {
  const data = new FormData();
  data.set("motion", motion);
  return data;
};

describe("toggleCosmeticMotionAction (spec visual-design-system 觀看者暫停外觀動畫)", () => {
  beforeEach(() => jest.clearAllMocks());

  it("remembers a pause for a year and re-renders the layout", async () => {
    await toggleCosmeticMotionAction(form("paused"));
    expect(cookieStore.set).toHaveBeenCalledWith("xpa_cosmetic_motion", "paused", {
      maxAge: 31536000,
      sameSite: "lax",
      path: "/",
      secure: false,
    });
    expect(mockRevalidate).toHaveBeenCalledWith("/", "layout");
  });

  it("plays the animations again by forgetting the cookie", async () => {
    await toggleCosmeticMotionAction(form("playing"));
    expect(cookieStore.delete).toHaveBeenCalledWith("xpa_cosmetic_motion");
    expect(cookieStore.set).not.toHaveBeenCalled();
  });
});
