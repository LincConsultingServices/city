// Flat pictures for the "Next stage" card, drawn to sit with the game's art:
// solid shapes, no outlines thicker than the type, the building's own accent
// colour (blue in the bank) for the main shape, and the cash green for money.
import type { ReactNode } from "react";
import type { StageIconName } from "./stageIcons";

const A = "rgb(var(--c-gold))"; // the building's accent: bank blue, café gold
const SOFT = "rgb(var(--c-surface-2))";
const PAPER = "#ffffff";
const LINE = "rgb(var(--c-line))";
const GREEN = "#2f9e5b";
const GREEN_D = "#23794a";
const AMBER = "#f0a020";

const DRAW: Record<StageIconName, ReactNode> = {
  welcome: (
    <>
      <path d="M8 20 24 9l16 11v3H8z" fill={A} />
      <rect x="11" y="24" width="4" height="13" rx="1" fill={A} />
      <rect x="22" y="24" width="4" height="13" rx="1" fill={A} />
      <rect x="33" y="24" width="4" height="13" rx="1" fill={A} />
      <rect x="7" y="38" width="34" height="4" rx="1.5" fill={A} />
    </>
  ),
  map: (
    <>
      <path d="M6 12l11-4 14 4 11-4v28l-11 4-14-4-11 4z" fill={SOFT} stroke={LINE} />
      <path d="M17 8v28M31 12v28" stroke={LINE} strokeWidth="1.5" />
      <path d="M24 14c-4 0-7 3-7 7 0 5 7 12 7 12s7-7 7-12c0-4-3-7-7-7z" fill={A} />
      <circle cx="24" cy="21" r="2.6" fill={PAPER} />
    </>
  ),
  id: (
    <>
      <rect x="5" y="11" width="38" height="26" rx="4" fill={A} />
      <circle cx="16" cy="23" r="5" fill={PAPER} />
      <path d="M9 33c1-4 4-6 7-6s6 2 7 6z" fill={PAPER} />
      <rect x="26" y="19" width="12" height="3" rx="1.5" fill={PAPER} />
      <rect x="26" y="25" width="9" height="3" rx="1.5" fill={PAPER} opacity=".7" />
    </>
  ),
  card: (
    <>
      <rect x="5" y="12" width="38" height="25" rx="4" fill={A} />
      <rect x="5" y="17" width="38" height="5" fill="#0e2f57" opacity=".55" />
      <rect x="10" y="27" width="8" height="6" rx="1.5" fill={AMBER} />
      <rect x="24" y="29" width="14" height="2.5" rx="1.2" fill={PAPER} opacity=".8" />
    </>
  ),
  lock: (
    <>
      <path d="M16 21v-5a8 8 0 0 1 16 0v5" fill="none" stroke={A} strokeWidth="4" />
      <rect x="11" y="21" width="26" height="20" rx="4" fill={A} />
      <circle cx="24" cy="29" r="3" fill={PAPER} />
      <rect x="22.8" y="30" width="2.4" height="6" rx="1" fill={PAPER} />
    </>
  ),
  shield: (
    <>
      <path d="M24 5 9 11v11c0 10 7 17 15 21 8-4 15-11 15-21V11z" fill={A} />
      <path
        d="m17 24 5 5 9-10"
        fill="none"
        stroke={PAPER}
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  ticket: (
    <>
      <path d="M9 10h30v9a4 4 0 0 0 0 8v11H9V27a4 4 0 0 0 0-8z" fill={PAPER} stroke={LINE} />
      <text
        x="24"
        y="28"
        textAnchor="middle"
        fontSize="13"
        fontWeight="700"
        fill={A}
        fontFamily="system-ui, sans-serif"
      >
        A
      </text>
      <rect x="15" y="32" width="18" height="2" rx="1" fill={LINE} />
    </>
  ),
  cash: (
    <>
      <rect
        x="6"
        y="17"
        width="34"
        height="18"
        rx="3"
        fill={GREEN_D}
        transform="rotate(-8 23 26)"
      />
      <rect x="8" y="15" width="34" height="18" rx="3" fill={GREEN} />
      <circle cx="25" cy="24" r="5" fill={PAPER} opacity=".85" />
      <rect x="22" y="15" width="5" height="18" fill={PAPER} opacity=".9" />
    </>
  ),
  passbook: (
    <>
      <path
        d="M24 13c-5-3-12-3-17-1v25c5-2 12-2 17 1 5-3 12-3 17-1V12c-5-2-12-2-17 1z"
        fill={PAPER}
        stroke={A}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M24 13v25" stroke={A} strokeWidth="2.5" />
      <path
        d="M11 19h9M11 24h9M11 29h7M28 19h9M28 24h9M28 29h6"
        stroke={LINE}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </>
  ),
  cheque: (
    <>
      <rect x="4" y="13" width="40" height="22" rx="3" fill={PAPER} stroke={LINE} />
      <rect x="4" y="13" width="40" height="5" rx="2" fill={A} />
      <path d="M9 25h16M9 30h10" stroke={LINE} strokeWidth="2" strokeLinecap="round" />
      <path
        d="M29 30c2-3 3 1 5-1s2-2 5 0"
        fill="none"
        stroke={A}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </>
  ),
  clock: (
    <>
      <circle cx="24" cy="24" r="17" fill={A} />
      <circle cx="24" cy="24" r="13" fill={PAPER} />
      <path d="M24 15v10l6 4" fill="none" stroke={A} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  search: (
    <>
      <circle cx="21" cy="21" r="11" fill={SOFT} stroke={A} strokeWidth="4" />
      <path d="m29 29 10 10" stroke={A} strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  atm: (
    <>
      <rect x="9" y="6" width="30" height="36" rx="3" fill={A} />
      <rect x="13" y="10" width="22" height="12" rx="1.5" fill={PAPER} />
      <rect x="16" y="14" width="10" height="2.5" rx="1" fill={A} opacity=".6" />
      <circle cx="17" cy="28" r="1.8" fill={PAPER} />
      <circle cx="24" cy="28" r="1.8" fill={PAPER} />
      <circle cx="31" cy="28" r="1.8" fill={PAPER} />
      <rect x="15" y="34" width="18" height="3" rx="1.5" fill="#0e2f57" opacity=".6" />
    </>
  ),
  send: (
    <>
      <rect x="4" y="16" width="14" height="18" rx="3" fill={SOFT} stroke={LINE} />
      <rect x="30" y="16" width="14" height="18" rx="3" fill={SOFT} stroke={LINE} />
      <path d="M17 25h12" stroke={A} strokeWidth="4" strokeLinecap="round" />
      <path
        d="m26 19 6 6-6 6"
        fill="none"
        stroke={A}
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="11" cy="25" r="3.5" fill={GREEN} />
    </>
  ),
  check: (
    <>
      <circle cx="24" cy="24" r="18" fill={A} />
      <path
        d="m15 24 6 6 12-13"
        fill="none"
        stroke={PAPER}
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  salary: (
    <>
      <rect x="10" y="9" width="28" height="32" rx="3" fill={PAPER} stroke={LINE} />
      <rect x="10" y="9" width="28" height="7" rx="3" fill={A} />
      <path d="M15 23h18M15 28h12" stroke={LINE} strokeWidth="2" strokeLinecap="round" />
      <circle cx="31" cy="34" r="7" fill={GREEN} />
      <text
        x="31"
        y="38"
        textAnchor="middle"
        fontSize="10"
        fontWeight="700"
        fill={PAPER}
        fontFamily="system-ui, sans-serif"
      >
        $
      </text>
    </>
  ),
  chat: (
    <>
      <path
        d="M8 10h32a3 3 0 0 1 3 3v16a3 3 0 0 1-3 3H22l-8 7v-7H8a3 3 0 0 1-3-3V13a3 3 0 0 1 3-3z"
        fill={A}
      />
      <circle cx="16" cy="21" r="2.4" fill={PAPER} />
      <circle cx="24" cy="21" r="2.4" fill={PAPER} />
      <circle cx="32" cy="21" r="2.4" fill={PAPER} />
    </>
  ),
  calculator: (
    <>
      <rect x="11" y="5" width="26" height="38" rx="4" fill={A} />
      <rect x="15" y="9" width="18" height="9" rx="1.5" fill={PAPER} />
      {[0, 1, 2].map((r) =>
        [0, 1, 2].map((c) => (
          <rect
            key={`${r}${c}`}
            x={15 + c * 6.5}
            y={22 + r * 6.5}
            width="4.5"
            height="4.5"
            rx="1"
            fill={PAPER}
            opacity=".9"
          />
        )),
      )}
    </>
  ),
  grow: (
    <>
      <rect x="8" y="30" width="7" height="10" rx="1.5" fill={A} opacity=".45" />
      <rect x="19" y="23" width="7" height="17" rx="1.5" fill={A} opacity=".7" />
      <rect x="30" y="14" width="7" height="26" rx="1.5" fill={A} />
      <path
        d="M8 24 19 16l8 4 12-11"
        fill="none"
        stroke={GREEN}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M33 8h7v7"
        fill="none"
        stroke={GREEN}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  score: (
    <>
      <path
        d="M7 32a17 17 0 0 1 34 0"
        fill="none"
        stroke={SOFT}
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M7 32a17 17 0 0 1 26-14"
        fill="none"
        stroke={A}
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path d="M24 32 32 20" stroke="#0e2f57" strokeWidth="3" strokeLinecap="round" />
      <circle cx="24" cy="32" r="3.5" fill="#0e2f57" />
    </>
  ),
  loan: (
    <>
      <path
        d="M8 22c5-6 10-8 16-8s11 2 16 8"
        fill="none"
        stroke={A}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M36 16l4 6-7 1"
        fill="none"
        stroke={A}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="11" y="26" width="26" height="14" rx="3" fill={GREEN} />
      <circle cx="24" cy="33" r="3.5" fill={PAPER} opacity=".85" />
    </>
  ),
  receipt: (
    <>
      <path
        d="M11 6h26v36l-4-3-4 3-5-3-5 3-4-3-4 3z"
        fill={PAPER}
        stroke={LINE}
        strokeLinejoin="round"
      />
      <path d="M16 14h16M16 20h16M16 26h10" stroke={LINE} strokeWidth="2" strokeLinecap="round" />
      <rect x="16" y="31" width="16" height="4" rx="1.5" fill={A} />
    </>
  ),
  phone: (
    <>
      <rect x="13" y="4" width="22" height="40" rx="4" fill="#0e2f57" />
      <rect x="15.5" y="9" width="17" height="27" rx="1.5" fill={PAPER} />
      <rect x="18" y="13" width="12" height="6" rx="2" fill={A} />
      <rect x="18" y="22" width="9" height="2" rx="1" fill={LINE} />
      <circle cx="33" cy="9" r="5" fill="#d23a3a" />
      <rect x="21" y="39" width="6" height="2" rx="1" fill={PAPER} opacity=".6" />
    </>
  ),
  pen: (
    <>
      <rect x="8" y="8" width="24" height="32" rx="3" fill={PAPER} stroke={LINE} />
      <path d="M13 16h14M13 22h14M13 28h8" stroke={LINE} strokeWidth="2" strokeLinecap="round" />
      <path d="M38 14 26 34l-4 2 1-4 12-20z" fill={A} />
      <path d="m35 12 3 2" stroke="#0e2f57" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  star: (
    <>
      <circle cx="24" cy="24" r="18" fill={A} />
      <path
        d="m24 12 3.6 7.4 8.1 1.2-5.9 5.7 1.4 8.1L24 30.6l-7.2 3.8 1.4-8.1-5.9-5.7 8.1-1.2z"
        fill={AMBER}
      />
    </>
  ),
};

export function StageIcon({
  name,
  className = "h-12 w-12",
}: {
  name: StageIconName;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      {DRAW[name]}
    </svg>
  );
}
