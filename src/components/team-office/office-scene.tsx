"use client";

import { Html, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Color, Vector3 } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { HeroFigure3D, DeskSet, HandoffFolder3D, focusPointFor } from "@/components/team-office/office-3d-hero";
import { OfficeFurnishings, OfficeShell, RoomRug } from "@/components/team-office/office-3d-furnishings";
import { spanX, spanZ, toWorld } from "@/components/team-office/office-coords";
import { poseFor, type CharacterHandoffView, type HandoffPlan } from "@/lib/team-office/handoffs";
import { ROOMS } from "@/lib/team-office/roster";
import type { BoardMember } from "@/lib/team-office/types";
import { seatedHelmetHeight, spaceHandoffForChibis, wideCameraPosition, WIDE_TARGET, WIDE_FOV } from "@/components/team-office/office-3d-layout";

const DEFAULT_TARGET = new Vector3(...WIDE_TARGET);
const BG = new Color("#c5def0");

function CameraRig(props: {
  focus: [number, number, number] | null;
  focusKey: string | null;
  resetNonce: number;
  reducedMotion: boolean;
}) {
  const { focus, focusKey, resetNonce, reducedMotion } = props;
  const { camera, controls, size } = useThree();
  const goalPos = useRef(new Vector3(...wideCameraPosition(size.width / size.height)));
  const goalTarget = useRef(DEFAULT_TARGET.clone());
  const easing = useRef(false);
  const lastFocus = useRef<string | null>(null);
  const lastReset = useRef(resetNonce);

  useEffect(() => {
    // Initial fit + responsive resize, not a crop or a desk close-up.
    if (focusKey) return;
    const position = new Vector3(...wideCameraPosition(size.width / size.height));
    goalPos.current.copy(position);
    goalTarget.current.copy(DEFAULT_TARGET);
    camera.position.copy(position);
    camera.lookAt(DEFAULT_TARGET);
    const c = controls as OrbitControlsImpl | null;
    if (c) { c.target.copy(DEFAULT_TARGET); c.update(); }
    easing.current = false;
  }, [size.width, size.height, camera, controls, focusKey]);

  useEffect(() => {
    if (resetNonce !== lastReset.current) {
      lastReset.current = resetNonce;
      // Keep the current selection from immediately re-applying the desk close-up.
      lastFocus.current = focusKey;
      goalPos.current.set(...wideCameraPosition(size.width / size.height));
      goalTarget.current.copy(DEFAULT_TARGET);
      if (reducedMotion) {
        camera.position.copy(goalPos.current);
        const c = controls as OrbitControlsImpl | null;
        if (c) {
          c.target.copy(DEFAULT_TARGET);
          c.update();
        }
        easing.current = false;
      } else {
        easing.current = true;
      }
    }
  }, [resetNonce, reducedMotion, camera, controls, focusKey, size.width, size.height]);

  useEffect(() => {
    if (focusKey === lastFocus.current) return;
    if (!focusKey || !focus) return;
    lastFocus.current = focusKey;
    const [x, , z] = focus;
    // Eye-level 3/4 from beside the monitor, so the visor face is in frame.
    goalTarget.current.set(x, seatedHelmetHeight() * 0.72, z);
    goalPos.current.set(x + 6.2, 5.2, z + 7.4);
    if (reducedMotion) {
      camera.position.copy(goalPos.current);
      const c = controls as OrbitControlsImpl | null;
      if (c) {
        c.target.copy(goalTarget.current);
        c.update();
      }
      easing.current = false;
    } else {
      easing.current = true;
    }
  }, [focus, focusKey, reducedMotion, camera, controls]);

  useFrame((_, dt) => {
    if (!easing.current || reducedMotion) return;
    const c = controls as OrbitControlsImpl | null;
    if (!c) return;
    const k = 1 - Math.pow(0.001, dt);
    camera.position.lerp(goalPos.current, Math.min(1, k * 3.4));
    c.target.lerp(goalTarget.current, Math.min(1, k * 3.4));
    c.update();
    if (camera.position.distanceTo(goalPos.current) < 0.06 && c.target.distanceTo(goalTarget.current) < 0.06) {
      easing.current = false;
    }
  });

  return null;
}

function FloorAndRooms() {
  const wallH = 1.05;
  return (
    <group>
      <OfficeShell />
      {ROOMS.map((room) => {
        const [cx, , cz] = toWorld(room.x + room.w / 2, room.y + room.h / 2);
        const w = spanX(room.w);
        const d = spanZ(room.h);
        const [lx, , lz] = toWorld(room.x + 22, room.y + 28);
        return (
          <group key={room.id}>
            <RoomRug x={room.x} y={room.y} w={room.w} h={room.h} />
            <mesh position={[cx, wallH / 2, cz - d / 2]}>
              <boxGeometry args={[w, wallH, 0.07]} />
              <meshStandardMaterial color="#d5e0ec" roughness={0.55} transparent opacity={0.78} />
            </mesh>
            <mesh position={[cx, wallH / 2, cz + d / 2]}>
              <boxGeometry args={[w, wallH, 0.07]} />
              <meshStandardMaterial color="#d5e0ec" roughness={0.55} transparent opacity={0.78} />
            </mesh>
            <mesh position={[cx - w / 2, wallH / 2, cz]}>
              <boxGeometry args={[0.07, wallH, d]} />
              <meshStandardMaterial color="#d5e0ec" roughness={0.55} transparent opacity={0.78} />
            </mesh>
            <mesh position={[cx + w / 2, wallH / 2, cz]}>
              <boxGeometry args={[0.07, wallH, d]} />
              <meshStandardMaterial color="#d5e0ec" roughness={0.55} transparent opacity={0.78} />
            </mesh>
            <Html position={[lx, 0.08, lz]} style={{ pointerEvents: "none" }}>
              <span data-room-id={room.id} data-room-label={room.label} />
            </Html>
          </group>
        );
      })}
    </group>
  );
}

function MeetingTable3D() {
  const [wx, , wz] = toWorld(1120, 780);
  return (
    <group position={[wx, 0, wz]}>
      <mesh position={[0, 0.72, 0]} receiveShadow castShadow>
        <boxGeometry args={[3.6, 0.08, 1.2]} />
        <meshStandardMaterial color="#efe8dc" roughness={0.48} />
      </mesh>
      {[-1.5, 1.5].map((sx) =>
        [-0.48, 0.48].map((sz) => (
          <mesh key={`${sx}-${sz}`} position={[sx, 0.36, sz]}>
            <boxGeometry args={[0.08, 0.72, 0.08]} />
            <meshStandardMaterial color="#3a3228" />
          </mesh>
        )),
      )}
      {[-1.15, 0, 1.15].map((sx) => (
        <mesh key={`chair-${sx}`} position={[sx, 0.32, 0.85]}>
          <boxGeometry args={[0.42, 0.12, 0.42]} />
          <meshStandardMaterial color="#2a2e36" roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

function OfficeDecor() {
  return (
    <group>
      <OfficeFurnishings />
      <MeetingTable3D />
      <Html position={toWorld(220, 36)} style={{ pointerEvents: "none" }}>
        <span data-office-brand="axpm" />
      </Html>
    </group>
  );
}

export function OfficeScene(props: {
  members: BoardMember[];
  selectedId: string | null;
  statusLabel: (member: BoardMember) => string;
  onSelect: (id: string) => void;
  poses: Map<string, CharacterHandoffView>;
  plans: HandoffPlan[];
  t: number;
  reducedMotion: boolean;
  resetNonce: number;
  ariaLabel: string;
}) {
  const { members, selectedId, statusLabel, onSelect, poses, plans, t, reducedMotion, resetNonce, ariaLabel } = props;
  const presentation = useMemo(() => {
    const spacedPlans = plans.map(plan => spaceHandoffForChibis(plan, members));
    const spacedPoses = new Map(poses);
    for (const plan of spacedPlans) {
      spacedPoses.set(plan.giverId, poseFor("giver", t, plan.giverWalkX, plan.giverWalkY));
      spacedPoses.set(plan.receiverId, poseFor("receiver", t, plan.receiverWalkX, plan.receiverWalkY));
    }
    return { plans: spacedPlans, poses: spacedPoses };
  }, [plans, members, poses, t]);
  const selected = members.find((member) => member.id === selectedId) ?? null;
  const focus = selected ? focusPointFor(selected) : null;

  return (
    <div
      className="relative h-[clamp(520px,64vw,820px)] w-full overflow-hidden rounded-md bg-[#111521]"
      data-office-mode="3d"
      data-camera-focus={selectedId ?? ""}
      data-handoff-t={t.toFixed(3)}
      role="img"
      aria-label={ariaLabel}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: wideCameraPosition(1.6), fov: WIDE_FOV, near: 0.1, far: 240 }}
        gl={{ antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: "high-performance" }}
        onCreated={({ scene, gl }) => {
          scene.background = BG;
          gl.setClearColor(BG, 1);
        }}
        onPointerMissed={() => onSelect("")}
      >
        <ambientLight intensity={0.88} color="#fff6ea" />
        <directionalLight
          position={[16, 20, 14]}
          intensity={1.55}
          color="#fff3e8"
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-near={2}
          shadow-camera-far={80}
          shadow-camera-left={-28}
          shadow-camera-right={28}
          shadow-camera-top={24}
          shadow-camera-bottom={-24}
        />
        <pointLight position={[-10, 5, -10]} intensity={0.7} color="#b9e3f7" distance={40} />
        <pointLight position={[16, 5, 2]} intensity={0.45} color="#ffe1c4" distance={32} />
        <hemisphereLight color="#fff7e8" groundColor="#b89462" intensity={0.48} />

        <OrbitControls
          makeDefault
          enableDamping
          dampingFactor={0.08}
          enablePan
          minDistance={4.2}
          maxDistance={180}
          minPolarAngle={0.35}
          maxPolarAngle={Math.PI / 2 - 0.16}
          target={WIDE_TARGET}
        />
        <CameraRig focus={focus} focusKey={selectedId} resetNonce={resetNonce} reducedMotion={reducedMotion} />

        <FloorAndRooms />
        <OfficeDecor />

        {members.map((member) => (
          <DeskSet key={`desk-${member.id}`} member={member} selected={member.id === selectedId} />
        ))}
        {members.map((member) => (
          <HeroFigure3D
            key={member.id}
            member={member}
            selected={member.id === selectedId}
            statusLabel={statusLabel(member)}
            hideLabel={Boolean(selectedId)}
            handoff={presentation.poses.get(member.id)}
            reducedMotion={reducedMotion}
            onSelect={onSelect}
          />
        ))}
        {presentation.plans.map((plan) => (
          <HandoffFolder3D key={`${plan.giverId}-${plan.receiverId}`} plan={plan} t={t} reducedMotion={reducedMotion} />
        ))}
      </Canvas>
    </div>
  );
}

