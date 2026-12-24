// The career card: one image a player can keep or share when they leave.
//
// The report is a panel that closes; this is the souvenir. It says what the
// report's first half says — how far you got, what you decided, what the
// business did — and nothing the report keeps behind its assessment button. No
// tier words, no grades: it is a record of a year, not a certificate of a mark.
//
// Drawn on a canvas so it is a plain PNG that works anywhere it is sent. The
// facts are worked out by `careerFacts`, which is pure and tested; `drawCard`
// is the only part that touches a canvas.
import { ROLE_LABEL, type Role } from "./journey";
import { money } from "./books";

export const CARD_W = 1200;
export const CARD_H = 630;

const LADDER: readonly Role[] = ["candidate", "employee", "branch_manager", "ceo"];

export interface CareerFacts {
  name: string;
  /** Every posting in order, and whether this player held it. */
  ladder: { label: string; reached: boolean }[];
  reached: string;
  decisions: number;
  answers: number;
  business: string | null;
  salary: string | null;
  date: string;
}

export function careerFacts(input: {
  name: string;
  role: Role;
  decisions: number;
  answers: number;
  /** What the café's year left over, or null when the books never came. */
  left: number | null;
  salary: number | null;
  when?: Date;
}): CareerFacts {
  const top = LADDER.indexOf(input.role);
  const when = input.when ?? new Date();
  return {
    name: input.name.trim() || "A new starter",
    ladder: LADDER.map((r, i) => ({ label: ROLE_LABEL[r], reached: i <= top })),
    reached: ROLE_LABEL[input.role],
    decisions: input.decisions,
    answers: input.answers,
    business: input.left !== null ? money(input.left) : null,
    salary: input.salary !== null ? `$${Math.round(input.salary).toLocaleString("en-US")}` : null,
    date: when.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }),
  };
}

const GOLD = "#e3b55b";
const INK = "#0f131b";
const PANEL = "#151a24";
const TEXT = "#f3ece0";
const MUTED = "#9aa3b2";
const LINE = "#2c3442";

/** Draw the card into `canvas`, sized to CARD_W × CARD_H. False where there is no 2D canvas. */
export function drawCard(canvas: HTMLCanvasElement, f: CareerFacts): boolean {
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  let g: CanvasRenderingContext2D | null = null;
  try {
    g = canvas.getContext("2d");
  } catch {
    g = null;
  }
  if (!g) return false;

  // The ground: deep ink, a warm glow from the top left, a gold frame.
  g.fillStyle = INK;
  g.fillRect(0, 0, CARD_W, CARD_H);
  const glow = g.createRadialGradient(220, 120, 40, 220, 120, 700);
  glow.addColorStop(0, "rgba(227,181,91,0.22)");
  glow.addColorStop(1, "rgba(227,181,91,0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, CARD_W, CARD_H);
  roundRect(g, 24, 24, CARD_W - 48, CARD_H - 48, 28);
  g.strokeStyle = "rgba(227,181,91,0.65)";
  g.lineWidth = 3;
  g.stroke();

  const x = 80;
  g.textBaseline = "alphabetic";

  g.fillStyle = GOLD;
  g.font = "600 22px Outfit, system-ui, sans-serif";
  spaced(g, "CEO CITY  ·  THE CAFÉ", x, 104, 4);

  g.fillStyle = TEXT;
  g.font = "600 68px Fraunces, Georgia, serif";
  g.fillText(fit(g, f.name, CARD_W - 2 * x), x, 186);

  g.fillStyle = MUTED;
  g.font = "400 28px Outfit, system-ui, sans-serif";
  g.fillText(`A year at the corner café — reached ${f.reached}.`, x, 236);

  // The ladder: four rungs, the ones held in gold.
  const top = 300;
  const rungW = (CARD_W - 2 * x - 3 * 24) / 4;
  f.ladder.forEach((r, i) => {
    const rx = x + i * (rungW + 24);
    roundRect(g, rx, top, rungW, 64, 14);
    g.fillStyle = r.reached ? "rgba(227,181,91,0.16)" : PANEL;
    g.fill();
    g.strokeStyle = r.reached ? GOLD : LINE;
    g.lineWidth = 2;
    g.stroke();
    g.fillStyle = r.reached ? TEXT : MUTED;
    g.font = `${r.reached ? 600 : 400} 26px Outfit, system-ui, sans-serif`;
    const w = g.measureText(r.label).width;
    g.fillText(r.label, rx + (rungW - w) / 2, top + 42);
  });

  // The facts, in a row.
  const facts: [string, string][] = [
    ["Decisions", String(f.decisions)],
    ["Questions answered", String(f.answers)],
    ...(f.business ? ([["Café left over", f.business]] as [string, string][]) : []),
    ...(f.salary ? ([["Salary", f.salary]] as [string, string][]) : []),
  ];
  const colW = (CARD_W - 2 * x) / facts.length;
  facts.forEach(([label, value], i) => {
    const fx = x + i * colW;
    g.fillStyle = MUTED;
    g.font = "500 20px Outfit, system-ui, sans-serif";
    spaced(g, label.toUpperCase(), fx, 440, 2);
    g.fillStyle = TEXT;
    g.font = "600 46px Fraunces, Georgia, serif";
    g.fillText(value, fx, 494);
  });

  g.fillStyle = MUTED;
  g.font = "400 22px Outfit, system-ui, sans-serif";
  g.fillText(f.date, x, CARD_H - 70);
  return true;
}

/** The card as a PNG, once the game's fonts are in. */
export async function cardBlob(f: CareerFacts): Promise<Blob | null> {
  try {
    await document.fonts?.ready;
  } catch {
    /* fall back to whatever is loaded */
  }
  const canvas = document.createElement("canvas");
  if (!drawCard(canvas, f)) return null;
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), "image/png"));
}

function roundRect(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** Letter-spaced text, for the small capitals. */
function spaced(g: CanvasRenderingContext2D, text: string, x: number, y: number, gap: number) {
  let at = x;
  for (const ch of text) {
    g.fillText(ch, at, y);
    at += g.measureText(ch).width + gap;
  }
}

/** Shorten a long name with an ellipsis rather than run it off the card. */
function fit(g: CanvasRenderingContext2D, text: string, max: number): string {
  if (g.measureText(text).width <= max) return text;
  let t = text;
  while (t.length > 1 && g.measureText(`${t}…`).width > max) t = t.slice(0, -1);
  return `${t}…`;
}
