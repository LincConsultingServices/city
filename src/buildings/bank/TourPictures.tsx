// The bank's places drawn up close, with numbered badges on their parts. The
// numbers match the parts listed in places.ts, in the same order. Rosa's tour
// uses the same pictures without the badges: it lists no parts.
//
// Flat drawings in the bank's own colours, on a 320 × 220 canvas.
import type { ReactNode } from "react";

const BLUE = "#1666c5";
const NAVY = "#0f2a4a";
const SKY = "#dbe8f8";
const SAND = "#efe2c8";
const WOOD = "#c99a6b";
const WOOD_D = "#a87a4f";
const STEEL = "#c9ced6";
const STEEL_D = "#9aa1ab";
const PAPER = "#fbfaf6";
const GREEN = "#3fa65a";
const AMBER = "#f08c00";
const INK = "#22252c";
const SCREEN = "#0e2a3a";
const GLOW = "#bfeaf5";

/** A numbered badge on a part. */
function N({ n, x, y }: { n: number; x: number; y: number }) {
  return (
    <g data-badge>
      <circle cx={x} cy={y} r={11} fill={AMBER} stroke="#fff" strokeWidth={2.5} />
      <text
        x={x}
        y={y + 4.2}
        textAnchor="middle"
        fontSize={12}
        fontWeight={700}
        fill="#fff"
        fontFamily="system-ui, sans-serif"
      >
        {n}
      </text>
    </g>
  );
}

/** A small person, from the waist up, in the bank's uniform. */
function Person({
  x,
  y,
  skin = "#b07a52",
  hair = "#2a1d16",
  coat = NAVY,
  s = 1,
}: {
  x: number;
  y: number;
  skin?: string;
  hair?: string;
  coat?: string;
  s?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-26 46 Q-26 14 0 12 Q26 14 26 46 Z" fill={coat} />
      <path d="M-6 14 L0 26 L6 14 Z" fill="#fff" />
      <rect x={-5} y={4} width={10} height={10} fill={skin} />
      <circle cx={0} cy={-6} r={14} fill={skin} />
      <path d="M-14 -8 Q-14 -24 0 -24 Q14 -24 14 -8 Q8 -16 0 -16 Q-8 -16 -14 -8 Z" fill={hair} />
      <circle cx={-5} cy={-5} r={1.6} fill={INK} />
      <circle cx={5} cy={-5} r={1.6} fill={INK} />
      <path d="M-4 2 Q0 5 4 2" stroke={INK} strokeWidth={1.4} fill="none" />
    </g>
  );
}

function Txt({
  x,
  y,
  children,
  size = 10,
  fill = INK,
  weight = 600,
  anchor = "middle",
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  fill?: string;
  weight?: number;
  anchor?: "start" | "middle" | "end";
}) {
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontWeight={weight}
      fill={fill}
      textAnchor={anchor}
      fontFamily="system-ui, sans-serif"
    >
      {children}
    </text>
  );
}

/** The floor and back wall every picture sits on. */
function Room({ children }: { children: ReactNode }) {
  return (
    <>
      <rect x={0} y={0} width={320} height={220} fill={SKY} />
      <rect x={0} y={170} width={320} height={50} fill={SAND} />
      <rect x={0} y={166} width={320} height={6} fill={BLUE} opacity={0.25} />
      {children}
    </>
  );
}

const PICTURES: Record<string, () => ReactNode> = {
  st_welcome: () => (
    <Room>
      <rect x={196} y={22} width={92} height={58} rx={6} fill={PAPER} stroke={STEEL_D} />
      <Txt x={242} y={40} size={10}>
        TODAY
      </Txt>
      <rect x={208} y={48} width={68} height={4} rx={2} fill={STEEL} />
      <rect x={208} y={58} width={56} height={4} rx={2} fill={STEEL} />
      <rect x={208} y={68} width={62} height={4} rx={2} fill={STEEL} />
      <rect x={30} y={26} width={84} height={30} rx={8} fill={BLUE} />
      <Txt x={72} y={46} size={14} fill="#fff" weight={700}>
        ? Help
      </Txt>
      <Person x={160} y={102} skin="#a8714d" hair="#3a2418" s={1.2} />
      <path d="M40 150 L280 150 L270 196 L50 196 Z" fill={WOOD} />
      <rect x={34} y={140} width={252} height={14} rx={4} fill={WOOD_D} />
      <rect x={34} y={140} width={252} height={5} rx={2} fill={BLUE} />
      <Txt x={160} y={180} size={12} fill="#fff" weight={700}>
        WELCOME
      </Txt>
      <N n={1} x={196} y={92} />
      <N n={2} x={122} y={30} />
      <N n={3} x={294} y={24} />
    </Room>
  ),
  st_token: () => (
    <Room>
      <rect
        x={176}
        y={20}
        width={128}
        height={44}
        rx={6}
        fill={SCREEN}
        stroke={NAVY}
        strokeWidth={3}
      />
      <Txt x={240} y={38} size={9} fill={GLOW}>
        NOW SERVING
      </Txt>
      <Txt x={240} y={56} size={15} fill="#fff" weight={800}>
        A-045 → 1
      </Txt>
      <rect x={60} y={40} width={96} height={150} rx={12} fill={BLUE} />
      <rect x={70} y={52} width={76} height={34} rx={4} fill={SCREEN} />
      <Txt x={108} y={74} size={10} fill={GLOW}>
        TAKE A TICKET
      </Txt>
      <rect x={72} y={98} width={34} height={30} rx={6} fill="#fff" />
      <Txt x={89} y={119} size={16} fill={BLUE} weight={800}>
        A
      </Txt>
      <rect x={110} y={98} width={34} height={30} rx={6} fill="#fff" />
      <Txt x={127} y={119} size={16} fill={BLUE} weight={800}>
        B
      </Txt>
      <rect x={80} y={142} width={56} height={6} rx={3} fill={NAVY} />
      <rect x={88} y={146} width={40} height={30} rx={2} fill={PAPER} stroke={STEEL_D} />
      <Txt x={108} y={165} size={10} weight={800}>
        A-045
      </Txt>
      <N n={1} x={64} y={112} />
      <N n={2} x={154} y={112} />
      <N n={3} x={150} y={160} />
      <N n={4} x={176} y={22} />
    </Room>
  ),
  st_forms: () => (
    <Room>
      <path d="M20 150 L300 150 L290 200 L30 200 Z" fill={WOOD} />
      <rect x={34} y={28} width={252} height={124} rx={4} fill={PAPER} stroke={STEEL_D} />
      <Txt x={60} y={48} size={11} anchor="start" fill={BLUE} weight={800}>
        DEPOSIT SLIP
      </Txt>
      <rect x={196} y={36} width={78} height={16} rx={3} fill={SKY} />
      <Txt x={235} y={48} size={9} fill={BLUE}>
        WITHDRAWAL
      </Txt>
      <Txt x={48} y={72} size={9} anchor="start" fill={STEEL_D}>
        Date 14 / 06 · Account no. 4021 7788
      </Txt>
      <rect x={48} y={82} width={76} height={20} rx={3} fill="#fff" stroke={STEEL_D} />
      <Txt x={86} y={96} size={12} weight={800}>
        $40.00
      </Txt>
      <rect x={134} y={82} width={140} height={20} rx={3} fill="#fff" stroke={STEEL_D} />
      <Txt x={204} y={96} size={9.5}>
        forty dollars only
      </Txt>
      <path d="M150 132 q8 -14 16 0 t16 0 t14 -6" stroke={NAVY} strokeWidth={2} fill="none" />
      <rect x={140} y={136} width={120} height={1.5} fill={STEEL_D} />
      <Txt x={200} y={147} size={8} fill={STEEL_D}>
        signature
      </Txt>
      <N n={1} x={46} y={30} />
      <N n={2} x={284} y={36} />
      <N n={3} x={86} y={118} />
      <N n={4} x={204} y={118} />
      <N n={5} x={276} y={130} />
    </Room>
  ),
  st_dropbox: () => (
    <Room>
      <rect x={96} y={36} width={128} height={150} rx={10} fill={BLUE} />
      <rect x={110} y={64} width={100} height={10} rx={5} fill={NAVY} />
      <rect x={118} y={96} width={84} height={26} rx={4} fill="#fff" />
      <Txt x={160} y={114} size={11} fill={BLUE} weight={800}>
        CHEQUES ONLY
      </Txt>
      <rect x={136} y={140} width={48} height={8} rx={4} fill={NAVY} opacity={0.5} />
      <g transform="translate(206 20) rotate(14)">
        <rect x={0} y={0} width={70} height={40} rx={3} fill={PAPER} stroke={STEEL_D} />
        <Txt x={35} y={18} size={8} fill={STEEL_D}>
          Acct no.
        </Txt>
        <Txt x={35} y={30} size={9} weight={800}>
          4021 7788
        </Txt>
      </g>
      <N n={1} x={98} y={68} />
      <N n={2} x={286} y={46} />
      <N n={3} x={226} y={108} />
    </Room>
  ),
  st_atm: () => (
    <Room>
      <rect x={70} y={14} width={180} height={188} rx={12} fill={STEEL} />
      <rect
        x={96}
        y={26}
        width={104}
        height={64}
        rx={4}
        fill={SCREEN}
        stroke="#5d6470"
        strokeWidth={3}
      />
      <Txt x={148} y={54} size={9} fill={GLOW}>
        SELECT A SERVICE
      </Txt>
      <Txt x={148} y={70} size={8} fill={GLOW}>
        WITHDRAW CASH ▸
      </Txt>
      {[34, 50, 66, 82].map((y) => (
        <g key={y}>
          <rect x={80} y={y - 5} width={12} height={9} rx={2} fill="#eef0f3" stroke={STEEL_D} />
          <rect x={204} y={y - 5} width={12} height={9} rx={2} fill="#eef0f3" stroke={STEEL_D} />
        </g>
      ))}
      <rect x={210} y={100} width={30} height={22} rx={3} fill="#3a404b" />
      <rect x={214} y={110} width={22} height={3} fill="#0c0e12" />
      <rect x={210} y={128} width={30} height={10} rx={2} fill="#3a404b" />
      <rect x={96} y={100} width={104} height={58} rx={6} fill={STEEL_D} />
      {[0, 1, 2].map((r) =>
        [0, 1, 2].map((c) => (
          <rect
            key={`${r}${c}`}
            x={104 + c * 22}
            y={106 + r * 16}
            width={18}
            height={12}
            rx={2}
            fill="#f1f3f6"
          />
        )),
      )}
      <rect x={172} y={106} width={20} height={12} rx={2} fill="#d33a2f" />
      <rect x={172} y={122} width={20} height={12} rx={2} fill="#f0c330" />
      <rect x={172} y={138} width={20} height={12} rx={2} fill={GREEN} />
      <rect x={104} y={168} width={112} height={14} rx={3} fill="#2a2f38" />
      <rect x={124} y={160} width={72} height={12} rx={2} fill="#cfe6c9" stroke="#3f7a4a" />
      <N n={1} x={96} y={24} />
      <N n={2} x={68} y={58} />
      <N n={3} x={258} y={110} />
      <N n={4} x={86} y={130} />
      <N n={5} x={232} y={176} />
      <N n={6} x={258} y={134} />
    </Room>
  ),
  st_printer: () => (
    <Room>
      <rect x={62} y={50} width={160} height={136} rx={12} fill={STEEL} />
      <rect x={82} y={66} width={70} height={36} rx={4} fill={SCREEN} />
      <Txt x={117} y={88} size={9} fill={GLOW}>
        PRINTING…
      </Txt>
      <rect x={80} y={120} width={124} height={10} rx={5} fill="#2a2f38" />
      <g transform="translate(176 96) rotate(-10)">
        <rect x={0} y={0} width={124} height={76} rx={3} fill={PAPER} stroke={STEEL_D} />
        <rect x={0} y={0} width={124} height={14} fill={BLUE} />
        <Txt x={62} y={10} size={7.5} fill="#fff">
          DATE · DETAILS · IN · OUT · BALANCE
        </Txt>
        <Txt x={6} y={30} size={7.5} anchor="start">
          14/06 Deposit 40 · · 40
        </Txt>
        <rect x={2} y={38} width={120} height={14} fill="#fff3d6" />
        <Txt x={6} y={48} size={7.5} anchor="start" weight={800}>
          15/06 Interest 1 · · 41
        </Txt>
      </g>
      <N n={1} x={74} y={126} />
      <N n={2} x={82} y={62} />
      <N n={3} x={296} y={128} />
    </Room>
  ),
  st_rates: () => (
    <Room>
      <rect x={24} y={16} width={198} height={150} rx={8} fill={NAVY} />
      <Txt x={123} y={36} size={11} fill="#fff" weight={800}>
        TODAY&apos;S RATES · PER MONTH
      </Txt>
      {[
        ["Savings", "1%"],
        ["Fixed 3 / 6 / 12 mo", "1.5 · 2 · 2.5%"],
        ["Loans (by score)", "1.5% – 3%"],
      ].map(([a, b], i) => (
        <g key={a}>
          <rect x={36} y={50 + i * 36} width={174} height={28} rx={4} fill="#163a63" />
          <Txt x={44} y={68 + i * 36} size={9.5} fill={GLOW} anchor="start">
            {a}
          </Txt>
          <Txt x={202} y={68 + i * 36} size={10} fill="#fff" anchor="end" weight={800}>
            {b}
          </Txt>
        </g>
      ))}
      <rect x={236} y={60} width={64} height={106} rx={4} fill={WOOD} />
      {[0, 1, 2].map((i) => (
        <rect
          key={i}
          x={244}
          y={70 + i * 30}
          width={48}
          height={22}
          rx={2}
          fill={[BLUE, GREEN, AMBER][i]}
        />
      ))}
      <N n={1} x={24} y={64} />
      <N n={2} x={24} y={100} />
      <N n={3} x={24} y={136} />
      <N n={4} x={300} y={60} />
    </Room>
  ),
  st_manager: () => (
    <Room>
      <rect x={14} y={10} width={292} height={156} fill="#fff" opacity={0.45} stroke={BLUE} />
      <rect x={20} y={18} width={96} height={18} rx={4} fill={BLUE} />
      <Txt x={68} y={31} size={9} fill="#fff">
        Branch Manager
      </Txt>
      <Person x={180} y={86} skin="#e0b48f" hair="#d9d9d9" s={1.15} />
      <path d="M70 140 L290 140 L280 196 L80 196 Z" fill={WOOD_D} />
      <rect x={64} y={130} width={232} height={14} rx={3} fill={WOOD} />
      <g transform="translate(96 108) rotate(-6)">
        <rect x={0} y={0} width={52} height={30} rx={2} fill={PAPER} stroke={STEEL_D} />
        <rect x={6} y={6} width={34} height={3} fill={STEEL} />
        <rect x={6} y={13} width={40} height={3} fill={STEEL} />
        <rect x={6} y={20} width={28} height={3} fill={STEEL} />
      </g>
      <N n={1} x={216} y={70} />
      <N n={2} x={278} y={128} />
      <N n={3} x={96} y={98} />
    </Room>
  ),
  st_window1: () => (
    <Room>
      <rect x={0} y={20} width={320} height={110} fill="#fff" opacity={0.5} />
      <rect x={110} y={24} width={100} height={22} rx={4} fill={BLUE} />
      <Txt x={160} y={39} size={11} fill="#fff" weight={800}>
        1 · CASH
      </Txt>
      <Person x={160} y={86} skin="#e7c09c" hair="#1d1612" s={1.1} />
      <path d="M0 130 L320 130 L320 200 L0 200 Z" fill={WOOD} />
      <rect x={0} y={124} width={320} height={10} fill={WOOD_D} />
      <rect x={120} y={128} width={80} height={12} rx={3} fill="#2a2f38" />
      <rect x={130} y={118} width={40} height={14} rx={2} fill="#cfe6c9" stroke="#3f7a4a" />
      <g transform="translate(224 150) rotate(8)">
        <rect x={0} y={0} width={54} height={36} rx={2} fill={PAPER} stroke={STEEL_D} />
        <Txt x={27} y={14} size={7} fill={BLUE}>
          RECEIPT
        </Txt>
        <Txt x={27} y={27} size={8} weight={800}>
          $40.00
        </Txt>
      </g>
      <N n={1} x={196} y={72} />
      <N n={2} x={222} y={34} />
      <N n={3} x={110} y={146} />
      <N n={4} x={290} y={150} />
    </Room>
  ),
  st_window2: () => (
    <Room>
      <rect x={0} y={20} width={320} height={110} fill="#fff" opacity={0.5} />
      <rect x={70} y={24} width={150} height={22} rx={4} fill={BLUE} />
      <Txt x={145} y={39} size={10} fill="#fff" weight={800}>
        2 · CHEQUES &amp; PASSBOOKS
      </Txt>
      <rect x={236} y={24} width={68} height={22} rx={4} fill={STEEL_D} />
      <Txt x={270} y={39} size={10} fill="#fff">
        3 · Closed
      </Txt>
      <Person x={140} y={86} skin="#8a5a3c" hair="#111" s={1.1} />
      <path d="M0 130 L320 130 L320 200 L0 200 Z" fill={WOOD} />
      <rect x={0} y={124} width={320} height={10} fill={WOOD_D} />
      <g transform="translate(40 146) rotate(-4)">
        <rect x={0} y={0} width={110} height={44} rx={2} fill="#eaf2fb" stroke={STEEL_D} />
        <Txt x={6} y={14} size={7.5} anchor="start">
          Pay Asha Rao
        </Txt>
        <Txt x={104} y={14} size={8} anchor="end" weight={800}>
          $150
        </Txt>
        <Txt x={6} y={28} size={7} anchor="start" fill={STEEL_D}>
          one hundred and fifty only
        </Txt>
        <path d="M60 38 q6 -8 12 0 t12 0" stroke={NAVY} strokeWidth={1.5} fill="none" />
      </g>
      <rect x={196} y={148} width={60} height={42} rx={3} fill={BLUE} />
      <Txt x={226} y={172} size={8} fill="#fff" weight={800}>
        PASSBOOK
      </Txt>
      <N n={1} x={176} y={72} />
      <N n={2} x={36} y={146} />
      <N n={3} x={266} y={148} />
    </Room>
  ),
  st_accounts: () => (
    <Room>
      <Person x={232} y={90} skin="#6e4a33" hair="#111" s={1.1} />
      <path d="M20 140 L300 140 L290 200 L30 200 Z" fill={WOOD_D} />
      <rect x={14} y={130} width={292} height={14} rx={3} fill={WOOD} />
      <g transform="translate(26 60) rotate(-6)">
        <rect x={0} y={0} width={84} height={52} rx={6} fill="#fff" stroke={STEEL_D} />
        <rect x={0} y={0} width={84} height={14} rx={6} fill={GREEN} />
        <Txt x={42} y={10} size={7.5} fill="#fff">
          CITY ID
        </Txt>
        <circle cx={18} cy={32} r={9} fill={STEEL} />
        <rect x={34} y={24} width={40} height={4} fill={STEEL} />
        <rect x={34} y={34} width={30} height={4} fill={STEEL} />
      </g>
      <rect x={122} y={40} width={68} height={86} rx={2} fill={PAPER} stroke={STEEL_D} />
      <Txt x={156} y={54} size={7.5} fill={BLUE}>
        APPLICATION
      </Txt>
      {[64, 76, 88, 100].map((y) => (
        <rect key={y} x={130} y={y} width={52} height={4} fill={STEEL} />
      ))}
      <path d="M134 116 q5 -8 10 0 t10 0" stroke={NAVY} strokeWidth={1.5} fill="none" />
      <rect x={66} y={150} width={78} height={46} rx={6} fill={BLUE} />
      <rect x={76} y={160} width={18} height={13} rx={2} fill="#f0c330" />
      <Txt x={105} y={190} size={8} fill="#fff">
        •••• 4826
      </Txt>
      <rect x={200} y={150} width={58} height={44} rx={6} fill="#3a404b" />
      {[0, 1, 2].map((c) => (
        <rect key={c} x={208 + c * 16} y={160} width={12} height={9} rx={2} fill="#eef0f3" />
      ))}
      {[0, 1, 2].map((c) => (
        <rect key={c} x={208 + c * 16} y={174} width={12} height={9} rx={2} fill="#eef0f3" />
      ))}
      <N n={1} x={24} y={56} />
      <N n={2} x={196} y={40} />
      <N n={3} x={58} y={148} />
      <N n={4} x={266} y={150} />
    </Room>
  ),
  st_savings: () => (
    <Room>
      <rect x={24} y={22} width={150} height={104} rx={8} fill="#fff" stroke={STEEL_D} />
      <Txt x={36} y={40} size={9} anchor="start" fill={STEEL_D}>
        $200 for 12 months
      </Txt>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <rect
          key={i}
          x={36 + i * 16}
          y={116 - (14 + i * i * 1.1 + i * 4)}
          width={11}
          height={14 + i * i * 1.1 + i * 4}
          rx={2}
          fill={i === 7 ? GREEN : BLUE}
        />
      ))}
      <rect x={196} y={24} width={100} height={70} rx={8} fill="#3a404b" />
      <rect x={204} y={32} width={84} height={18} rx={3} fill={SCREEN} />
      <Txt x={284} y={45} size={10} fill={GLOW} anchor="end" weight={800}>
        $253
      </Txt>
      {[0, 1, 2, 3].map((c) => (
        <rect key={c} x={206 + c * 21} y={58} width={16} height={12} rx={2} fill="#eef0f3" />
      ))}
      {[0, 1, 2, 3].map((c) => (
        <rect key={c} x={206 + c * 21} y={74} width={16} height={12} rx={2} fill="#eef0f3" />
      ))}
      <rect x={30} y={140} width={118} height={50} rx={6} fill={PAPER} stroke={BLUE} />
      <Txt x={89} y={162} size={9.5} fill={BLUE} weight={800}>
        FIXED
      </Txt>
      <Txt x={89} y={178} size={8}>
        one sum · set time
      </Txt>
      <rect x={172} y={140} width={118} height={50} rx={6} fill={PAPER} stroke={GREEN} />
      <Txt x={231} y={162} size={9.5} fill={GREEN} weight={800}>
        RECURRING
      </Txt>
      <Txt x={231} y={178} size={8}>
        same amount monthly
      </Txt>
      <N n={1} x={298} y={24} />
      <N n={2} x={24} y={22} />
      <N n={3} x={30} y={140} />
      <N n={4} x={290} y={140} />
    </Room>
  ),
  st_loans: () => (
    <Room>
      <g transform="translate(96 110)">
        <path d="M-70 0 A70 70 0 0 1 70 0" stroke={STEEL} strokeWidth={18} fill="none" />
        <path d="M-70 0 A70 70 0 0 1 -35 -60.6" stroke="#d33a2f" strokeWidth={18} fill="none" />
        <path d="M-35 -60.6 A70 70 0 0 1 35 -60.6" stroke="#f0c330" strokeWidth={18} fill="none" />
        <path d="M35 -60.6 A70 70 0 0 1 70 0" stroke={GREEN} strokeWidth={18} fill="none" />
        <line x1={0} y1={0} x2={26} y2={-50} stroke={NAVY} strokeWidth={4} strokeLinecap="round" />
        <circle cx={0} cy={0} r={6} fill={NAVY} />
        <Txt x={0} y={26} size={16} weight={800}>
          640
        </Txt>
        <Txt x={-70} y={22} size={8} fill={STEEL_D}>
          300
        </Txt>
        <Txt x={70} y={22} size={8} fill={STEEL_D}>
          900
        </Txt>
      </g>
      <rect x={190} y={24} width={110} height={96} rx={4} fill={PAPER} stroke={STEEL_D} />
      <Txt x={245} y={40} size={9} fill={BLUE} weight={800}>
        LOAN QUOTE
      </Txt>
      <Txt x={198} y={58} size={8} anchor="start">
        You borrow $500
      </Txt>
      <Txt x={198} y={74} size={8} anchor="start">
        You pay back $546
      </Txt>
      <Txt x={198} y={90} size={8} anchor="start" fill={STEEL_D}>
        Interest: $46
      </Txt>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect
          key={i}
          x={190 + i * 18}
          y={146}
          width={14}
          height={30}
          rx={2}
          fill={i < 2 ? GREEN : STEEL}
        />
      ))}
      <Txt x={245} y={192} size={8} fill={STEEL_D}>
        6 monthly instalments
      </Txt>
      <N n={1} x={20} y={84} />
      <N n={2} x={300} y={24} />
      <N n={3} x={180} y={146} />
    </Room>
  ),
  st_guard: () => (
    <Room>
      <Person x={92} y={92} skin="#6b4630" hair="#111" coat="#1b1f27" s={1.25} />
      <rect x={66} y={60} width={52} height={10} rx={3} fill="#1b1f27" />
      <rect x={176} y={70} width={112} height={78} rx={8} fill={STEEL_D} />
      {[0, 1, 2].map((r) =>
        [0, 1, 2].map((c) => (
          <rect
            key={`${r}${c}`}
            x={190 + c * 26}
            y={80 + r * 20}
            width={20}
            height={14}
            rx={2}
            fill="#f1f3f6"
          />
        )),
      )}
      <path d="M170 150 Q200 92 262 104 Q292 112 296 150 Z" fill="#c68e6a" />
      <path d="M244 26 L270 34 L270 54 Q270 70 244 80 Q218 70 218 54 L218 34 Z" fill={GREEN} />
      <path d="M232 52 L241 61 L257 42" stroke="#fff" strokeWidth={4} fill="none" />
      <rect x={196} y={170} width={100} height={22} rx={6} fill="#fff" />
      <Txt x={246} y={185} size={9} fill="#b3261e" weight={800}>
        NEVER SHARE YOUR PIN
      </Txt>
      <N n={1} x={128} y={74} />
      <N n={2} x={170} y={140} />
      <N n={3} x={190} y={170} />
    </Room>
  ),
};

/** The picture of a place, by its station. */
export function TourPicture({
  station,
  className = "",
  badges = true,
}: {
  station: string;
  className?: string;
  /** Number its parts. */
  badges?: boolean;
}) {
  const draw = PICTURES[station];
  if (!draw) return null;
  return (
    <svg
      viewBox="0 0 320 220"
      className={`${className} ${badges ? "" : "[&_[data-badge]]:hidden"}`}
      role="img"
      aria-hidden="true"
    >
      {draw()}
    </svg>
  );
}
