// A character's portrait — the art in the visual-novel conversation box.
//
// Drawn in code as a flat, cel-shaded half-body in the comic style the box
// calls for: a heavy ink outline, one hard shadow on the side away from the
// light, a highlight in the hair and the eyes. Every person is the same
// skeleton dressed from their design (ui/characters.ts): skin, hair and one of
// fourteen hairstyles (PortraitHair.tsx), beard, eyes, glasses, earrings, hat, and one of ten outfits.
//
// The layers go back to front: hair that falls behind the head, the body and
// its clothes, the neck, the head, the face, the hair over the forehead, and
// last whatever sits on top — a hat, glasses, sunglasses pushed into the hair.
import { useId } from "react";
import type { CharacterLook } from "./characters";
import { artFor } from "./paintedArt";
import { BackHair, FrontHair } from "./PortraitHair";
import { INK, LINE, hex, mix, shade } from "./portraitPaint";

export type { CharacterLook as PortraitLook } from "./characters";

const CROPS = {
  head: "54 8 192 250",
  face: "74 68 152 192",
  beard: "50 128 200 196",
  clothes: "30 236 240 164",
} as const;

export function Portrait({
  look,
  artId,
  className = "",
  title,
  crop,
}: {
  look: CharacterLook;
  /** The character's id in ui/characters.ts, to use their painted art when present. */
  artId?: string;
  className?: string;
  /** Spoken by assistive tech; omit when the name is already on screen. */
  title?: string;
  /** Close in on one part, for a small picture of a choice. */
  crop?: keyof typeof CROPS;
}) {
  const clipId = useId();
  const art = artFor(artId);
  if (art) {
    // Full-body art, cropped from the top: the conversation box shows head to
    // waist, the same framing as the drawn stand-in.
    return (
      <img
        src={art}
        alt={title ?? ""}
        aria-hidden={title ? undefined : true}
        className={`aspect-[3/4] object-cover object-top ${className}`}
      />
    );
  }
  return (
    <svg
      viewBox={crop ? CROPS[crop] : "0 0 300 400"}
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <g strokeLinejoin="round" strokeLinecap="round">
        {look.wheelchair && <ChairBack />}
        <BackHair look={look} />
        <Body look={look} />
        {look.wheelchair && <ChairWheels />}
        <Neck look={look} />
        <Head look={look} clipId={clipId} />
        <Face look={look} />
        <FrontHair look={look} />
        <Earrings look={look} />
        <Topping look={look} />
      </g>
    </svg>
  );
}

// ── A wheelchair ─────────────────────────────────────────────────────────────

const CHAIR = "#2b2f36";
const RIM = "#9aa3ad";

/** The backrest's push handles, rising behind the shoulders. */
function ChairBack() {
  return (
    <g>
      {[
        [44, -1],
        [256, 1],
      ].map(([x, dir]) => (
        <g key={x}>
          <path d={`M${x} 400 L${x} 262`} stroke={CHAIR} strokeWidth="11" />
          <path
            d={`M${x} 262 C ${x} 250, ${x + dir * 6} 244, ${x + dir * 20} 244`}
            stroke={CHAIR}
            strokeWidth="11"
            fill="none"
          />
          <path d={`M${x + dir * 12} 244 L${x + dir * 26} 244`} stroke="#15171b" strokeWidth="14" />
        </g>
      ))}
    </g>
  );
}

/** The tops of the two big wheels and their push-rims, either side of the lap. */
function ChairWheels() {
  return (
    <g fill="none">
      {[6, 294].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy={470} r={118} stroke={CHAIR} strokeWidth="14" />
          <circle cx={cx} cy={470} r={118} stroke={RIM} strokeWidth="3" opacity="0.7" />
          <circle cx={cx} cy={470} r={100} stroke={RIM} strokeWidth="5" />
          <circle cx={cx} cy={470} r={100} stroke={INK} strokeWidth="1.5" opacity="0.5" />
        </g>
      ))}
    </g>
  );
}

// ── Body and clothes ─────────────────────────────────────────────────────────

const TORSO = "M28 400 C 32 318, 72 282, 150 276 C 228 282, 268 318, 272 400 Z";
const TORSO_SHADE = "M150 276 C 228 282, 268 318, 272 400 L 200 400 C 200 344, 184 300, 150 276 Z";

/**
 * How wide the shoulders are, as a horizontal scale about the centre line.
 * Unset (every NPC) is 1 — the rig as it has always been drawn.
 */
function bodyWidth(look: CharacterLook): number {
  if (look.gender === "female") {
    return look.build === "slim" ? 0.8 : look.build === "curvy" ? 0.92 : 0.86;
  }
  if (look.build === "slim") return 0.9;
  if (look.build === "broad") return 1.1;
  return 1;
}

const scaleAboutCentre = (k: number) =>
  k === 1 ? undefined : `translate(150 0) scale(${k} 1) translate(-150 0)`;

function Body({ look }: { look: CharacterLook }) {
  const top = hex(look.top);
  const accent = hex(look.accent ?? look.top);
  const dark = shade(look.top, 0.72);

  return (
    <g transform={scaleAboutCentre(bodyWidth(look))}>
      <path d={TORSO} fill={top} stroke={INK} strokeWidth={LINE} />
      <Clothes look={look} top={top} accent={accent} dark={dark} />
      {/* The cel shadow on the side away from the light, over all of it. */}
      <path d={TORSO_SHADE} fill="#000" opacity="0.13" />
      {look.tapeMeasure && (
        <g>
          <path
            d="M118 282 C 116 320, 112 356, 108 400"
            stroke="#e2be78"
            strokeWidth="9"
            fill="none"
          />
          <path
            d="M182 282 C 184 320, 188 356, 192 400"
            stroke="#e2be78"
            strokeWidth="9"
            fill="none"
          />
          {[300, 324, 348, 372].map((y) => (
            <g key={y}>
              <path d={`M110 ${y} l6 0`} stroke={INK} strokeWidth="1.5" />
              <path d={`M184 ${y} l6 0`} stroke={INK} strokeWidth="1.5" />
            </g>
          ))}
        </g>
      )}
    </g>
  );
}

function Clothes({
  look,
  top,
  accent,
  dark,
}: {
  look: CharacterLook;
  top: string;
  accent: string;
  dark: string;
}) {
  switch (look.clothes) {
    case "uniform":
      return (
        <g>
          {/* White shirt collar, then the black bib apron and its straps. */}
          <path d="M122 280 L 150 306 L 130 316 Z" fill="#fff" stroke={INK} strokeWidth="3" />
          <path d="M178 280 L 150 306 L 170 316 Z" fill="#fff" stroke={INK} strokeWidth="3" />
          <path
            d="M100 330 L 200 330 L 210 400 L 90 400 Z"
            fill={accent}
            stroke={INK}
            strokeWidth={LINE}
          />
          <path d="M106 330 L 120 286" stroke={accent} strokeWidth="9" />
          <path d="M194 330 L 180 286" stroke={accent} strokeWidth="9" />
          {/* The apron's pocket, and a name badge on the shirt. */}
          <path
            d="M132 360 L 168 360 L 168 384 L 132 384"
            fill="none"
            stroke={shade(look.accent ?? 0, 2.4)}
            strokeWidth="2.5"
          />
          <rect
            x="196"
            y="300"
            width="28"
            height="12"
            rx="3"
            fill="#e2be78"
            stroke={INK}
            strokeWidth="2"
          />
        </g>
      );
    case "chef":
      return (
        <g>
          {/* A mandarin collar and two rows of buttons. */}
          <path
            d="M118 282 Q 150 296 182 282 L 182 292 Q 150 306 118 292 Z"
            fill="#fff"
            stroke={INK}
            strokeWidth="3"
          />
          <path d="M150 300 L 150 400" stroke={shade(0xf4f4f2, 0.75)} strokeWidth="3" />
          {[322, 350, 378].map((y) => (
            <g key={y}>
              <circle
                cx="132"
                cy={y}
                r="4.5"
                fill={shade(0xf4f4f2, 0.7)}
                stroke={INK}
                strokeWidth="1.5"
              />
              <circle
                cx="168"
                cy={y}
                r="4.5"
                fill={shade(0xf4f4f2, 0.7)}
                stroke={INK}
                strokeWidth="1.5"
              />
            </g>
          ))}
        </g>
      );
    case "suit":
    case "blazer": {
      const isSuit = look.clothes === "suit";
      return (
        <g>
          {/* The shirt or top in the opening, then the lapels over it. */}
          <path
            d="M124 280 L 176 280 L 150 372 Z"
            fill={isSuit ? "#f4f4f2" : accent}
            stroke={INK}
            strokeWidth="3"
          />
          {isSuit && (
            <g>
              <path
                d="M142 290 L 158 290 L 154 300 L 146 300 Z"
                fill={accent}
                stroke={INK}
                strokeWidth="2.5"
              />
              <path
                d="M146 300 L 154 300 L 160 352 L 150 366 L 140 352 Z"
                fill={accent}
                stroke={INK}
                strokeWidth="2.5"
              />
            </g>
          )}
          <path
            d="M124 280 L 98 300 L 116 316 L 108 330 L 148 378 Z"
            fill={dark}
            stroke={INK}
            strokeWidth="3"
          />
          <path
            d="M176 280 L 202 300 L 184 316 L 192 330 L 152 378 Z"
            fill={dark}
            stroke={INK}
            strokeWidth="3"
          />
          {isSuit && (
            <path
              d="M210 330 L 232 326 L 234 336 L 212 340 Z"
              fill="#f4f4f2"
              stroke={INK}
              strokeWidth="2"
            />
          )}
          <circle cx="150" cy="390" r="4" fill={dark} stroke={INK} strokeWidth="1.5" />
        </g>
      );
    }
    case "cardigan":
      return (
        <g>
          {/* The tee underneath, and the cardigan's open front with buttons. */}
          <path
            d="M120 282 Q 150 300 180 282 L 172 400 L 128 400 Z"
            fill={accent}
            stroke={INK}
            strokeWidth="3"
          />
          <path d="M128 400 L 120 282" stroke={INK} strokeWidth="3" />
          <path d="M172 400 L 180 282" stroke={INK} strokeWidth="3" />
          {[322, 352, 382].map((y) => (
            <circle key={y} cx="122" cy={y} r="4" fill={dark} stroke={INK} strokeWidth="1.5" />
          ))}
        </g>
      );
    case "bomber":
      return (
        <g>
          {/* Ribbed collar, the zip, and a patch on the chest. */}
          <path
            d="M112 286 Q 150 312 188 286 L 188 296 Q 150 322 112 296 Z"
            fill={accent}
            stroke={INK}
            strokeWidth="3"
          />
          <path d="M150 312 L 150 400" stroke={INK} strokeWidth="3" />
          <path d="M150 312 L 150 400" stroke="#d6d2c8" strokeWidth="1" strokeDasharray="3 3" />
          <circle cx="196" cy="336" r="11" fill={accent} stroke={INK} strokeWidth="2.5" />
          <path d="M191 336 L 196 341 L 202 331" stroke="#f3eadb" strokeWidth="2.5" fill="none" />
        </g>
      );
    case "hoodie":
      return (
        <g>
          {/* The hood bunched around the neck, and its two drawstrings. */}
          <path
            d="M92 290 C 108 262, 192 262, 208 290 C 190 312, 110 312, 92 290 Z"
            fill={accent}
            stroke={INK}
            strokeWidth="3"
          />
          <path d="M138 304 L 136 346" stroke="#f3eadb" strokeWidth="3" />
          <path d="M162 304 L 164 346" stroke="#f3eadb" strokeWidth="3" />
          <path d="M108 370 Q 150 384 192 370" stroke={dark} strokeWidth="3" fill="none" />
        </g>
      );
    case "coat":
      return (
        <g>
          {/* Big lapels, and a scarf wrapped once with its end hanging. */}
          <path
            d="M120 284 L 92 306 L 118 360 L 150 330 Z"
            fill={dark}
            stroke={INK}
            strokeWidth="3"
          />
          <path
            d="M180 284 L 208 306 L 182 360 L 150 330 Z"
            fill={dark}
            stroke={INK}
            strokeWidth="3"
          />
          <path
            d="M112 280 Q 150 306 188 280 L 190 298 Q 150 326 110 298 Z"
            fill={accent}
            stroke={INK}
            strokeWidth="3"
          />
          <path
            d="M160 310 L 176 312 L 170 380 L 154 378 Z"
            fill={accent}
            stroke={INK}
            strokeWidth="3"
          />
          <path d="M156 360 L 172 362" stroke={shade(look.accent ?? 0, 0.7)} strokeWidth="2" />
        </g>
      );
    case "shirt": {
      // Trim in a second colour, for the one who chose it; everyone else's is plain.
      const trim = look.accent === undefined ? top : accent;
      return (
        <g>
          {/* An open collar, a placket of buttons, and a pocket. */}
          <path d="M120 280 L 150 312 L 128 322 Z" fill={trim} stroke={INK} strokeWidth="3" />
          <path d="M180 280 L 150 312 L 172 322 Z" fill={trim} stroke={INK} strokeWidth="3" />
          <path d="M150 312 L 150 400" stroke={dark} strokeWidth="3" />
          {[336, 362, 388].map((y) => (
            <circle key={y} cx="156" cy={y} r="3" fill={dark} />
          ))}
          <path
            d="M184 330 L 210 330 L 210 352 L 184 352"
            fill={look.accent === undefined ? "none" : trim}
            stroke={dark}
            strokeWidth="2.5"
          />
        </g>
      );
    }
    case "tee":
    default:
      return (
        <g>
          {look.accent === undefined ? (
            <path d="M120 282 Q 150 306 180 282" stroke={dark} strokeWidth="6" fill="none" />
          ) : (
            <g>
              <path
                d="M116 280 Q 150 314 184 280 L 178 278 Q 150 300 122 278 Z"
                fill={accent}
                stroke={INK}
                strokeWidth="3"
              />
              {/* The cuffs, low on each arm. */}
              <path d="M33 366 L 75 372 L 74 386 L 30 381 Z" fill={accent} />
              <path d="M267 366 L 225 372 L 226 386 L 270 381 Z" fill={accent} />
              <path
                d="M33 366 L 75 372 M30 381 L 74 386 M267 366 L 225 372 M270 381 L 226 386"
                stroke={INK}
                strokeWidth="2.5"
              />
            </g>
          )}
          <path d="M70 330 Q 76 360 74 400" stroke={dark} strokeWidth="2.5" fill="none" />
          <path d="M230 330 Q 224 360 226 400" stroke={dark} strokeWidth="2.5" fill="none" />
        </g>
      );
  }
}

// ── Neck and head ────────────────────────────────────────────────────────────

const FACE =
  "M96 142 C 96 84, 204 84, 204 142 L 201 184 C 196 224, 174 248, 150 250 C 126 248, 104 224, 99 184 Z";

/** The outline of the face, by shape. Oval is the rig's own. */
const FACES: Record<NonNullable<CharacterLook["face"]>, string> = {
  oval: FACE,
  square:
    "M96 142 C 96 84, 204 84, 204 142 L 204 194 C 203 226, 186 246, 150 248 C 114 246, 97 226, 96 194 Z",
  angular:
    "M96 142 C 96 84, 204 84, 204 142 L 202 176 C 194 210, 170 246, 150 254 C 130 246, 106 210, 98 176 Z",
  round: "M96 142 C 96 84, 204 84, 204 142 C 206 194, 188 242, 150 244 C 112 242, 94 194, 96 142 Z",
  heart:
    "M95 140 C 95 82, 205 82, 205 140 C 205 172, 196 202, 178 226 C 168 240, 158 248, 150 250 C 142 248, 132 240, 122 226 C 104 202, 95 172, 95 140 Z",
};

function Neck({ look }: { look: CharacterLook }) {
  const skin = hex(look.skin);
  return (
    <g transform={scaleAboutCentre(look.gender === "female" ? 0.84 : 1)}>
      <path
        d="M128 226 L 128 282 Q 150 294 172 282 L 172 226 Z"
        fill={skin}
        stroke={INK}
        strokeWidth={LINE}
      />
      {/* The jaw's shadow on the neck. */}
      <path
        d="M128 232 Q 150 262 172 232 L 172 252 Q 150 270 128 252 Z"
        fill={shade(look.skin, 0.78)}
      />
    </g>
  );
}

function Head({ look, clipId }: { look: CharacterLook; clipId: string }) {
  const skin = hex(look.skin);
  const skinShade = shade(look.skin, 0.82);
  const face = FACES[look.face ?? "oval"];
  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <path d={face} />
        </clipPath>
      </defs>
      <ellipse cx="97" cy="170" rx="11" ry="17" fill={skin} stroke={INK} strokeWidth={LINE} />
      <ellipse cx="203" cy="170" rx="11" ry="17" fill={skin} stroke={INK} strokeWidth={LINE} />
      <path d="M97 162 Q 92 170 97 178" stroke={skinShade} strokeWidth="3" fill="none" />
      <path d="M203 162 Q 208 170 203 178" stroke={skinShade} strokeWidth="3" fill="none" />
      <path d={face} fill={skin} stroke={INK} strokeWidth={LINE} />
      {/* One hard shadow down the far side of the face, kept inside its outline. */}
      <path
        clipPath={`url(#${clipId})`}
        d="M176 104 C 200 118, 206 152, 200 186 C 194 222, 176 242, 158 248 C 178 228, 186 198, 186 170 C 186 142, 182 122, 176 104 Z"
        fill={skinShade}
        opacity="0.7"
      />
    </g>
  );
}

// ── The face ─────────────────────────────────────────────────────────────────

type Expression = NonNullable<CharacterLook["expression"]>;

/**
 * How somebody has just taken something: brows and mouth, both sides drawn out,
 * so each face can be told from the others at a glance and at a small size.
 */
const TAKEN: Readonly<
  Partial<Record<Expression, { browL: string; browR: string; mouth: string }>>
> = {
  // Brows right up. The mouth is the open grin below.
  delighted: {
    browL: "M109 139 Q 125 123 140 135",
    browR: "M160 135 Q 175 123 191 139",
    mouth: "",
  },
  pleased: {
    browL: "M110 143 Q 126 130 140 141",
    browR: "M160 141 Q 174 130 190 143",
    mouth: "M130 211 Q 150 233 170 211",
  },
  neutral: {
    browL: "M110 145 Q 126 140 140 145",
    browR: "M160 145 Q 174 140 190 145",
    mouth: "M137 218 L 163 218",
  },
  // One brow up, one down, and a mouth that has not decided.
  unsure: {
    browL: "M110 137 Q 126 125 141 137",
    browR: "M159 149 Q 174 146 190 151",
    mouth: "M135 221 Q 143 213 151 219 Q 158 224 166 216",
  },
  // Brows lifted in the middle.
  let_down: {
    browL: "M109 152 Q 124 146 141 135",
    browR: "M159 135 Q 176 146 191 152",
    mouth: "M135 225 Q 150 210 165 225",
  },
  // Brows down in the middle.
  upset: {
    browL: "M109 136 Q 126 140 143 153",
    browR: "M157 153 Q 174 140 191 136",
    mouth: "M133 227 Q 150 209 167 227",
  },
};

function Face({ look }: { look: CharacterLook }) {
  const iris = hex(look.eyes ?? 0x5a3a24);
  const brow = shade(look.hair, look.hair > 0xb00000 ? 0.6 : 0.8);
  const skinShade = shade(look.skin, 0.72);
  const expression = look.expression ?? "smile";
  const female = look.gender === "female";
  // A woman's brows are finer and more arched; a man's as the rig has them.
  const browWidth = female ? 4 : 6;
  const browL = female
    ? "M110 146 Q 124 130 141 141"
    : expression === "grin"
      ? "M110 144 Q 126 132 140 142"
      : "M110 146 Q 126 138 140 146";
  const browR = female
    ? "M159 141 Q 176 130 190 146"
    : expression === "grin"
      ? "M160 142 Q 174 132 190 144"
      : "M160 146 Q 174 138 190 146";
  const lip = "#b4475a";
  const taken = TAKEN[expression];
  const glad = expression === "delighted" || expression === "pleased";
  // Eyes go down when they are let down, and off to the side when unsure.
  const gaze = expression === "let_down" ? [0, 3] : expression === "unsure" ? [4.5, 0] : [0, 0];

  return (
    <g>
      {look.beard && !female && <Beard look={look} />}

      {/* Brows: level when calm, lifted when grinning. */}
      <path d={taken?.browL ?? browL} stroke={brow} strokeWidth={browWidth} fill="none" />
      <path d={taken?.browR ?? browR} stroke={brow} strokeWidth={browWidth} fill="none" />

      {glad &&
        [112, 188].map((cx) => (
          <ellipse key={cx} cx={cx} cy="197" rx="11" ry="6.5" fill="#e0614d" opacity="0.28" />
        ))}

      {/* Eyes: white, iris, pupil, a catch-light, and a heavy upper lash line. */}
      {[126, 174].map((cx) =>
        expression === "delighted" ? (
          // Eyes shut with it.
          <path
            key={cx}
            d={`M${cx - 13} 174 Q ${cx} 155 ${cx + 13} 174`}
            stroke={INK}
            strokeWidth="5"
            fill="none"
          />
        ) : (
          <g key={cx}>
            <path
              d={`M${cx - 13} 172 Q ${cx} 158 ${cx + 13} 172 Q ${cx} 182 ${cx - 13} 172 Z`}
              fill="#fbf8f2"
            />
            <circle cx={cx + gaze[0]} cy={171 + gaze[1]} r="7.5" fill={iris} />
            <circle cx={cx + gaze[0]} cy={171 + gaze[1]} r="3.6" fill={INK} />
            <circle cx={cx + gaze[0] + 2.5} cy={167.5 + gaze[1]} r="2.4" fill="#fff" />
            <path
              d={`M${cx - 14} 171 Q ${cx} 156 ${cx + 14} 170`}
              stroke={INK}
              strokeWidth="4"
              fill="none"
            />
            <path
              d={`M${cx - 9} 179 Q ${cx} 182 ${cx + 9} 179`}
              stroke={INK}
              strokeWidth="1.5"
              fill="none"
              opacity="0.6"
            />
            {female && (
              // Lashes: two flicks off the outer corner of each eye.
              <path
                d={
                  cx < 150
                    ? `M${cx - 13} 168 l -6 -4 M${cx - 9} 162 l -4 -6`
                    : `M${cx + 13} 167 l 6 -4 M${cx + 9} 161 l 4 -6`
                }
                stroke={INK}
                strokeWidth="2.5"
                fill="none"
              />
            )}
          </g>
        ),
      )}

      {/* The nose: a shadow line and a highlight — a little finer on a woman. */}
      <path
        d={female ? "M152 182 Q 147 194 153 198" : "M152 178 Q 146 196 154 200"}
        stroke={skinShade}
        strokeWidth={female ? 3 : 3.5}
        fill="none"
      />
      <circle cx="147" cy="188" r="2.2" fill={shade(look.skin, 1.12)} opacity="0.7" />

      {/* The mouth, by expression. */}
      {expression === "grin" || expression === "delighted" ? (
        <g>
          <path
            d="M132 214 Q 150 236 168 214 Q 150 220 132 214 Z"
            fill="#7a2f2f"
            stroke={INK}
            strokeWidth="3"
          />
          <path d="M136 216 Q 150 221 164 216 L 162 220 Q 150 224 138 220 Z" fill="#fff" />
        </g>
      ) : taken ? (
        <path d={taken.mouth} stroke={female ? lip : INK} strokeWidth="4.5" fill="none" />
      ) : expression === "calm" ? (
        <path
          d="M138 218 Q 150 222 162 218"
          stroke={female ? lip : INK}
          strokeWidth="3.5"
          fill="none"
        />
      ) : (
        <path
          d="M134 214 Q 150 228 166 214"
          stroke={female ? lip : INK}
          strokeWidth="3.5"
          fill="none"
        />
      )}
      {female && (!taken || glad) && (
        // Colour on the lips: a soft upper lip above the smile line.
        <path d="M138 212 Q 144 207 150 210 Q 156 207 162 212 Q 150 215 138 212 Z" fill={lip} />
      )}

      {/* Age, from fifty: lines at the corners of the eyes, across the brow,
          and from the nose to the mouth. */}
      {(look.age ?? 0) >= 50 && (
        <g stroke={skinShade} strokeWidth="2.2" fill="none" opacity="0.8">
          <path d="M108 166 l-7 -3 M108 172 l-8 1 M192 166 l7 -3 M192 172 l8 1" />
          <path d="M128 128 Q 150 122 172 128 M134 120 Q 150 116 166 120" />
          <path d="M134 198 Q 128 210 132 220 M166 198 Q 172 210 168 220" />
        </g>
      )}

      {/* Colour in the cheeks, and freckles across the nose. */}
      <ellipse cx="114" cy="198" rx="11" ry="6" fill="#e0607a" opacity="0.2" />
      <ellipse cx="186" cy="198" rx="11" ry="6" fill="#e0607a" opacity="0.2" />
      {look.freckles && (
        <g fill={shade(look.skin, 0.62)}>
          {[
            [128, 192],
            [134, 196],
            [122, 196],
            [166, 192],
            [172, 196],
            [178, 192],
          ].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="1.8" />
          ))}
        </g>
      )}
    </g>
  );
}

/** The jaw from one sideburn round to the other, `drop` below the chin itself. */
function jaw(face: NonNullable<CharacterLook["face"]>, drop: number): string {
  const y = (n: number, k = 1) => n + drop * k;
  if (face === "square") {
    return `M96 180 L 96 194 C 97 ${y(226, 0.4)}, 114 ${y(246)}, 150 ${y(248)} C 186 ${y(246)}, 203 ${y(226, 0.4)}, 204 194 L 204 180`;
  }
  if (face === "angular") {
    return `M98 178 C 106 ${y(210, 0.3)}, 130 ${y(246)}, 150 ${y(254)} C 170 ${y(246)}, 194 ${y(210, 0.3)}, 202 178`;
  }
  return `M99 182 C 102 ${y(224, 0.25)}, 124 ${y(248)}, 150 ${y(250)} C 176 ${y(248)}, 198 ${y(224, 0.25)}, 201 182`;
}

/** Back across under the mouth, to close the jaw into a beard. */
const UP_TO_THE_LIP = "C 190 208, 176 220, 150 220 C 124 220, 110 208, 99 182 Z";
const BELOW_THE_LIP = "C 192 214, 180 232, 150 233 C 120 232, 108 214, 99 182 Z";

const THIN_MOUSTACHE = "M130 208 Q 150 198 170 208 Q 162 214 150 210 Q 138 214 130 208 Z";
const MOUSTACHE =
  "M150 206 C 142 199, 127 202, 120 214 C 131 218, 143 215, 150 211 C 157 215, 169 218, 180 214 C 173 202, 158 199, 150 206 Z";

function Beard({ look }: { look: CharacterLook }) {
  const fill = hex(look.hair);
  const face = look.face ?? "oval";
  const chin = face === "angular" ? 254 : face === "square" ? 248 : 250;
  const ink = { stroke: INK, strokeWidth: 3 };
  switch (look.beard) {
    case "stubble":
      return (
        <g fill={fill} opacity="0.28">
          <path d={`${jaw(face, -1)} ${UP_TO_THE_LIP}`} />
          <path d={THIN_MOUSTACHE} />
        </g>
      );
    case "moustache":
      return <path d={MOUSTACHE} fill={fill} {...ink} />;
    case "goatee":
      return (
        <g fill={fill} {...ink}>
          <path
            d={`M137 230 Q 150 236 163 230 C 167 242, 161 ${chin + 10}, 150 ${chin + 12} C 139 ${chin + 10}, 133 242, 137 230 Z`}
          />
          <path d={THIN_MOUSTACHE} />
        </g>
      );
    case "circle":
      // One ring, over the lip and round the chin.
      return (
        <path
          fillRule="evenodd"
          fill={fill}
          {...ink}
          d={`M150 204 C 134 198, 121 206, 120 220 C 119 240, 131 ${chin + 5}, 150 ${chin + 6} C 169 ${chin + 5}, 181 240, 180 220 C 179 206, 166 198, 150 204 Z M130 212 Q 150 208 170 212 Q 172 232 150 234 Q 128 232 130 212 Z`}
        />
      );
    case "short":
      return (
        <g fill={mix(look.hair, look.skin, 0.14)} {...ink}>
          <path d={`${jaw(face, 2)} ${BELOW_THE_LIP}`} />
          <path d={THIN_MOUSTACHE} />
        </g>
      );
    case "long":
      return (
        <g fill={fill} {...ink}>
          <path
            d={`${jaw(face, 0).split(" C ")[0]} C 98 238, 112 288, 140 312 Q 150 319 160 312 C 188 288, 202 238, ${face === "square" ? "204 180" : face === "angular" ? "202 178" : "201 182"} ${UP_TO_THE_LIP}`}
          />
          <path
            d="M122 244 C 126 268, 134 286, 144 300 M150 246 L 150 304 M178 244 C 174 268, 166 286, 156 300"
            fill="none"
            strokeWidth="2.2"
            opacity="0.38"
          />
          <path d={MOUSTACHE} />
        </g>
      );
    default:
      return (
        <g fill={fill} {...ink}>
          <path d={`${jaw(face, 16)} ${UP_TO_THE_LIP}`} />
          <path d={THIN_MOUSTACHE} />
        </g>
      );
  }
}

/** Drawn after the hair, so a long style falls behind them rather than hiding them. */
function Earrings({ look }: { look: CharacterLook }) {
  return (
    <g>
      {look.earrings === "hoops" && (
        <g fill="none" stroke="#d4af37" strokeWidth="3">
          <circle cx="96" cy="196" r="7" />
          <circle cx="204" cy="196" r="7" />
        </g>
      )}
      {look.earrings === "studs" && (
        <g fill="#e8e4da" stroke={INK} strokeWidth="1.5">
          <circle cx="95" cy="186" r="3.5" />
          <circle cx="205" cy="186" r="3.5" />
        </g>
      )}
    </g>
  );
}

// ── On top ───────────────────────────────────────────────────────────────────

function Topping({ look }: { look: CharacterLook }) {
  return (
    <g>
      {look.hat === "toque" && (
        <g>
          <path
            d="M92 106 C 72 70, 102 36, 131 49 C 138 22, 174 22, 179 49 C 206 36, 228 70, 208 106 Z"
            fill="#f6f6f4"
            stroke={INK}
            strokeWidth={LINE}
          />
          <rect
            x="87"
            y="98"
            width="126"
            height="20"
            rx="6"
            fill="#f6f6f4"
            stroke={INK}
            strokeWidth={LINE}
          />
          <path
            d="M140 60 Q 144 80 140 98 M164 58 Q 162 80 166 98"
            stroke={shade(0xf6f6f4, 0.8)}
            strokeWidth="2.5"
            fill="none"
          />
        </g>
      )}
      {look.hat === "cap" && (
        <g>
          <path
            d="M88 122 C 82 74, 112 52, 150 52 C 188 52, 218 74, 212 122 C 176 108, 124 108, 88 122 Z"
            fill={hex(look.hatColor ?? 0x333333)}
            stroke={INK}
            strokeWidth={LINE}
          />
          {/* The seams of its panels, meeting at the button. */}
          <path
            d="M150 54 L 150 110 M150 54 C 122 64, 112 88, 112 114 M150 54 C 178 64, 188 88, 188 114"
            stroke={INK}
            strokeWidth="2"
            fill="none"
            opacity="0.35"
          />
          <path
            d="M84 122 C 104 102, 196 102, 216 122 C 222 132, 214 138, 204 134 C 170 122, 130 122, 96 134 C 86 138, 78 132, 84 122 Z"
            fill={shade(look.hatColor ?? 0x333333, 0.75)}
            stroke={INK}
            strokeWidth={LINE}
          />
          <ellipse
            cx="150"
            cy="52"
            rx="7"
            ry="4"
            fill={shade(look.hatColor ?? 0x333333, 0.75)}
            stroke={INK}
            strokeWidth="2.5"
          />
        </g>
      )}

      {look.sunglasses && (
        <g>
          {/* Pushed up into the hair, not worn. */}
          <rect
            x="108"
            y="88"
            width="34"
            height="18"
            rx="8"
            fill="#39404e"
            stroke={INK}
            strokeWidth="3"
          />
          <rect
            x="158"
            y="88"
            width="34"
            height="18"
            rx="8"
            fill="#39404e"
            stroke={INK}
            strokeWidth="3"
          />
          <path d="M142 96 L 158 96" stroke={INK} strokeWidth="3" />
          <path d="M114 92 l8 0" stroke="#fff" strokeWidth="2" opacity="0.5" />
        </g>
      )}

      {look.glasses !== undefined &&
        (look.glassesUp ? (
          <g fill="none" stroke={hex(look.glasses)} strokeWidth="3.5">
            <rect x="112" y="96" width="30" height="18" rx="7" />
            <rect x="158" y="96" width="30" height="18" rx="7" />
            <path d="M142 104 L 158 104" />
          </g>
        ) : (
          <g fill="none" stroke={hex(look.glasses)} strokeWidth="4">
            <rect x="106" y="158" width="40" height="28" rx="10" fill="#fff" fillOpacity="0.08" />
            <rect x="154" y="158" width="40" height="28" rx="10" fill="#fff" fillOpacity="0.08" />
            <path d="M146 168 Q 150 164 154 168" />
            <path d="M106 166 L 96 162 M194 166 L 204 162" />
          </g>
        ))}
    </g>
  );
}
