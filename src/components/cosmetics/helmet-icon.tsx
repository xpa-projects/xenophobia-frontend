import { type CSSProperties, type SVGProps, useId } from "react";
import { cn } from "@/lib/utils";
import type { CosmeticLook } from "@/types/cosmetic";
import { choice, skinVars } from "@/utils/cosmetics";

/**
 * Paths on lucide's 24 grid: a streamlined full-face racing helmet in three-quarter view, visor to
 * the left (spec member-cosmetics 頭盔的顯示). The admin app's `components/cosmetic/helmet-icon.tsx`
 * keeps a copy of these paths: change both together.
 */
/** The shell: chin bar at the lower left, brow, dome, rounded back and a lower edge sweeping forward. */
export const HELMET_SHELL =
  "M3.6 18.6C2.6 17.8 2.1 16.6 2.2 15.2L2.6 9.6C4 5.6 8 3.2 12.6 3.2c5.2 0 9.4 3.6 9.4 8.8 0 2.1-.5 4-1.4 5.4-2.6 1.6-6.2 2.4-9.4 2.4-2.8 0-5.4-.4-7.6-1.2Z";
/** The wide visor wrapping the front, ending at its hinge. */
export const HELMET_VISOR =
  "M2.6 9.6C7.6 8.7 13.2 8.8 17.4 9.9a1.6 1.6 0 0 1 1.1 1.8l-.4 2.2C13.2 14.5 7.8 15.1 2.4 15.4Z";
/** The visor hinge on the side of the shell. */
export const HELMET_HINGE = "M18.6 10.6a1 1 0 1 0 0 2 1 1 0 1 0 0-2";
/** Chin vents, drawn only where there is room for them (avatars). */
export const HELMET_VENTS = ["M4.4 17.1h1.4", "M7.4 16.8h1.8"];
/** A streamline along the lower back, only on avatars whose look leaves that place free. */
export const HELMET_STREAMLINE = "M10.6 18.8C14.6 18.2 18.2 16.6 21 14";

/** Looks with their own drawing on the lower back (diagonal stripes, every pattern but the star). */
function paintsLowerBack(look: CosmeticLook | null): boolean {
  if (look?.template === "helmet.stripe") return look.params.stripeStyle === "diagonal";
  if (look?.template === "helmet.pattern") return look.params.pattern !== "star";
  return false;
}
/** The shell above a line sweeping from the brow down to the back (split helmets colour it over the rest). */
export const HELMET_TOP =
  "M2.6 9.6C4 5.6 8 3.2 12.6 3.2c5.2 0 9.4 3.6 9.4 8.8 0 .6 0 1.1-.1 1.6C16 11.4 9.6 9.4 2.6 9.6Z";
/** Streamlined stripes sweeping over the dome, or along the lower back. */
export const HELMET_STRIPES = {
  center: ["M5.6 6.6C9.4 4.4 15.4 4.5 19.8 7.6"],
  double: ["M4.8 7.4C9 4.9 15.4 4.8 20.4 8.2", "M3.8 9C8.6 6.6 15.8 6.7 21.4 10.4"],
  diagonal: ["M8 18.8C12.8 18 17.4 16 21.4 12.6", "M11.4 19.8C15.2 19.4 18.6 18 21.2 16"],
} as const;
/** A 3 × 2 chequered flag on the lower back (the dark cells are the shell). */
export const HELMET_CHECKER = [
  [15.6, 15],
  [18.8, 15],
  [17.2, 16.6],
] as const;
/** A five-point star on the dome. */
export const HELMET_STAR = "M13.8 3.6 14.4 5.1 16 5.2 14.7 6.2 15.2 7.8 13.8 6.9 12.4 7.8 12.9 6.2 11.6 5.2 13.2 5.1Z";
/** Flame tongues licking forward along the lower edge from the back. */
export const HELMET_FLAME =
  "M21.6 13.4c-2.2.6-3.4 1.8-4.2 3.6-.4-1.2-.2-2.2.4-3.1-1.8.5-3 1.8-3.7 3.6-.5-.9-.6-1.8-.2-2.7-2.2.7-3.7 2.2-4.4 4.1 4 .8 8.4.2 11.2-1.4.7-1.2 1-2.6.9-4.1Z";

/** Templates HelmetIcon draws; anything else is the plain line helmet. */
export const HELMET_TEMPLATES = ["helmet.solid", "helmet.stripe", "helmet.split", "helmet.pattern"];

const STRIPE_STYLES = ["center", "double", "diagonal"] as const;
const PATTERNS = ["checker", "star", "flame"] as const;

/** Fill layers under the outline, coloured by `--helmet-*` variables only. */
function HelmetFill({ look }: { look: CosmeticLook }) {
  const visor = <path data-helmet-layer="visor" d={HELMET_VISOR} fill="var(--helmet-visor, none)" stroke="none" />;
  if (look.template === "helmet.split") {
    return (
      <g stroke="none">
        <path data-helmet-layer="bottom" d={HELMET_SHELL} fill="var(--helmet-bottom, none)" />
        <path data-helmet-layer="top" d={HELMET_TOP} fill="var(--helmet-top, none)" />
        {visor}
      </g>
    );
  }
  const shell = <path data-helmet-layer="shell" d={HELMET_SHELL} fill="var(--helmet-shell, none)" stroke="none" />;
  if (look.template === "helmet.stripe") {
    const style = choice(look.params.stripeStyle, STRIPE_STYLES, "center");
    return (
      <g>
        {shell}
        <g
          data-helmet-layer="stripe"
          data-stripe-style={style}
          stroke="var(--helmet-stripe, currentColor)"
          strokeWidth={style === "center" ? 2.4 : 1.6}
        >
          {HELMET_STRIPES[style].map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
        {visor}
      </g>
    );
  }
  if (look.template === "helmet.pattern") {
    const pattern = choice(look.params.pattern, PATTERNS, "checker");
    return (
      <g>
        {shell}
        <g data-helmet-layer="pattern" data-pattern={pattern} fill="var(--helmet-pattern, none)" stroke="none">
          {pattern === "checker" &&
            HELMET_CHECKER.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width={1.6} height={1.6} />)}
          {pattern === "star" && <path d={HELMET_STAR} />}
          {pattern === "flame" && <path d={HELMET_FLAME} />}
        </g>
        {visor}
      </g>
    );
  }
  return (
    <g>
      {shell}
      {visor}
    </g>
  );
}

function helmetStyle(look: CosmeticLook | null): CSSProperties | undefined {
  if (!look) return undefined;
  return {
    ...skinVars(look.params, {
      "--helmet-shell": "shellColor",
      "--helmet-visor": "visorColor",
      "--helmet-stripe": "stripeColor",
      "--helmet-top": "topColor",
      "--helmet-bottom": "bottomColor",
      "--helmet-pattern": "patternColor",
    }),
    ...skinVars(look.params, { color: "lineColor" }),
  };
}

/**
 * A member's helmet (spec member-cosmetics 頭盔的顯示), streamlined and seen three-quarters from the front: decorative, never the only signal. Without a
 * look (or with a template it does not know) it is the plain line helmet in the text colour; with one,
 * fill layers sit under the same outline and the outline takes the helmet's line colour. Colours only
 * reach CSS as `--helmet-*` custom properties through `skinVars()`.
 *
 * The outline never scales with the icon (`non-scaling-stroke`): 2px up to 40px, 2.5px above, so an
 * 80px avatar is not drawn with a 6.7px line. Patterns are blocks of at least two grid units, so they
 * still read at 24px.
 */
export function HelmetIcon({
  look,
  size = 24,
  className,
  ...props
}: Omit<SVGProps<SVGSVGElement>, "width" | "height"> & { look?: CosmeticLook | null; size?: number }) {
  const known = look && HELMET_TEMPLATES.includes(look.template) ? look : null;
  const line = size > 40 ? 2.5 : 2;
  // Fills are clipped to the shell, so a stripe or pattern never spills past the outline.
  const clipId = `helmet-shell-${useId()}`;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
      aria-hidden="true"
      data-helmet={known?.template}
      style={helmetStyle(known)}
      className={cn("shrink-0", className)}
    >
      {known && (
        <>
          <clipPath id={clipId}>
            <path d={HELMET_SHELL} />
          </clipPath>
          <g clipPath={`url(#${clipId})`}>
            <HelmetFill look={known} />
          </g>
        </>
      )}
      <g strokeWidth={line} vectorEffect="non-scaling-stroke" data-helmet-outline>
        <path d={HELMET_SHELL} vectorEffect="non-scaling-stroke" />
        <path d={HELMET_VISOR} vectorEffect="non-scaling-stroke" />
        <path d={HELMET_HINGE} vectorEffect="non-scaling-stroke" />
        {size > 40 && HELMET_VENTS.map((d) => <path key={d} d={d} vectorEffect="non-scaling-stroke" />)}
        {size > 40 && !paintsLowerBack(known) && (
          <path data-helmet-streamline d={HELMET_STREAMLINE} vectorEffect="non-scaling-stroke" />
        )}
      </g>
    </svg>
  );
}
