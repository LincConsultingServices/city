// The hair in a portrait: fourteen styles, all drawn the same way.
//
// Every one sits on the same skull (Portrait.tsx §FACE: temples at x 96 and
// 204, the crown at y 98) and keeps the same rules, so no style looks like it
// came from another drawing:
//   - it starts at the temple, in front of the ear, and has a real hairline;
//   - it rises 25 to 35 units above the skull, not a flat cap on top of it;
//   - one outline, one shadow down the right, one soft shine at the upper left,
//     and a few fine strands that follow the way the hair falls.
// `BackHair` is what falls behind the head and shoulders; `FrontHair` is drawn
// over the face and, for long styles, over the ears.
import { useId, type ReactNode } from "react";
import type { CharacterLook, HairStyle } from "./characters";
import { INK, LINE, hex, mix, shade } from "./portraitPaint";

const SHINE = 0xffe9cf;

interface Tones {
  fill: string;
  shadow: string;
  shine: string;
}

function tones(hair: number): Tones {
  return {
    fill: hex(hair),
    shadow: mix(hair, 0x120c08, 0.3),
    // Light hair is already near the shine's colour, so it is moved further.
    shine: mix(hair, SHINE, hair > 0xb00000 ? 0.5 : 0.24),
  };
}

/**
 * One mass of hair: its colour, the shadow on the side away from the light,
 * whatever is drawn inside it, and the outline last so nothing spills over it.
 */
function Mass({
  d,
  t,
  shade = SHADE_RIGHT,
  children,
}: {
  d: string;
  t: Tones;
  shade?: string;
  children?: ReactNode;
}) {
  const id = useId();
  return (
    <g>
      <clipPath id={id}>
        <path d={d} />
      </clipPath>
      <path d={d} fill={t.fill} />
      <g clipPath={`url(#${id})`}>
        <path d={shade} fill={t.shadow} opacity="0.75" />
        {children}
      </g>
      <path d={d} fill="none" stroke={INK} strokeWidth={LINE} />
    </g>
  );
}

/** Everything to the right of a curve down the head: where the light is not. */
const SHADE_RIGHT = "M182 20 C 198 60, 200 110, 190 180 L 186 420 L 300 420 L 300 20 Z";

const Strands = ({ d, o = 0.38 }: { d: string; o?: number }) => (
  <path d={d} stroke={INK} strokeWidth="2.2" fill="none" opacity={o} />
);
const Shine = ({ d, t, w = 6 }: { d: string; t: Tones; w?: number }) => (
  <path d={d} stroke={t.shine} strokeWidth={w} fill="none" />
);

/**
 * A closed outline of round bumps through `pts`, clockwise, so each bump swells
 * outwards. What curls and an afro are made of: one shape, not a pile of balls.
 */
function bumps(pts: readonly (readonly [number, number])[], swell = 0.58): string {
  const arcs = pts.map(([x, y], i) => {
    const [px, py] = pts[(i + pts.length - 1) % pts.length];
    const r = (Math.hypot(x - px, y - py) * swell).toFixed(1);
    return i === 0 ? "" : `A ${r} ${r} 0 0 1 ${x} ${y}`;
  });
  const [fx, fy] = pts[0];
  const [lx, ly] = pts[pts.length - 1];
  const r = (Math.hypot(fx - lx, fy - ly) * swell).toFixed(1);
  return `M${fx} ${fy} ${arcs.join(" ")} A ${r} ${r} 0 0 1 ${fx} ${fy} Z`;
}

// ── The shapes ───────────────────────────────────────────────────────────────

const SHORT =
  "M95 164 C 87 134, 86 100, 106 80 C 122 63, 146 58, 168 63 C 196 69, 213 92, 211 124 C 211 140, 208 153, 205 164 C 202 152, 200 142, 195 134 C 189 126, 183 119, 178 110 C 164 121, 136 127, 109 122 C 104 134, 100 148, 95 164 Z";

const SWEPT =
  "M95 164 C 87 134, 86 102, 101 82 C 114 62, 140 52, 166 56 C 196 61, 214 88, 211 124 C 211 140, 208 153, 205 164 C 202 150, 199 132, 189 118 C 178 108, 166 107, 153 110 C 139 104, 121 107, 111 119 C 103 131, 100 148, 95 164 Z";

const BUZZ =
  "M95 162 C 90 132, 92 106, 110 92 C 124 81, 138 79, 150 79 C 162 79, 176 81, 190 92 C 208 106, 210 132, 205 162 C 202 150, 200 142, 196 136 C 194 122, 186 113, 174 111 C 158 108, 142 108, 126 111 C 114 113, 106 122, 104 136 C 100 142, 98 150, 95 162 Z";

const CURLY = bumps([
  [95, 164],
  [84, 144],
  [82, 118],
  [93, 94],
  [112, 74],
  [136, 61],
  [163, 60],
  [188, 72],
  [207, 93],
  [218, 118],
  [216, 144],
  [205, 164],
  [198, 140],
  [181, 123],
  [159, 116],
  [137, 118],
  [117, 125],
  [102, 141],
]);

const AFRO = bumps([
  [90, 178],
  [72, 162],
  [62, 138],
  [61, 111],
  [69, 85],
  [84, 62],
  [106, 45],
  [132, 36],
  [160, 35],
  [187, 42],
  [210, 57],
  [228, 79],
  [238, 105],
  [239, 133],
  [230, 159],
  [210, 178],
  [203, 154],
  [195, 133],
  [175, 118],
  [150, 113],
  [125, 118],
  [105, 133],
  [97, 154],
]);

const SPIKY =
  "M95 164 C 88 138, 86 118, 93 100 L 82 84 L 102 85 L 98 60 L 120 73 L 126 45 L 143 65 L 157 39 L 168 64 L 189 47 L 190 73 L 213 65 L 206 88 L 221 97 L 210 110 C 212 130, 210 150, 205 164 C 202 150, 200 142, 195 132 L 184 113 L 176 125 L 164 110 L 153 123 L 141 109 L 129 123 L 118 112 L 106 128 C 102 140, 99 150, 95 164 Z";

/** Tall and flat on top, over sides cut down to almost nothing. */
const FADE_TOP =
  "M101 122 C 93 100, 94 74, 108 62 C 126 51, 174 51, 192 62 C 206 74, 207 100, 199 122 C 190 113, 172 109, 150 109 C 128 109, 110 113, 101 122 Z";
const FADE_SIDES =
  "M95 160 C 90 134, 92 112, 102 100 L 198 100 C 208 112, 210 134, 205 160 C 202 149, 200 142, 196 136 L 193 116 L 107 116 L 104 136 C 100 142, 98 149, 95 160 Z";

/** Pulled back off the face: what a bun and a ponytail share. */
const PULLED_BACK =
  "M95 166 C 87 134, 88 100, 106 82 C 120 68, 136 63, 151 63 C 168 63, 184 69, 196 82 C 213 100, 213 134, 205 166 C 203 146, 198 126, 182 114 C 172 107, 161 105, 150 105 C 139 105, 128 107, 118 114 C 102 126, 97 146, 95 166 Z";

/** Higher at the temples, and still a head of hair. */
const THINNING =
  "M95 164 C 88 136, 89 112, 104 96 C 116 82, 132 76, 151 76 C 170 76, 186 83, 197 96 C 211 112, 212 136, 205 164 C 202 152, 200 142, 196 134 C 196 118, 190 105, 178 97 C 170 106, 160 111, 149 111 C 138 111, 129 105, 121 97 C 110 105, 104 118, 104 134 C 100 142, 98 152, 95 164 Z";

/** Parted in the middle, falling in front of the ears on both sides. */
const LONG =
  "M150 62 C 108 58, 80 88, 78 134 C 76 178, 76 226, 84 274 C 94 280, 106 276, 110 268 C 102 232, 98 196, 101 162 C 105 134, 126 120, 150 104 C 174 120, 195 134, 199 162 C 202 196, 198 232, 190 268 C 194 276, 206 280, 216 274 C 224 226, 224 178, 222 134 C 220 88, 192 58, 150 62 Z";
const LONG_BACK =
  "M78 140 C 74 210, 74 280, 88 336 L 212 336 C 226 280, 226 210, 222 140 C 216 60, 84 60, 78 140 Z";

const BOB =
  "M150 61 C 106 58, 80 90, 79 142 C 78 180, 80 212, 90 236 C 100 246, 114 243, 118 233 C 106 208, 100 176, 103 134 C 118 126, 182 126, 197 134 C 200 176, 194 208, 182 233 C 186 243, 200 246, 210 236 C 220 212, 222 180, 221 142 C 220 90, 194 58, 150 61 Z";
const BOB_BACK =
  "M79 144 C 78 190, 82 226, 98 246 L 202 246 C 218 226, 222 190, 221 144 C 216 66, 84 66, 79 144 Z";

const WAVY =
  "M136 64 C 104 64, 82 88, 81 122 C 80 140, 70 150, 72 168 C 74 184, 84 190, 80 208 C 76 224, 72 238, 84 252 C 96 260, 110 254, 111 242 C 112 228, 102 220, 103 204 C 104 190, 98 180, 101 160 C 104 138, 116 122, 134 103 C 150 118, 182 122, 196 142 C 203 160, 196 186, 198 204 C 199 220, 188 228, 189 242 C 190 254, 204 260, 216 252 C 228 238, 224 224, 220 208 C 216 190, 226 184, 228 168 C 230 150, 220 140, 219 122 C 218 86, 186 58, 136 64 Z";
const WAVY_BACK =
  "M80 140 C 66 170, 84 196, 74 222 C 68 246, 82 268, 104 268 L 196 268 C 218 268, 232 246, 226 222 C 216 196, 234 170, 220 140 C 212 66, 88 66, 80 140 Z";

const BRAIDS_TOP =
  "M150 62 C 108 58, 82 88, 81 130 C 80 152, 82 172, 88 190 C 94 196, 102 192, 103 184 C 100 170, 99 152, 104 140 C 114 122, 132 116, 150 103 C 168 116, 186 122, 196 140 C 201 152, 200 170, 197 184 C 198 192, 206 196, 212 190 C 218 172, 220 152, 219 130 C 218 88, 192 58, 150 62 Z";

/** One plait hanging from (x, 188): crossed links, a tie, and a loose end. */
function Plait({ x, t, lean }: { x: number; t: Tones; lean: 1 | -1 }) {
  const links = [0, 1, 2, 3, 4, 5];
  const at = (i: number) => ({ cx: x + lean * i * 1.6, cy: 196 + i * 20, w: 13.5 - i * 0.7 });
  const end = at(6);
  return (
    <g>
      <path
        d={`M${end.cx - 6} ${end.cy - 8} Q ${end.cx - 11} ${end.cy + 12} ${end.cx} ${end.cy + 24} Q ${end.cx + 11} ${end.cy + 12} ${end.cx + 6} ${end.cy - 8} Z`}
        fill={t.fill}
        stroke={INK}
        strokeWidth="3.5"
      />
      {[...links].reverse().map((i) => {
        const { cx, cy, w } = at(i);
        return (
          <g key={i}>
            <path
              d={`M${cx} ${cy - 13} C ${cx + w + 3} ${cy - 13}, ${cx + w + 3} ${cy + 6}, ${cx} ${cy + 14} C ${cx - w - 3} ${cy + 6}, ${cx - w - 3} ${cy - 13}, ${cx} ${cy - 13} Z`}
              fill={x > 150 ? t.shadow : t.fill}
              stroke={INK}
              strokeWidth="3.5"
            />
            <path
              d={`M${cx - 6} ${cy - 5} Q ${cx - 5} ${cy + 3} ${cx} ${cy + 7}`}
              stroke={t.shine}
              strokeWidth="2.5"
              fill="none"
              opacity="0.8"
            />
          </g>
        );
      })}
      <rect
        x={end.cx - 7.5}
        y={end.cy - 12}
        width="15"
        height="8"
        rx="3.5"
        fill="#e2be78"
        stroke={INK}
        strokeWidth="2.5"
      />
    </g>
  );
}

// ── Behind the head ──────────────────────────────────────────────────────────

function back(style: HairStyle, t: Tones): ReactNode {
  switch (style) {
    case "long":
      return <Mass d={LONG_BACK} t={t} shade={LONG_BACK} />;
    case "bob":
      return <Mass d={BOB_BACK} t={t} shade={BOB_BACK} />;
    case "wavy":
      return <Mass d={WAVY_BACK} t={t} shade={WAVY_BACK} />;
    case "ponytail":
      // From a tie high at the back, over and down behind the shoulder.
      return (
        <g>
          <Mass
            d="M178 84 C 196 50, 238 58, 247 102 C 254 142, 244 176, 250 206 C 252 226, 262 240, 272 250 C 246 256, 222 240, 216 212 C 210 182, 216 150, 208 124 C 204 108, 194 98, 178 98 Z"
            t={t}
            shade="M232 60 C 246 120, 232 180, 240 250 L 290 250 L 290 40 Z"
          >
            <Strands d="M204 78 C 232 92, 234 140, 232 176 C 231 200, 234 218, 246 238" />
            <Shine d="M210 70 C 224 74, 234 86, 238 102" t={t} w={5} />
          </Mass>
        </g>
      );
    case "bun":
      return (
        <Mass
          d="M118 52 C 116 28, 134 16, 151 16 C 169 16, 185 28, 183 52 C 182 72, 168 82, 151 82 C 133 82, 120 72, 118 52 Z"
          t={t}
          shade="M166 10 C 176 40, 170 60, 160 90 L 200 90 L 200 10 Z"
        >
          <Strands d="M124 58 C 132 40, 152 32, 176 40 M132 70 C 142 54, 160 46, 180 54" />
          <Shine d="M130 38 Q 138 27 150 26" t={t} w={5} />
        </Mass>
      );
    default:
      return null;
  }
}

// ── Over the forehead ────────────────────────────────────────────────────────

/**
 * The skull above the hairline, for a style that lets it show, with the face's
 * own shadow carried on up it so there is no seam where the two meet.
 */
function Dome({ look }: { look: CharacterLook }) {
  return (
    <g>
      <path
        d="M100 128 C 100 98, 122 84, 150 84 C 178 84, 200 98, 200 128 Z"
        fill={hex(look.skin)}
      />
      <path
        d="M170 84 Q 178 106 182.5 128 L 200 128 C 200 104, 188 90, 170 84 Z"
        fill={shade(look.skin, 0.82)}
        opacity="0.7"
      />
    </g>
  );
}

function front(look: CharacterLook, t: Tones): ReactNode {
  switch (look.hairStyle) {
    case "short":
      return (
        <Mass d={SHORT} t={t}>
          {/* Swept across from a part on the far side. */}
          <Strands d="M178 110 C 172 94, 152 82, 126 84 M172 114 C 158 102, 136 98, 110 104 M178 110 C 184 98, 194 96, 206 106" />
          <Shine d="M112 94 Q 126 76 150 72" t={t} />
        </Mass>
      );
    case "swept":
      return (
        <Mass d={SWEPT} t={t}>
          {/* Combed up and back from the hairline. */}
          <Strands d="M114 118 C 112 96, 124 80, 146 70 M132 108 C 132 92, 146 78, 168 72 M153 110 C 156 96, 170 86, 188 84 M174 110 C 180 102, 190 100, 202 106" />
          <Shine d="M104 100 Q 112 78 134 66" t={t} />
        </Mass>
      );
    case "buzz":
      return (
        <Mass d={BUZZ} t={{ ...t, fill: mix(look.hair, look.skin, 0.16) }}>
          {/* Too short to have strands: a soft edge where it meets the skin. */}
          <path
            d="M104 136 C 106 122, 114 113, 126 111 C 142 108, 158 108, 174 111 C 186 113, 194 122, 196 136"
            stroke={mix(look.hair, look.skin, 0.4)}
            strokeWidth="6"
            fill="none"
            opacity="0.3"
          />
          <Shine d="M114 100 Q 128 88 146 87" t={t} w={5} />
        </Mass>
      );
    case "spiky":
      return (
        <Mass d={SPIKY} t={t}>
          <Strands d="M112 108 C 108 96, 104 86, 102 74 M130 106 C 128 90, 128 76, 129 62 M150 104 C 152 88, 154 72, 157 58 M170 106 C 174 92, 180 78, 186 66 M188 112 C 194 100, 202 88, 208 78" />
          <Shine d="M108 98 Q 110 88 116 82 M133 82 Q 136 76 141 73" t={t} w={5} />
        </Mass>
      );
    case "fade":
      return (
        <g>
          <Mass d={FADE_SIDES} t={{ ...t, fill: mix(look.hair, look.skin, 0.42) }} />
          <Mass d={FADE_TOP} t={t}>
            <Strands d="M116 108 C 113 94, 115 80, 122 68 M138 104 C 136 90, 138 76, 142 64 M162 104 C 164 90, 164 76, 162 64 M184 108 C 188 94, 187 80, 182 68" />
            <Shine d="M108 94 Q 109 78 122 70" t={t} />
          </Mass>
        </g>
      );
    case "curly":
      return (
        <Mass d={CURLY} t={t}>
          <Strands
            d="M100 112 q 8 -12 18 -3 q 4 9 -6 10 M124 88 q 9 -12 19 -2 q 3 9 -7 9 M156 84 q 10 -10 19 1 q 2 9 -8 8 M184 104 q 11 -8 17 4 q 0 9 -9 7 M138 108 q 9 -9 17 0 M168 108 q 8 -8 15 1 M94 138 q 7 -9 14 -1 M196 134 q 8 -7 13 1"
            o={0.5}
          />
          <Shine d="M98 98 q 6 -10 14 -14 M122 76 q 8 -6 16 -7" t={t} w={5} />
        </Mass>
      );
    case "afro":
      return (
        <Mass d={AFRO} t={t} shade="M196 20 C 222 70, 220 130, 196 190 L 260 190 L 260 20 Z">
          <Strands
            d="M88 104 q 6 -8 13 0 M108 76 q 6 -8 13 0 M138 60 q 6 -8 13 0 M170 66 q 6 -8 13 0 M198 92 q 6 -8 13 0 M128 92 q 6 -8 13 0 M160 92 q 6 -8 13 0 M84 136 q 6 -8 13 0 M206 128 q 6 -8 13 0 M108 108 q 6 -8 13 0 M184 112 q 6 -8 13 0"
            o={0.45}
          />
          <Shine d="M78 98 q 6 -22 22 -36 M108 54 q 10 -8 22 -10" t={t} />
        </Mass>
      );
    case "receding":
      return (
        <g>
          <Dome look={look} />
          <Mass d={THINNING} t={t}>
            <Strands d="M130 102 C 130 92, 140 86, 152 84 M149 110 C 150 98, 160 92, 172 90" />
            <Shine d="M110 100 Q 120 88 136 84" t={t} w={5} />
          </Mass>
        </g>
      );
    case "bun":
      return (
        <Mass d={PULLED_BACK} t={t}>
          <Strands d="M112 118 C 116 96, 130 80, 146 70 M136 106 C 138 92, 144 80, 150 70 M164 106 C 162 92, 158 80, 154 70 M188 118 C 184 96, 172 80, 158 70" />
          <Shine d="M108 98 Q 116 82 132 74" t={t} />
        </Mass>
      );
    case "ponytail":
      return (
        <Mass d={PULLED_BACK} t={t}>
          <Strands d="M110 122 C 118 98, 148 82, 190 82 M130 108 C 142 94, 164 86, 194 88 M156 105 C 168 96, 182 92, 200 96" />
          <Shine d="M108 98 Q 118 80 138 73" t={t} />
        </Mass>
      );
    case "long":
      return (
        <Mass d={LONG} t={t}>
          <Strands d="M150 66 L 150 102 M136 82 C 104 104, 90 140, 90 184 C 90 214, 92 240, 97 264 M164 82 C 196 104, 210 140, 210 184 C 210 214, 208 240, 203 264" />
          <Shine d="M94 122 C 100 100, 114 84, 130 76" t={t} />
        </Mass>
      );
    case "bob":
      return (
        <Mass d={BOB} t={t}>
          {/* A full fringe, cut just clear of the brows. */}
          <Strands d="M126 98 C 122 108, 120 118, 119 128 M150 94 L 150 127 M174 98 C 178 108, 180 118, 181 128 M92 150 C 90 186, 94 212, 103 232 M208 150 C 210 186, 206 212, 197 232" />
          <Shine d="M98 116 C 106 94, 126 78, 152 76" t={t} />
        </Mass>
      );
    case "wavy":
      return (
        <Mass d={WAVY} t={t}>
          <Strands d="M136 68 L 134 102 M122 84 C 98 104, 94 132, 90 152 C 84 170, 94 184, 92 202 C 88 220, 88 234, 96 246 M150 84 C 184 92, 206 112, 208 142 C 212 164, 206 180, 209 200 C 212 220, 210 234, 204 246" />
          <Shine d="M94 116 C 100 98, 110 86, 122 78" t={t} />
        </Mass>
      );
    case "braids":
      return (
        <g>
          <Plait x={93} t={t} lean={-1} />
          <Plait x={207} t={t} lean={1} />
          <Mass d={BRAIDS_TOP} t={t}>
            <Strands d="M150 66 L 150 101 M136 80 C 108 100, 94 128, 93 162 M164 80 C 192 100, 206 128, 207 162" />
            <Shine d="M96 118 C 102 98, 116 82, 132 75" t={t} />
          </Mass>
        </g>
      );
  }
}

// ── Under a hat ──────────────────────────────────────────────────────────────

/** What pushes out at the sides from under a hat, for hair with any size to it. */
const PUFF_BIG = bumps([
  [102, 168],
  [86, 178],
  [70, 170],
  [62, 152],
  [66, 133],
  [82, 118],
  [106, 116],
  [104, 144],
]);
const PUFF_SMALL = bumps([
  [101, 162],
  [89, 162],
  [82, 148],
  [83, 132],
  [94, 118],
  [106, 118],
  [104, 142],
]);

const mirrored = "translate(300 0) scale(-1 1)";

/**
 * A hat presses the hair flat, so only what is below its band shows: nothing
 * stands up above a cap, and an afro comes out at the sides in two puffs.
 */
function underHat(look: CharacterLook, t: Tones, hair: ReactNode, id: string): ReactNode {
  if (look.hairStyle === "afro" || look.hairStyle === "curly") {
    const d = look.hairStyle === "afro" ? PUFF_BIG : PUFF_SMALL;
    return (
      <g>
        <Mass d={d} t={t} shade="" />
        <g transform={mirrored}>
          <Mass d={d} t={t} shade={d} />
        </g>
      </g>
    );
  }
  return (
    <g>
      <clipPath id={id}>
        <rect x="0" y={look.hat === "cap" ? 121 : 108} width="300" height="300" />
      </clipPath>
      <g clipPath={`url(#${id})`}>{hair}</g>
    </g>
  );
}

export function BackHair({ look }: { look: CharacterLook }) {
  const id = useId();
  const t = tones(look.hair);
  const hair = back(look.hairStyle, t);
  // A ponytail comes out below the hat at the back, so it is lowered, not cut.
  if (look.hat && look.hairStyle === "ponytail") return <g transform="translate(-14 44)">{hair}</g>;
  if (look.hat && hair) return underHat(look, t, hair, id);
  return <>{hair}</>;
}

export function FrontHair({ look }: { look: CharacterLook }) {
  const id = useId();
  const t = tones(look.hair);
  const hair = front(look, t);
  return <>{look.hat ? underHat(look, t, hair, id) : hair}</>;
}
