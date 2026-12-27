import { Pause, Play } from "lucide-react";
import { toggleCosmeticMotionAction } from "@/app/cosmetic-motion-actions";

/**
 * The footer's 「暫停外觀動畫／播放外觀動畫」 (spec visual-design-system 觀看者暫停外觀動畫, WCAG 2.2.2):
 * one form posting the opposite state, so it works without JavaScript; styled like the legal links.
 */
export function CosmeticMotionToggle({ paused }: { paused: boolean }) {
  const Icon = paused ? Play : Pause;
  return (
    <form action={toggleCosmeticMotionAction} className="font-mono text-meta">
      <input type="hidden" name="motion" value={paused ? "playing" : "paused"} />
      <button
        type="submit"
        data-cosmetic-motion-toggle
        className="link-underline inline-flex cursor-pointer items-center gap-1 text-ink-secondary hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <Icon aria-hidden="true" className="size-3.5" />
        {paused ? "播放外觀動畫" : "暫停外觀動畫"}
      </button>
    </form>
  );
}
