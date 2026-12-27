"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { COSMETIC_MOTION_COOKIE, COSMETIC_MOTION_MAX_AGE, COSMETIC_MOTION_PAUSED } from "@/lib/cosmetic-motion";

/**
 * The footer's switch (spec visual-design-system 觀看者暫停外觀動畫): `motion=paused` pauses the
 * cosmetic animations for this browser, anything else plays them again. Works without JavaScript.
 */
export async function toggleCosmeticMotionAction(formData: FormData): Promise<void> {
  const store = await cookies();
  if (formData.get("motion") === COSMETIC_MOTION_PAUSED) {
    store.set(COSMETIC_MOTION_COOKIE, COSMETIC_MOTION_PAUSED, {
      maxAge: COSMETIC_MOTION_MAX_AGE,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
    });
  } else {
    store.delete(COSMETIC_MOTION_COOKIE);
  }
  revalidatePath("/", "layout");
}
