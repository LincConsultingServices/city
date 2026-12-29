// The arrow at the edge of the screen, for a next place that is out of view.
// Drawn once and shared by the rooms with a close camera; camera.ts says where.
import { Graphics } from "pixi.js";

/** The arrow itself, in the building's own colours. Starts hidden. */
export function drawEdgeArrow(fill: number, ink: number): Graphics {
  const g = new Graphics()
    .circle(0, 0, 22)
    .fill({ color: fill })
    .stroke({ color: ink, width: 3 })
    // With a shaft: a bare triangle turned on its side points three ways at once.
    .poly([-11, -3, 1, -3, 1, -10, 13, 0, 1, 10, 1, 3, -11, 3])
    .fill({ color: ink });
  g.eventMode = "none";
  g.visible = false;
  return g;
}
