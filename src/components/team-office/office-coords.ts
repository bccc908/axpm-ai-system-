import { FLOOR_VIEWBOX } from "@/lib/team-office/roster";

/** World units per floor-plan pixel. The 1480×960 plan becomes a 37×24 floor. */
export const UNIT = 0.025;

export const FLOOR_WORLD_W = FLOOR_VIEWBOX.w * UNIT;
export const FLOOR_WORLD_D = FLOOR_VIEWBOX.h * UNIT;

export function toWorld(x: number, y: number): [number, number, number] {
  return [(x - FLOOR_VIEWBOX.w / 2) * UNIT, 0, (y - FLOOR_VIEWBOX.h / 2) * UNIT];
}

export function spanX(w: number): number {
  return w * UNIT;
}

export function spanZ(h: number): number {
  return h * UNIT;
}
