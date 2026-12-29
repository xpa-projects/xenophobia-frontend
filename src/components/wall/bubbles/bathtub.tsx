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

/**
 * The bath the bubbles rise from: a tiled wall, and along the bottom a tub full of foam with its tap and a duck.
 * Decoration only: it says nothing, holds still and lies behind the bubbles, which still go by the stage's edges.
 */
export function Bathtub() {
  return (
    <div aria-hidden="true" className="bath">
      <div className="bath-tiles" />
      <svg viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax meet" className="bath-tub">
        <g className="bath-metal">
          <path d="M1112 104 V34 C1112 6 1052 6 1052 34 V48 H1066 V36 C1066 24 1096 24 1096 36 V104 Z" />
          <rect x="1086" y="52" width="36" height="7" rx="3.5" />
          <path d="M190 192 C176 200 172 212 184 218 H214 C206 208 216 200 226 194 Z" />
          <path d="M1010 192 C1024 200 1028 212 1016 218 H986 C994 208 984 200 974 194 Z" />
        </g>
        <g className="bath-duck">
          <path d="M846 84 C842 62 862 60 874 66 C870 44 886 32 902 36 C920 40 924 60 912 70 C926 84 916 102 896 102 H866 C854 102 847 94 846 84 Z" />
          <path className="bath-duck-beak" d="M919 50 C930 48 936 52 936 56 C930 61 922 61 917 59 Z" />
          <circle className="bath-duck-eye" cx="905" cy="49" r="3" />
        </g>
        <g className="bath-foam">
          {FOAM.map(([cx, cy, r]) => (
            <circle key={cx} cx={cx} cy={cy} r={r} />
          ))}
        </g>
        <path className="bath-side" d="M92 104 H1108 C1100 160 1062 200 1000 200 H200 C138 200 100 160 92 104 Z" />
        <path
          className="bath-shade"
          d="M112 138 C400 196 800 196 1088 138 C1070 178 1040 200 1000 200 H200 C160 200 130 178 112 138 Z"
        />
        <rect className="bath-rim" x="70" y="92" width="1060" height="18" rx="9" />
      </svg>
    </div>
  );
}
