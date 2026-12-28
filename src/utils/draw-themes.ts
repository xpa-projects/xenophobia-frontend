import type { DrawTheme } from "@/types/avatar-draw";

/** The themes with their own art (spec avatar-draws 獎池主題); an unknown code looks like the standard one. */
const THEMES: readonly DrawTheme[] = ["standard", "tactical", "racing", "festive"];

export function themeOf(theme: string): DrawTheme {
  return THEMES.find((known) => known === theme) ?? "standard";
}
