// Ray's truck up close: what you see standing at the hatch. A drawing behind
// the talking box, in the colours of the one parked on the street.
const STRIPES = Array.from({ length: 12 }, (_, i) => i);
const BULBS = Array.from({ length: 13 }, (_, i) => i);
const MENU = ["CHIPS", "LOADED", "TOASTIE", "CANS"];

export function TruckCloseUp() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-20 grid animate-fade-in place-items-start justify-center overflow-hidden bg-scrim/50"
    >
      <svg viewBox="0 0 960 560" className="mt-[4vh] h-[72vh] w-auto max-w-none">
        <ellipse cx="480" cy="540" rx="430" ry="16" fill="#000" opacity="0.35" />
        {/* The body: cream over red, with a gold line between. */}
        <rect x="60" y="60" width="840" height="450" rx="26" fill="#f3e6cc" />
        <path d="M60 360h840v124a26 26 0 0 1-26 26H86a26 26 0 0 1-26-26z" fill="#b8463a" />
        <rect x="60" y="352" width="840" height="9" fill="#d9a441" />
        <rect x="60" y="60" width="840" height="16" rx="8" fill="#e0cfa9" />
        <text
          x="480"
          y="452"
          textAnchor="middle"
          fontSize="66"
          fontWeight="800"
          letterSpacing="8"
          fill="#fff3d8"
          fontFamily="Outfit, sans-serif"
        >
          RAY&apos;S
        </text>
        <text
          x="480"
          y="484"
          textAnchor="middle"
          fontSize="19"
          letterSpacing="5"
          fill="#ffdf9e"
          fontFamily="Outfit, sans-serif"
        >
          CHIPS AND TOASTIES
        </text>
        {/* Inside: warm, with the fryer, the hood and a shelf of sauces. */}
        <rect x="190" y="150" width="480" height="196" rx="6" fill="#4b3222" />
        <rect x="200" y="160" width="460" height="186" fill="#7a5233" />
        <rect x="200" y="160" width="460" height="60" fill="#ffcf7a" opacity="0.2" />
        <path d="M480 160h150l-22 46H502z" fill="#aab0b6" />
        <rect x="494" y="270" width="126" height="76" fill="#8c949b" />
        <rect x="506" y="258" width="44" height="20" rx="3" fill="#d9a441" />
        <rect x="562" y="258" width="44" height="20" rx="3" fill="#d9a441" />
        <rect x="222" y="226" width="136" height="7" fill="#c98f58" />
        {["#b8463a", "#d9a441", "#f3e6cc", "#7d9a55", "#b8463a"].map((c, i) => (
          <g key={i}>
            <rect x={232 + i * 25} y="198" width="14" height="28" rx="3" fill={c} />
            <rect x={236 + i * 25} y="191" width="6" height="8" fill="#3a2a20" />
          </g>
        ))}
        {/* The counter you lean on. */}
        <rect x="172" y="340" width="516" height="18" rx="5" fill="#c98f58" />
        <rect x="172" y="354" width="516" height="6" rx="3" fill="#8a5a34" />
        {/* The awning, and the lights along it. */}
        {STRIPES.map((i) => (
          <path
            key={i}
            d={`M${172 + i * 43} 92h43v52a21.5 16 0 0 1-43 0z`}
            fill={i % 2 ? "#f3e6cc" : "#b8463a"}
          />
        ))}
        <rect x="172" y="86" width="516" height="10" rx="4" fill="#8f342b" />
        <path
          d="M60 70Q270 112 480 70Q690 112 900 70"
          fill="none"
          stroke="#3a2a20"
          strokeWidth="2"
        />
        {BULBS.map((i) => {
          const x = 80 + i * 66.6;
          const y = 70 + Math.abs(Math.sin(((x - 60) / 420) * Math.PI)) * 20;
          return (
            <g key={i}>
              <circle cx={x} cy={y + 8} r="15" fill="#ffd98a" opacity="0.28" />
              <circle cx={x} cy={y + 8} r="6" fill="#ffe7ad" />
            </g>
          );
        })}
        {/* The chalk menu, screwed to the side. */}
        <rect x="722" y="142" width="148" height="196" rx="8" fill="#8a5a34" />
        <rect x="732" y="152" width="128" height="176" rx="4" fill="#2b2f2c" />
        {MENU.map((m, i) => (
          <text
            key={m}
            x="746"
            y={186 + i * 36}
            fontSize="19"
            fill="#eee7d6"
            fontFamily="Outfit, sans-serif"
          >
            {m}
          </text>
        ))}
        {["$4", "$7", "$6", "$2"].map((m, i) => (
          <text
            key={m}
            x="848"
            y={186 + i * 36}
            textAnchor="end"
            fontSize="19"
            fill="#ffdf9e"
            fontFamily="Outfit, sans-serif"
          >
            {m}
          </text>
        ))}
      </svg>
    </div>
  );
}
