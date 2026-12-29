// Somebody sitting on a chair, drawn as somebody sitting on a chair.
//
// The rig (world/characterArt.ts) only stands and walks. Sitting used to be the
// standing frame squashed and lifted onto the cushion, and straight legs on a
// cushion are a person standing on a chair. So the legs are drawn here, bent over
// the front edge of the seat with the shins hanging down, and the head and body
// are the rig's own on top of them.
//
// The legs always follow the chair. The body may turn to look at somebody beside
// it, but nobody turns right round to face their own chair back.
import { Container, Graphics, Texture, type Renderer } from "pixi.js";
import type { Cardinal } from "@/world/assets";
import { drawUpperBody, type PersonPalette } from "@/world/characterArt";
import { TILE_W, TILE_H } from "@/lib/iso";
import type { SeatStyle } from "./room";
import { PERSON, SEAT_IN, SEAT_TOP } from "./proportions";

/** How far in front of the middle of the seat the knees are, in cells. */
const KNEE: Record<SeatStyle, number> = { cafe: 0.135, armchair: 0.2 };
/** And the hips. */
const HIP: Record<SeatStyle, number> = { cafe: 0, armchair: 0.05 };

/** Below the cell centre the picture is drawn to, so a foot is never cropped. */
export const SIT_FOOT = 10;

const STEP: Record<Cardinal, [number, number]> = {
  N: [0, -1],
  E: [1, 0],
  S: [0, 1],
  W: [-1, 0],
};
const OPPOSITE: Record<Cardinal, Cardinal> = { N: "S", S: "N", E: "W", W: "E" };

/** Which way someone on a seat facing `seat` is drawn looking, if they want to look `at`. */
export function lookFrom(seat: Cardinal, at: Cardinal): Cardinal {
  return at === OPPOSITE[seat] ? seat : at;
}

/** How far on screen a seat facing `seat` is drawn in from the middle of its cell. */
export function seatShift(style: SeatStyle, seat: Cardinal): { x: number; y: number } {
  const [mx, my] = STEP[seat];
  const k = SEAT_IN[style];
  return { x: (mx - my) * k * (TILE_W / 2), y: (mx + my) * k * (TILE_H / 2) };
}

/** Where the hip and the knee are on screen, from the middle of the cell. */
export function sittingAt(style: SeatStyle, seat: Cardinal) {
  const [mx, my] = STEP[seat];
  const inward = seatShift(style, seat);
  const along = (k: number) => ({
    x: inward.x + (mx - my) * k * (TILE_W / 2),
    y: inward.y + (mx + my) * k * (TILE_H / 2) - SEAT_TOP[style],
  });
  return { hip: along(HIP[style]), knee: along(KNEE[style]) };
}

/** Seen from behind: the knees are further from the camera than the body. */
const facesAway = (seat: Cardinal) => seat === "N" || seat === "W";

function drawLegs(palette: PersonPalette, style: SeatStyle, seat: Cardinal): Graphics {
  const g = new Graphics();
  const { hip, knee } = sittingAt(style, seat);
  const [mx, my] = STEP[seat];
  // The two legs side by side, across the way the chair faces.
  const sx = (my + mx) * 0.04 * (TILE_W / 2);
  const sy = (my - mx) * 0.04 * (TILE_H / 2);
  const shoe = palette.shoes ?? shade(palette.legs, 0.6);
  // The far leg first, so the near one is in front.
  for (const side of sy > 0 ? [-1, 1] : [1, -1]) {
    const hx = hip.x + sx * side;
    const hy = hip.y + sy * side - 1.5;
    // Facing away, the thigh is cut short where it goes over the far edge.
    const reach = facesAway(seat) ? 0.68 : 1;
    const kx = hip.x + (knee.x - hip.x) * reach + sx * side;
    const ky = hip.y + (knee.y - hip.y) * reach + sy * side - 1.5;
    // Facing away, the shins hang behind the seat where nobody can see them.
    if (!facesAway(seat)) {
      g.moveTo(kx, ky)
        .lineTo(kx, ky + PERSON.leg - 3)
        .stroke({ color: shade(palette.legs, 0.8), width: 4.4, cap: "round" });
      g.ellipse(kx + (mx - my) * 1.2, ky + PERSON.leg - 1.5, 3, 1.8).fill(shoe);
    }
    g.moveTo(hx, hy).lineTo(kx, ky).stroke({ color: palette.legs, width: 5, cap: "round" });
  }
  return g;
}

/** Bake one person sitting on a `style` seat that faces `seat`, looking toward `look`. */
export function bakeSitting(
  renderer: Renderer,
  palette: PersonPalette,
  style: SeatStyle,
  seat: Cardinal,
  look: Cardinal,
): Texture {
  const all = new Container();
  // The same box every time, so the anchor never moves between two looks.
  all.addChild(new Graphics().rect(-34, -66, 68, 66 + SIT_FOOT).fill({ color: 0, alpha: 0 }));

  const body = new Graphics();
  drawUpperBody(body, palette, look === "W" ? "E" : look);
  if (look === "W") body.scale.x = -1;
  const { hip } = sittingAt(style, seat);
  // The rig's body ends 9px above the ground it stands on; sat down, it settles
  // a little into the lap.
  body.position.set(hip.x, hip.y + 12);

  const legs = drawLegs(palette, style, seat);
  // Facing away, the knees are on the far side of the body.
  if (facesAway(seat)) all.addChild(legs, body);
  else all.addChild(body, legs);

  const texture = renderer.generateTexture({ target: all, resolution: 2 });
  all.destroy({ children: true });
  return texture;
}

/** Darken a 0xRRGGBB colour. */
function shade(color: number, k: number): number {
  const part = (s: number) => Math.round(((color >> s) & 0xff) * k) << s;
  return part(16) | part(8) | part(0);
}
