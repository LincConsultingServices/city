// The city at sunrise, behind the character creator: the place you are about
// to walk into. Still, and worked out once — it is a picture, not a scene.

const W = 1600;
const H = 900;
const GROUND = 806;

/** The same skyline every time: a small repeatable sequence, not Math.random. */
function sequence(seed: number): () => number {
  let n = seed;
  return () => (n = (n * 16807) % 2147483647) / 2147483647;
}

interface Building {
  x: number;
  y: number;
  w: number;
  windows: string;
}

function skyline(seed: number, tallest: number, lit: boolean): Building[] {
  const next = sequence(seed);
  const out: Building[] = [];
  for (let x = -20; x < W;) {
    const w = Math.round(58 + next() * 84);
    const h = Math.round(tallest * (0.45 + next() * 0.55));
    const y = GROUND - h;
    let windows = "";
    if (lit)
      for (let wx = x + 12; wx < x + w - 14; wx += 22)
        for (let wy = y + 18; wy < GROUND - 24; wy += 30)
          if (next() > 0.4) windows += `M${wx} ${wy}h9v13h-9z`;
    out.push({ x, y, w, windows });
    x += w + (next() > 0.72 ? 16 : 0);
  }
  return out;
}

const FAR = skyline(991, 500, false);
const NEAR = skyline(4321, 340, true);

export function MorningCity({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMax slice"
      className={className}
    >
      <defs>
        <linearGradient id="morning-sky" x2="0" y2="1">
          <stop offset="0" stopColor="#8fc6ea" />
          <stop offset="0.5" stopColor="#fbe3c2" />
          <stop offset="0.85" stopColor="#ffc79a" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill="url(#morning-sky)" />
      <circle cx="720" cy="430" r="190" fill="#fff1c4" opacity="0.5" />
      <circle cx="720" cy="430" r="130" fill="#fff4d2" />
      {FAR.map((b) => (
        <rect key={b.x} x={b.x} y={b.y} width={b.w} height={GROUND - b.y} fill="#e2a98f" />
      ))}
      {NEAR.map((b) => (
        <g key={b.x}>
          <rect x={b.x} y={b.y} width={b.w} height={GROUND - b.y} fill="#7d87ad" />
          <path d={b.windows} fill="#ffe3a3" />
        </g>
      ))}
      <rect y={GROUND} width={W} height={H - GROUND} fill="#55607f" />
      <rect y={GROUND} width={W} height="9" fill="#c9d0de" />
    </svg>
  );
}
