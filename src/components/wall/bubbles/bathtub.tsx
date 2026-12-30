/** Heaps of foam along the rim, on a 1200 × 220 box; the ends run past it so no gap shows at the sides. */
const FOAM = [
  [130, 84, 34],
  [178, 70, 42],
  [236, 80, 36],
  [292, 66, 46],
  [352, 82, 34],
  [404, 74, 40],
  [462, 86, 30],
  [520, 78, 38],
  [580, 86, 30],
  [636, 76, 40],
  [694, 84, 32],
  [748, 70, 44],
  [808, 82, 34],
  [980, 82, 34],
  [1034, 72, 42],
  [1078, 86, 30],
] as const;

/** The lights over the foam, in turn: the same colours as the soap film. */
const LIGHTS = ["red", "violet", "blue"] as const;

/** Hazard stripes on the tub's flank, as slanted blocks from the given left edge. */
const stripes = (left: number) => [0, 1, 2, 3].map((n) => left + n * 26);

/**
 * The bath the bubbles rise from, in the look of a gaming rig: a dark wall of hexagons lit from below, and along the
 * bottom an angular tub with light strips, foam in coloured light and a duck with a headset. Decoration only: it
 * says nothing, holds still and lies behind the bubbles, which still go by the stage's edges.
 */
export function Bathtub() {
  return (
    <div aria-hidden="true" className="bath">
      <div className="bath-tiles" />
      <svg viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax meet" className="bath-tub">
        <g className="bath-metal">
          <path d="M1112 104 V24 L1096 8 H1052 L1040 20 V46 H1056 V28 L1060 24 H1090 L1096 30 V104 Z" />
          <path d="M1084 50 H1128 L1122 60 H1090 Z" />
          <path d="M196 196 H250 L232 218 H178 Z" />
          <path d="M1004 196 H950 L968 218 H1022 Z" />
        </g>
        <path className="bath-led" d="M1040 46 H1056" />
        <g className="bath-duck">
          <path d="M846 84 C842 62 862 60 874 66 C870 44 886 32 902 36 C920 40 924 60 912 70 C926 84 916 102 896 102 H866 C854 102 847 94 846 84 Z" />
          <path className="bath-duck-beak" d="M919 50 C930 48 936 52 936 56 C930 61 922 61 917 59 Z" />
          <circle className="bath-duck-eye" cx="907" cy="48" r="3" />
          <path className="bath-headset" d="M886 56 C876 36 892 27 906 33" />
          <path className="bath-headset bath-headset-mic" d="M889 62 L902 69 H911" />
          <rect className="bath-headset-cup" x="879" y="47" width="14" height="19" rx="5" />
        </g>
        <g className="bath-foam">
          {FOAM.map(([cx, cy, r], index) => (
            <circle key={cx} cx={cx} cy={cy} r={r} data-light={LIGHTS[index % LIGHTS.length]} />
          ))}
        </g>
        <path className="bath-side" d="M88 104 H1112 L1080 166 L1034 200 H166 L120 166 Z" />
        <path
          className="bath-panel"
          d="M150 124 H470 L500 154 H700 L730 124 H1050 L1030 164 L1006 182 H194 L170 164 Z"
        />
        <g className="bath-stripes">
          {[...stripes(232), ...stripes(872)].map((x) => (
            <path key={x} d={`M${x + 12} 140 h12 l-12 24 h-12 Z`} />
          ))}
        </g>
        <path className="bath-led" d="M132 172 L172 200 H1028 L1068 172" />
        <path className="bath-rim" d="M66 92 H1134 L1122 110 H78 Z" />
        <path className="bath-led" d="M78 110 H1122" />
        <image href="/brand/xpa-logo.png" x="570" y="118" width="60" height="60" />
      </svg>
    </div>
  );
}
