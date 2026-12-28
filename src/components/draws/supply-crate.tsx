import type { ReactNode } from "react";
import type { DrawTheme } from "@/types/avatar-draw";
import { themeOf } from "@/utils/draw-themes";

/** What tells the containers apart; the lid and the body are the same for all (spec avatar-draws 獎池主題). */
const DETAILS: Record<DrawTheme, { lid: ReactNode; body: ReactNode }> = {
  standard: {
    lid: <path className="crate-accent" d="M40 60h80v5H40z" />,
    body: <path className="crate-accent" d="M68 92h24v22H68z" />,
  },
  // A wooden crate: planks, corner irons and a stencilled bar.
  tactical: {
    lid: <path className="crate-line" d="M30 62h100M46 52v20M114 52v20" />,
    body: (
      <>
        <path className="crate-line" d="M34 88h92M34 104h92M34 120h92" />
        <path className="crate-accent" d="M34 74h10v62H34zM116 74h10v62h-10z" />
      </>
    ),
  },
  // A flight case: slanted weave and two latches.
  racing: {
    lid: <path className="crate-line" d="M40 72l12-20M58 72l12-20M76 72l12-20M94 72l12-20M112 72l12-20" />,
    body: (
      <>
        <path
          className="crate-line"
          d="M34 104l18-30M34 136l37-62M54 136l37-62M74 136l37-62M94 136l32-54M114 136l12-20"
        />
        <path className="crate-accent" d="M50 74h12v14H50zM98 74h12v14H98z" />
      </>
    ),
  },
  // A present: a ribbon and a bow.
  festive: {
    lid: (
      <>
        <path className="crate-accent" d="M74 52h12v20H74z" />
        <path
          className="crate-bow"
          d="M80 52c-26 2-30-24-12-22 8 1 12 12 12 22zm0 0c26 2 30-24 12-22-8 1-12 12-12 22z"
        />
      </>
    ),
    body: <path className="crate-accent" d="M74 74h12v62H74z" />,
  },
};

/**
 * The supply container of a theme, drawn by hand (no game's art): decoration only. The lid is its own
 * group, so the reveal can open it (`.supply-reveal` in globals.css).
 */
export function SupplyCrate({ theme, className }: { theme: string; className?: string }) {
  const known = themeOf(theme);
  const { lid, body } = DETAILS[known];
  return (
    <svg aria-hidden="true" viewBox="0 0 160 150" data-crate={known} className={className}>
      <g data-crate-body>
        <path className="crate-fill" d="M34 74h92v62H34z" />
        {body}
        <path className="crate-line" d="M34 74h92v62H34z" />
      </g>
      <g data-crate-lid>
        <path className="crate-fill" d="M28 52h104v20H28z" />
        {lid}
        <path className="crate-line" d="M28 52h104v20H28z" />
      </g>
    </svg>
  );
}
