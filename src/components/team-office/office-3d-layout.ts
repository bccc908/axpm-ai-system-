import { Box3, PerspectiveCamera, Vector3 } from "three";
import { AVATAR_SCALE, type HandoffPlan } from "@/lib/team-office/handoffs";
import { MEMBERS } from "@/lib/team-office/roster";
import type { BoardMember } from "@/lib/team-office/types";
import { toWorld } from "./office-coords";

/** 3D-only presentation: never change the shared 2D roster coordinates or statuses. */
export const DESK_SCALE = 3.35;
export const CHIBI_SCALE = 4.35;
export const HELMET_SCALE = 1.22;
export const WIDE_FOV = 36;
export const WIDE_PADDING = 1.03;
export const WIDE_DIRECTION = new Vector3(16, 21, 28).normalize();

/** Seated chibi is this far behind the desk origin, in world units. */
export const SEATED_Z_OFFSET = -0.72;

export function seatedHelmetHeight(): number {
  return CHIBI_SCALE * (0.32 + 0.62 + 0.3 * HELMET_SCALE);
}

export function standingHelmetHeight(): number {
  return CHIBI_SCALE * (0.4 + 0.62 + 0.3 * HELMET_SCALE);
}

export function helmetDiameter(): number {
  return CHIBI_SCALE * HELMET_SCALE * 0.69;
}

export function seatedHelmetCenter(member: { x: number; y: number }): Vector3 {
  const [x, , z] = toWorld(member.x, member.y);
  return new Vector3(x, seatedHelmetHeight() - CHIBI_SCALE * 0.3 * HELMET_SCALE, z + SEATED_Z_OFFSET);
}

/** Front-of-desk nameplate, matching DeskSet placement. */
export function deskPlateCenter(member: { x: number; y: number }): Vector3 {
  const [x, , z] = toWorld(member.x, member.y);
  return new Vector3(x, DESK_SCALE * 0.455, z + DESK_SCALE * 0.68);
}

export function deskPlateSize(): { width: number; height: number } {
  return { width: DESK_SCALE * 0.5, height: DESK_SCALE * 0.09 };
}

function staffVolume(): Box3 {
  const box = new Box3();
  for (const member of MEMBERS) {
    const [x, , z] = toWorld(member.x, member.y);
    const deskHalf = DESK_SCALE * 0.5;
    const deskFront = DESK_SCALE * 0.72;
    box.expandByPoint(new Vector3(x - deskHalf, 0, z - 0.85));
    box.expandByPoint(new Vector3(x + deskHalf, standingHelmetHeight(), z + deskFront));
    const helmet = seatedHelmetCenter(member);
    const radius = helmetDiameter() / 2;
    box.expandByPoint(helmet.clone().add(new Vector3(-radius, -radius, -radius)));
    box.expandByPoint(helmet.clone().add(new Vector3(radius, radius, radius)));
  }
  // Keep a little of the surrounding wood floor and window sills, not a huge empty margin.
  box.min.add(new Vector3(-1.55, -0.35, -1.35));
  box.max.add(new Vector3(1.55, 0.35, 1.35));
  return box;
}

export const WIDE_VOLUME = staffVolume();

export const WIDE_TARGET: [number, number, number] = (() => {
  const center = new Vector3();
  WIDE_VOLUME.getCenter(center);
  center.y = 1.05;
  return [center.x, center.y, center.z];
})();

/** Kept for older notes: half-extents of the fitted volume around the target. */
export const WIDE_BOUNDS = {
  x: Math.max(Math.abs(WIDE_VOLUME.min.x - WIDE_TARGET[0]), Math.abs(WIDE_VOLUME.max.x - WIDE_TARGET[0])),
  z: Math.max(Math.abs(WIDE_VOLUME.min.z - WIDE_TARGET[2]), Math.abs(WIDE_VOLUME.max.z - WIDE_TARGET[2])),
  bottom: WIDE_VOLUME.min.y,
  top: WIDE_VOLUME.max.y,
};

export function wideVolumeCorners(): Vector3[] {
  const { min, max } = WIDE_VOLUME;
  const xs = [min.x, max.x];
  const ys = [min.y, max.y];
  const zs = [min.z, max.z];
  const corners: Vector3[] = [];
  for (const x of xs) for (const y of ys) for (const z of zs) corners.push(new Vector3(x, y, z));
  return corners;
}

export function wideCameraPosition(aspect: number): [number, number, number] {
  const target = new Vector3(...WIDE_TARGET);
  const right = new Vector3().crossVectors(new Vector3(0, 1, 0), WIDE_DIRECTION).normalize();
  const up = new Vector3().crossVectors(WIDE_DIRECTION, right).normalize();
  const tanY = Math.tan((WIDE_FOV * Math.PI) / 360);
  const tanX = tanY * Math.max(0.25, aspect);
  let distance = 0;
  for (const corner of wideVolumeCorners()) {
    const offset = corner.clone().sub(target);
    const depth = offset.dot(WIDE_DIRECTION);
    distance = Math.max(
      distance,
      depth + Math.abs(offset.dot(right)) / tanX,
      depth + Math.abs(offset.dot(up)) / tanY,
    );
  }
  return WIDE_DIRECTION.clone().multiplyScalar(distance * WIDE_PADDING).add(target).toArray() as [number, number, number];
}

export function wideCamera(aspect: number): PerspectiveCamera {
  const camera = new PerspectiveCamera(WIDE_FOV, aspect, 0.1, 240);
  camera.position.set(...wideCameraPosition(aspect));
  camera.lookAt(new Vector3(...WIDE_TARGET));
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  return camera;
}

export function projectAabb(
  camera: PerspectiveCamera,
  center: Vector3,
  width: number,
  height: number,
  canvasW: number,
  canvasH: number,
): { left: number; right: number; top: number; bottom: number; width: number; height: number } {
  const right = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
  const up = new Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
  const points = [
    center.clone().addScaledVector(right, -width / 2).addScaledVector(up, -height / 2),
    center.clone().addScaledVector(right, width / 2).addScaledVector(up, -height / 2),
    center.clone().addScaledVector(right, -width / 2).addScaledVector(up, height / 2),
    center.clone().addScaledVector(right, width / 2).addScaledVector(up, height / 2),
  ].map((point) => {
    const ndc = point.project(camera);
    return { x: ((ndc.x + 1) / 2) * canvasW, y: ((1 - ndc.y) / 2) * canvasH, ndc };
  });
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const left = Math.min(...xs);
  const rightX = Math.max(...xs);
  const top = Math.min(...ys);
  const bottom = Math.max(...ys);
  return { left, right: rightX, top, bottom, width: rightX - left, height: bottom - top };
}

export function aabbOverlap(a: { left: number; right: number; top: number; bottom: number }, b: typeof a, pad = 0): boolean {
  return !(a.right + pad <= b.left || b.right + pad <= a.left || a.bottom + pad <= b.top || b.bottom + pad <= a.top);
}

/** Bright original AXPM toy shells; suit colour is identity, NOT activity. */
export const CHIBI_COLOURS: Record<string, string> = {
  ceo: "#e9ac3e",
  hr: "#eb7896",
  fleet: "#4b9ac8",
  builder: "#ff823e",
  support: "#25b7b6",
  signals: "#45a2e2",
  designer: "#b38de9",
  marketing: "#e978b4",
  seo: "#73bc76",
  audit: "#62bbae",
  presentation: "#a98cdd",
  research: "#7596df",
  bre: "#d69f59",
};

/** Enlarge ONLY the 3D meeting gap: the shared 2D timing, pairing and statuses stay intact. */
export function spaceHandoffForChibis(plan: HandoffPlan, members: BoardMember[]): HandoffPlan {
  const giver = members.find((member) => member.id === plan.giverId);
  const receiver = members.find((member) => member.id === plan.receiverId);
  if (!giver || !receiver) return plan;
  const gx = giver.x + plan.giverWalkX * AVATAR_SCALE;
  const gy = giver.y + plan.giverWalkY * AVATAR_SCALE;
  const rx = receiver.x + plan.receiverWalkX * AVATAR_SCALE;
  const ry = receiver.y + plan.receiverWalkY * AVATAR_SCALE;
  const distance = new Vector3(...toWorld(gx, gy)).distanceTo(new Vector3(...toWorld(rx, ry)));
  const required = helmetDiameter() + 0.55;
  if (distance >= required || distance < 0.001) return plan;
  const factor = (required / distance - 1) / 2;
  const dx = (gx - rx) * factor;
  const dy = (gy - ry) * factor;
  return {
    ...plan,
    giverWalkX: (gx + dx - giver.x) / AVATAR_SCALE,
    giverWalkY: (gy + dy - giver.y) / AVATAR_SCALE,
    receiverWalkX: (rx - dx - receiver.x) / AVATAR_SCALE,
    receiverWalkY: (ry - dy - receiver.y) / AVATAR_SCALE,
  };
}
