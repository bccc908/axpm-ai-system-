import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import {
  CHIBI_COLOURS,
  CHIBI_SCALE,
  DESK_SCALE,
  HELMET_SCALE,
  WIDE_FOV,
  WIDE_TARGET,
  aabbOverlap,
  deskPlateCenter,
  deskPlateSize,
  helmetDiameter,
  projectAabb,
  seatedHelmetCenter,
  spaceHandoffForChibis,
  wideCamera,
  wideCameraPosition,
  wideVolumeCorners,
} from "./office-3d-layout";
import { AVATAR_SCALE, planHandoffs } from "@/lib/team-office/handoffs";
import type { BoardMember } from "@/lib/team-office/types";
import { MEMBERS } from "@/lib/team-office/roster";
import { toWorld } from "./office-coords";

describe("3D wide-floor attractiveness geometry", () => {
  it("keeps giver/receiver helmets separate at the meeting without mutating the shared 2D plan or statuses", () => {
    const members: BoardMember[] = MEMBERS.map((m) => ({
      ...m,
      status: m.id === "builder" ? "working" : "idle",
      task: "",
      artifact: "",
    }));
    const original = planHandoffs(members)[0];
    const before = JSON.stringify({ members, original });
    const spaced = spaceHandoffForChibis(original, members);
    const giver = members.find((m) => m.id === spaced.giverId)!;
    const receiver = members.find((m) => m.id === spaced.receiverId)!;
    const a = new Vector3(
      ...toWorld(giver.x + spaced.giverWalkX * AVATAR_SCALE, giver.y + spaced.giverWalkY * AVATAR_SCALE),
    );
    const b = new Vector3(
      ...toWorld(receiver.x + spaced.receiverWalkX * AVATAR_SCALE, receiver.y + spaced.receiverWalkY * AVATAR_SCALE),
    );
    expect(a.distanceTo(b)).toBeGreaterThan(helmetDiameter());
    expect(spaced.prop).toEqual(original.prop);
    expect(JSON.stringify({ members, original })).toBe(before);
    expect([spaced.giverId, spaced.receiverId]).toEqual(["builder", "audit"]);
  });

  for (const aspect of [0.6, 1, 1.45, 1.8, 2.4]) {
    it(`fits the dressed office volume, all 13 helmets and desk plates at aspect ${aspect}`, () => {
      const camera = wideCamera(aspect);
      for (const corner of wideVolumeCorners()) {
        const ndc = corner.project(camera);
        expect(Math.abs(ndc.x)).toBeLessThan(1);
        expect(Math.abs(ndc.y)).toBeLessThan(1);
        expect(ndc.z).toBeGreaterThan(-1);
        expect(ndc.z).toBeLessThan(1);
      }
      for (const member of MEMBERS) {
        for (const point of [seatedHelmetCenter(member), deskPlateCenter(member)]) {
          const ndc = point.clone().project(camera);
          expect(Math.abs(ndc.x)).toBeLessThan(0.98);
          expect(Math.abs(ndc.y)).toBeLessThan(0.98);
        }
      }
    });
  }

  it("gives every member an original bright shell, independently of real status", () => {
    expect(MEMBERS).toHaveLength(13);
    expect(Object.keys(CHIBI_COLOURS).sort()).toEqual(MEMBERS.map((m) => m.id).sort());
    expect(CHIBI_SCALE).toBeGreaterThan(DESK_SCALE);
    expect(HELMET_SCALE).toBeGreaterThan(1);
  });

  it("has no neighbouring-seat helmet collisions in the default seated layout", () => {
    const diameter = helmetDiameter();
    for (let i = 0; i < MEMBERS.length; i++) {
      for (let j = i + 1; j < MEMBERS.length; j++) {
        const a = seatedHelmetCenter(MEMBERS[i]);
        const b = seatedHelmetCenter(MEMBERS[j]);
        expect(a.distanceTo(b)).toBeGreaterThan(diameter);
      }
    }
  });

  it("projects all 13 helmets above a 46px design threshold on a 1100×700 default-wide view", () => {
    const camera = wideCamera(1100 / 700);
    const right = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const diameter = CHIBI_SCALE * HELMET_SCALE * 0.63;
    for (const member of MEMBERS) {
      const center = seatedHelmetCenter(member);
      const a = center.clone().addScaledVector(right, -diameter / 2).project(camera);
      const b = center.clone().addScaledVector(right, diameter / 2).project(camera);
      expect((b.x - a.x) * (1100 / 2)).toBeGreaterThan(46);
    }
  });

  it("keeps desk nameplates from overlapping each other on the default wide view", () => {
    const camera = wideCamera(1100 / 700);
    const size = deskPlateSize();
    const boxes = MEMBERS.map((member) =>
      projectAabb(camera, deskPlateCenter(member), size.width, size.height, 1100, 700),
    );
    for (let i = 0; i < boxes.length; i++) {
      expect(boxes[i].width).toBeGreaterThan(8);
      for (let j = i + 1; j < boxes.length; j++) {
        expect(aabbOverlap(boxes[i], boxes[j], 1)).toBe(false);
      }
    }
  });

  it("frames all 13 staff at once rather than cropping to a single desk", () => {
    const camera = wideCamera(1100 / 700);
    const xs = MEMBERS.map((member) => seatedHelmetCenter(member).clone().project(camera).x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(0.95);
    expect(wideCameraPosition(1100 / 700)[1]).toBeGreaterThan(12);
  });

  it("uses a lower, face-friendly wide angle rather than a top-down crop", () => {
    const [x, y, z] = wideCameraPosition(1.57);
    const target = new Vector3(...WIDE_TARGET);
    const dir = new Vector3(x, y, z).sub(target).normalize();
    const elevation = Math.asin(dir.y) * (180 / Math.PI);
    expect(elevation).toBeGreaterThan(28);
    expect(elevation).toBeLessThan(48);
    expect(WIDE_FOV).toBeLessThanOrEqual(38);
  });
});
