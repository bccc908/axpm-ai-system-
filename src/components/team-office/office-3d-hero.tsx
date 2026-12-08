"use client";

import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { CanvasTexture, type Group } from "three";
import { AVATAR_LOOKS, statusColor, type AvatarLook } from "@/components/team-office/character-avatar";
import { AVATAR_SCALE, type CharacterHandoffView, type HandoffPlan, propPosition } from "@/lib/team-office/handoffs";
import type { BoardMember } from "@/lib/team-office/types";
import { CHIBI_COLOURS, CHIBI_SCALE, DESK_SCALE, HELMET_SCALE, SEATED_Z_OFFSET, seatedHelmetHeight } from "@/components/team-office/office-3d-layout";
import { toWorld } from "@/components/team-office/office-coords";

/** Keep desks at their existing size; enlarge only the short, toy-like staff. */

const DEFAULT_LOOK: AvatarLook = {
  skin: "#e8c4a0",
  hair: "#1b2744",
  hairStyle: "short",
  primary: "#3d4a63",
  secondary: "#2a3144",
  accent: "#089fac",
  metal: "#c5d0dc",
  boot: "#1a1f2c",
  shoulders: "light",
  emblem: "chevron",
};

function Suit({ color, metalness = 0.35, roughness = 0.28 }: { color: string; metalness?: number; roughness?: number }) {
  return <meshStandardMaterial color={color} metalness={metalness} roughness={roughness} />;
}

function ChestEmblem({ look }: { look: AvatarLook }) {
  const c = look.accent;
  const m = look.metal;
  const z = 0.2;
  switch (look.emblem) {
    case "ring":
      return <mesh position={[0, 0.02, z]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.055, 0.014, 8, 18]} /><meshStandardMaterial color={c} metalness={0.6} roughness={0.3} /></mesh>;
    case "compass":
      return (
        <group position={[0, 0.02, z]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.055, 0.012, 8, 16]} /><meshStandardMaterial color={m} metalness={0.7} roughness={0.28} /></mesh>
          <mesh><boxGeometry args={[0.016, 0.09, 0.016]} /><meshStandardMaterial color={c} metalness={0.5} roughness={0.35} /></mesh>
        </group>
      );
    case "bracket":
      return (
        <group position={[0, 0.02, z]}>
          <mesh position={[-0.04, 0, 0]}><boxGeometry args={[0.022, 0.09, 0.016]} /><meshStandardMaterial color={c} metalness={0.45} roughness={0.4} /></mesh>
          <mesh position={[0.04, 0, 0]}><boxGeometry args={[0.022, 0.09, 0.016]} /><meshStandardMaterial color={c} metalness={0.45} roughness={0.4} /></mesh>
        </group>
      );
    case "care":
      return <mesh position={[0, 0.02, z]} scale={[1, 1.1, 0.5]}><sphereGeometry args={[0.055, 12, 10]} /><meshStandardMaterial color={c} metalness={0.2} roughness={0.45} /></mesh>;
    case "wave":
      return (
        <group position={[0, 0.02, z]}>
          <mesh position={[0, 0.04, 0]}><boxGeometry args={[0.11, 0.016, 0.016]} /><meshStandardMaterial color={c} /></mesh>
          <mesh position={[0, 0, 0]}><boxGeometry args={[0.09, 0.016, 0.016]} /><meshStandardMaterial color={c} /></mesh>
          <mesh position={[0, -0.04, 0]}><boxGeometry args={[0.07, 0.016, 0.016]} /><meshStandardMaterial color={c} /></mesh>
        </group>
      );
    case "diamond":
      return <mesh position={[0, 0.02, z]} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.07, 0.07, 0.02]} /><meshStandardMaterial color={c} metalness={0.55} roughness={0.3} /></mesh>;
    case "flare":
      return <mesh position={[0, 0.02, z]}><coneGeometry args={[0.055, 0.11, 4]} /><meshStandardMaterial color={c} metalness={0.4} roughness={0.35} /></mesh>;
    case "path":
      return <mesh position={[0, 0.02, z]}><boxGeometry args={[0.03, 0.11, 0.016]} /><meshStandardMaterial color={c} /></mesh>;
    case "seal":
      return <mesh position={[0, 0.02, z]}><cylinderGeometry args={[0.055, 0.055, 0.02, 12]} /><meshStandardMaterial color={m} metalness={0.75} roughness={0.25} /></mesh>;
    case "pillar":
      return <mesh position={[0, 0.02, z]}><boxGeometry args={[0.05, 0.11, 0.024]} /><meshStandardMaterial color={c} metalness={0.5} roughness={0.35} /></mesh>;
    case "stars":
      return (
        <group position={[0, 0.02, z]}>
          <mesh position={[0, 0.03, 0]}><octahedronGeometry args={[0.032, 0]} /><meshStandardMaterial color={c} metalness={0.5} roughness={0.3} /></mesh>
          <mesh position={[-0.045, -0.025, 0]}><octahedronGeometry args={[0.024, 0]} /><meshStandardMaterial color={c} metalness={0.5} roughness={0.3} /></mesh>
          <mesh position={[0.045, -0.025, 0]}><octahedronGeometry args={[0.024, 0]} /><meshStandardMaterial color={c} metalness={0.5} roughness={0.3} /></mesh>
        </group>
      );
    case "split":
      return (
        <group position={[0, 0.02, z]}>
          <mesh position={[-0.03, 0, 0]} rotation={[0, 0, 0.4]}><boxGeometry args={[0.022, 0.1, 0.016]} /><meshStandardMaterial color={c} /></mesh>
          <mesh position={[0.03, 0, 0]} rotation={[0, 0, -0.4]}><boxGeometry args={[0.022, 0.1, 0.016]} /><meshStandardMaterial color={look.secondary} /></mesh>
        </group>
      );
    default:
      return (
        <group position={[0, 0.02, z]}>
          <mesh position={[0, 0.025, 0]} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.06, 0.06, 0.016]} /><meshStandardMaterial color={c} metalness={0.45} roughness={0.35} /></mesh>
          <mesh position={[0, -0.03, 0]}><boxGeometry args={[0.08, 0.022, 0.016]} /><meshStandardMaterial color={c} metalness={0.45} roughness={0.35} /></mesh>
        </group>
      );
  }
}

function CuteFace({ look }: { look: AvatarLook }) {
  const skin = look.skin || "#e8c4a0";
  const hair = look.hair || "#1b2744";
  return (
    <group position={[0, -0.02, 0.34]}>
      <mesh position={[0, 0, 0]} scale={[1.16, 1.08, 0.36]}>
        <sphereGeometry args={[0.22, 18, 14]} />
        <meshStandardMaterial color={skin} roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.12, 0.03]} scale={[1.18, 0.48, 0.45]}>
        <sphereGeometry args={[0.17, 12, 10]} />
        <meshStandardMaterial color={hair} roughness={0.7} />
      </mesh>
      <mesh position={[-0.07, 0.05, 0.12]} scale={[1, 1.2, 0.55]}>
        <sphereGeometry args={[0.048, 12, 10]} />
        <meshStandardMaterial color="#1a1f2c" roughness={0.35} />
      </mesh>
      <mesh position={[0.07, 0.05, 0.12]} scale={[1, 1.2, 0.55]}>
        <sphereGeometry args={[0.048, 12, 10]} />
        <meshStandardMaterial color="#1a1f2c" roughness={0.35} />
      </mesh>
      <mesh position={[-0.055, 0.065, 0.155]}>
        <sphereGeometry args={[0.014, 8, 8]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0.085, 0.065, 0.155]}>
        <sphereGeometry args={[0.014, 8, 8]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[-0.09, -0.03, 0.12]} scale={[1, 0.7, 0.4]}>
        <sphereGeometry args={[0.035, 8, 8]} />
        <meshStandardMaterial color="#f0a8a0" roughness={0.6} />
      </mesh>
      <mesh position={[0.09, -0.03, 0.12]} scale={[1, 0.7, 0.4]}>
        <sphereGeometry args={[0.035, 8, 8]} />
        <meshStandardMaterial color="#f0a8a0" roughness={0.6} />
      </mesh>
      <mesh position={[0, -0.055, 0.13]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.05, 0.01, 8, 14, Math.PI]} />
        <meshStandardMaterial color="#c46b6b" roughness={0.5} />
      </mesh>
    </group>
  );
}

function SeatPlate({ seat }: { seat: string }) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#f6f3ec";
      ctx.fillRect(0, 0, 256, 64);
      ctx.fillStyle = "#d8d2c6";
      ctx.fillRect(0, 0, 256, 4);
      ctx.fillRect(0, 60, 256, 4);
      ctx.fillStyle = "#2a3144";
      ctx.font = "bold 26px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(seat.toUpperCase(), 128, 34, 230);
    }
    const map = new CanvasTexture(canvas);
    map.needsUpdate = true;
    return map;
  }, [seat]);
  return (
    <mesh position={[0, 0.455, 0.68]} rotation={[-0.18, 0, 0]} castShadow>
      <boxGeometry args={[0.5, 0.09, 0.03]} />
      <meshStandardMaterial map={texture} roughness={0.48} />
    </mesh>
  );
}

function OfficeChair() {
  return (
    <group position={[0, 0, -0.86]} scale={0.95}>
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[0.22, 0.24, 0.05, 12]} />
        <meshStandardMaterial color="#1c2128" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.32, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.36, 8]} />
        <meshStandardMaterial color="#2a2e36" metalness={0.3} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.52, 0]} castShadow>
        <boxGeometry args={[0.46, 0.1, 0.44]} />
        <meshStandardMaterial color="#2a2e36" roughness={0.58} />
      </mesh>
      <mesh position={[0, 0.78, -0.16]} castShadow>
        <boxGeometry args={[0.46, 0.44, 0.1]} />
        <meshStandardMaterial color="#343a46" roughness={0.58} />
      </mesh>
    </group>
  );
}

export function DeskSet(props: { member: BoardMember; selected: boolean }) {
  const { member, selected } = props;
  const [x, , z] = toWorld(member.x, member.y);
  const working = member.status === "working";
  const waiting = member.status === "waiting";
  const screen = selected ? "#1a3140" : "#1a1f28";

  return (
    <group position={[x, 0, z]}>
      <group scale={DESK_SCALE}>
      <mesh position={[0, 0.4, 0.38]} castShadow receiveShadow>
        <boxGeometry args={[0.98, 0.08, 0.64]} />
        <meshStandardMaterial color="#f3eee6" roughness={0.42} />
      </mesh>
      <mesh position={[0, 0.2, 0.38]} castShadow>
        <boxGeometry args={[0.9, 0.36, 0.56]} />
        <meshStandardMaterial color="#3a414c" roughness={0.58} />
      </mesh>
      <mesh position={[0, 0.44, 0.08]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.42, 0.18]} />
        <meshStandardMaterial color="#2a3140" roughness={0.55} />
      </mesh>
      <mesh position={[0.28, 0.46, 0.18]}>
        <cylinderGeometry args={[0.05, 0.05, 0.08, 12]} />
        <meshStandardMaterial color="#efe8dc" roughness={0.45} />
      </mesh>
      <mesh position={[0.28, 0.51, 0.18]}>
        <cylinderGeometry args={[0.06, 0.055, 0.03, 12]} />
        <meshStandardMaterial color="#d9ecec" roughness={0.4} />
      </mesh>
      <mesh position={[-0.32, 0.48, 0.16]} scale={[1, 0.7, 1]}>
        <sphereGeometry args={[0.05, 8, 8]} />
        <meshStandardMaterial color="#2f8a4a" roughness={0.6} />
      </mesh>
      <mesh position={[-0.32, 0.445, 0.16]}>
        <cylinderGeometry args={[0.03, 0.035, 0.05, 8]} />
        <meshStandardMaterial color="#c46a4a" />
      </mesh>
      <mesh position={[0, 0.36, -0.22]} castShadow>
        <boxGeometry args={[0.42, 0.08, 0.42]} />
        <meshStandardMaterial color="#2a2e36" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.62, -0.38]} castShadow>
        <boxGeometry args={[0.42, 0.44, 0.1]} />
        <meshStandardMaterial color="#2a2e36" roughness={0.55} />
      </mesh>
      <mesh position={[0, 1.12, 0.14]} castShadow>
        <boxGeometry args={[0.62, 0.42, 0.05]} />
        <meshStandardMaterial color="#1c2128" roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.12, 0.175]}>
        <boxGeometry args={[0.56, 0.36, 0.02]} />
        <meshStandardMaterial color={screen} emissive={working ? "#089fac" : waiting ? "#fbbf24" : "#1b2530"} emissiveIntensity={working ? 0.5 : waiting ? 0.22 : 0.08} />
      </mesh>
      <mesh position={[0, 0.88, 0.14]}><boxGeometry args={[0.07, 0.1, 0.05]} /><meshStandardMaterial color="#2a3142" /></mesh>
      <SeatPlate seat={member.seat} />
      <OfficeChair />
      </group>
    </group>
  );
}

export function HeroFigure3D(props: {
  member: BoardMember;
  selected: boolean;
  statusLabel: string;
  dimmed?: boolean;
  hideLabel?: boolean;
  handoff?: CharacterHandoffView;
  reducedMotion: boolean;
  onSelect: (id: string) => void;
}) {
  const { member, selected, statusLabel, dimmed, hideLabel, handoff, reducedMotion, onSelect } = props;
  const baseLook = AVATAR_LOOKS[member.id] ?? DEFAULT_LOOK;
  const look = { ...baseLook, primary: CHIBI_COLOURS[member.id] ?? baseLook.primary };
  const accent = statusColor(member.status, selected);
  const figure = useRef<Group>(null);
  const leftArm = useRef<Group>(null);
  const rightArm = useRef<Group>(null);
  const leftLeg = useRef<Group>(null);
  const rightLeg = useRef<Group>(null);

  const wx = member.x + (handoff?.x ?? 0) * AVATAR_SCALE;
  const wy = member.y + (handoff?.y ?? 0) * AVATAR_SCALE;
  const [x, , z] = toWorld(wx, wy);

  const phase = handoff?.phase ?? "sit";
  const standing = phase === "stand" || phase === "walk" || phase === "reach";
  const hipY = standing ? 0.4 : 0.32;
  const badge = member.status === "working" || member.status === "blocked" || member.status === "waiting";

  useFrame((state) => {
    const time = state.clock.getElapsedTime();
    if (reducedMotion) {
      if (leftArm.current) leftArm.current.rotation.x = standing ? 0.15 : 0.55;
      if (rightArm.current) rightArm.current.rotation.x = standing ? 0.15 : 0.55;
      if (leftLeg.current) leftLeg.current.rotation.x = standing ? 0 : 0.95;
      if (rightLeg.current) rightLeg.current.rotation.x = standing ? 0 : 0.95;
      return;
    }
    const stride = handoff?.stride ?? 0;
    if (phase === "walk") {
      if (leftLeg.current) leftLeg.current.rotation.x = stride * 0.7;
      if (rightLeg.current) rightLeg.current.rotation.x = -stride * 0.7;
      if (leftArm.current) leftArm.current.rotation.x = -stride * 0.55;
      if (rightArm.current) rightArm.current.rotation.x = stride * 0.55;
    } else if (phase === "reach") {
      if (leftLeg.current) leftLeg.current.rotation.x = 0.05;
      if (rightLeg.current) rightLeg.current.rotation.x = 0.05;
      if (leftArm.current) leftArm.current.rotation.x = 0.2;
      if (rightArm.current) {
        rightArm.current.rotation.x = -1.05;
        rightArm.current.rotation.z = -0.15;
      }
    } else if (!standing && member.status === "working") {
      if (leftLeg.current) leftLeg.current.rotation.x = 0.95;
      if (rightLeg.current) rightLeg.current.rotation.x = 0.95;
      if (leftArm.current) leftArm.current.rotation.x = 0.7 + Math.sin(time * 7 + 0.4) * 0.18;
      if (rightArm.current) rightArm.current.rotation.x = 0.7 + Math.sin(time * 7) * 0.18;
    } else {
      if (leftLeg.current) leftLeg.current.rotation.x = standing ? 0.04 : 0.95;
      if (rightLeg.current) rightLeg.current.rotation.x = standing ? 0.04 : 0.95;
      if (leftArm.current) leftArm.current.rotation.x = standing ? 0.12 : 0.55;
      if (rightArm.current) rightArm.current.rotation.x = standing ? 0.12 : 0.55;
      if (rightArm.current) rightArm.current.rotation.z = 0;
    }
    if (figure.current && phase !== "walk") {
      figure.current.position.y = Math.sin(time * 1.6) * 0.012;
    } else if (figure.current) {
      figure.current.position.y = 0;
    }
  });

  return (
    <group
      position={[x, 0, z]}
      onClick={(event) => {
        event.stopPropagation();
        onSelect(member.id);
      }}
      onPointerOver={() => {
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "auto";
      }}
    >
      {/* Scale the chibi and its click target together so the figure stays in one piece. */}
      <group position={[0, 0, standing ? 0.1 : -0.72]} scale={CHIBI_SCALE}>
      {/* Invisible click target so a chibi is still easy to select. */}
      <mesh position={[0, 0.72, 0]} renderOrder={-1}>
        <cylinderGeometry args={[0.43, 0.43, 1.5, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <Html position={[0, 0.95, 0.22]} center style={{ pointerEvents: "none" }} zIndexRange={[2, 0]}>
        <span data-figure-anchor={member.id} style={{ display: "block", width: 6, height: 6 }} />
      </Html>
      {/* The whole figure lives in one group so the head cannot detach from the body. */}
      <group ref={figure} position={[0, 0, 0]} visible={!dimmed}>
        <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[0.28, 16]} />
          <meshStandardMaterial color="#000000" transparent opacity={0.28} />
        </mesh>

        <group ref={leftLeg} position={[-0.1, hipY, 0]}>
          <mesh position={[0, -0.16, 0]} castShadow>
            <capsuleGeometry args={[0.08, 0.16, 6, 10]} />
            <Suit color={look.primary} />
          </mesh>
          <mesh position={[0, -0.3, 0.04]} castShadow>
            <sphereGeometry args={[0.09, 12, 10]} />
            <meshStandardMaterial color={look.boot} roughness={0.5} />
          </mesh>
        </group>
        <group ref={rightLeg} position={[0.1, hipY, 0]}>
          <mesh position={[0, -0.16, 0]} castShadow>
            <capsuleGeometry args={[0.08, 0.16, 6, 10]} />
            <Suit color={look.primary} />
          </mesh>
          <mesh position={[0, -0.3, 0.04]} castShadow>
            <sphereGeometry args={[0.09, 12, 10]} />
            <meshStandardMaterial color={look.boot} roughness={0.5} />
          </mesh>
        </group>

        <mesh position={[0, hipY + 0.22, 0]} castShadow>
          <capsuleGeometry args={[0.22, 0.18, 8, 16]} />
          <Suit color={look.primary} />
        </mesh>
        <mesh position={[0, hipY + 0.2, 0.02]} scale={[0.92, 0.85, 0.85]}>
          <sphereGeometry args={[0.2, 14, 12]} />
          <Suit color={look.secondary} metalness={0.28} roughness={0.32} />
        </mesh>
        <group position={[0, hipY + 0.18, 0]}>
          <ChestEmblem look={look} />
        </group>

        <group ref={leftArm} position={[-0.26, hipY + 0.3, 0]}>
          <mesh position={[0, -0.12, 0]} castShadow>
            <capsuleGeometry args={[0.07, 0.14, 6, 10]} />
            <Suit color={look.primary} />
          </mesh>
          <mesh position={[0, -0.24, 0]} castShadow>
            <sphereGeometry args={[0.075, 12, 10]} />
            <meshStandardMaterial color={look.metal} metalness={0.45} roughness={0.35} />
          </mesh>
        </group>
        <group ref={rightArm} position={[0.26, hipY + 0.3, 0]}>
          <mesh position={[0, -0.12, 0]} castShadow>
            <capsuleGeometry args={[0.07, 0.14, 6, 10]} />
            <Suit color={look.primary} />
          </mesh>
          <mesh position={[0, -0.24, 0]} castShadow>
            <sphereGeometry args={[0.075, 12, 10]} />
            <meshStandardMaterial color={look.metal} metalness={0.45} roughness={0.35} />
          </mesh>
        </group>

        <group position={[0, hipY + 0.62, 0]} scale={HELMET_SCALE}>
          <mesh castShadow scale={[1.05, 1.08, 0.92]}>
            <sphereGeometry args={[0.3, 20, 16]} />
            <Suit color={look.primary} metalness={0.4} roughness={0.24} />
          </mesh>
          <mesh position={[0, -0.02, 0.26]} rotation={[0, 0, 0]}>
            <circleGeometry args={[0.225, 24]} />
            <meshStandardMaterial color="#1a1f2c" roughness={0.55} />
          </mesh>
          <mesh position={[0, -0.02, 0.264]} rotation={[0, 0, 0]}>
            <ringGeometry args={[0.18, 0.228, 24]} />
            <meshStandardMaterial color={look.metal} metalness={0.65} roughness={0.22} />
          </mesh>
          {/* Rounded ear pods and a small original AXPM helmet ridge. */}
          {[-1, 1].map((side) => (
            <mesh key={side} position={[side * 0.3, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.105, 0.105, 0.09, 16]} />
              <Suit color={look.primary} metalness={0.22} roughness={0.36} />
            </mesh>
          ))}
          <mesh position={[0, 0.285, 0.07]} scale={[1, 0.4, 1]}>
            <sphereGeometry args={[0.085, 12, 8]} />
            <Suit color={look.metal} metalness={0.2} roughness={0.4} />
          </mesh>
          <CuteFace look={look} />
          {badge ? (
            <mesh position={[0.26, 0.16, 0.08]}>
              <sphereGeometry args={[0.045, 10, 8]} />
              <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.7} />
            </mesh>
          ) : null}
        </group>
      </group>

      {dimmed ? (
        <group>
          <mesh position={[0, hipY + 0.35, 0]}>
            <capsuleGeometry args={[0.28, 0.55, 8, 14]} />
            <meshStandardMaterial color={look.primary} transparent opacity={0.28} />
          </mesh>
        </group>
      ) : null}
      </group>

      {/* Names live on desk plaques; this hidden anchor keeps recorder metadata without overlapping labels. */}
      <Html position={[0, standing ? 1.15 : 1.05, standing ? 0.1 : SEATED_Z_OFFSET]} center style={{ pointerEvents: "none" }} zIndexRange={[2, 0]}>
        <span
          data-member-id={member.id}
          data-member-name={member.name}
          data-member-role={member.role}
          data-motion={member.status}
          data-handoff-role={handoff?.role}
          data-handoff-phase={handoff?.phase}
          data-handoff-x={handoff ? handoff.x.toFixed(1) : undefined}
          data-handoff-y={handoff ? handoff.y.toFixed(1) : undefined}
          data-label-mode="plaque"
          data-status-label={statusLabel}
          data-hide-label={hideLabel ? "true" : "false"}
          style={{ display: "block", width: 6, height: 6 }}
        />
      </Html>
    </group>
  );
}

export function HandoffFolder3D(props: { plan: HandoffPlan; t: number; reducedMotion: boolean }) {
  const { plan, t, reducedMotion } = props;
  const p = propPosition(t, plan.prop);
  const bob = useRef<Group>(null);
  const [x, , z] = toWorld(p.x, p.y);

  useFrame((state) => {
    if (!bob.current) return;
    if (reducedMotion || !p.mid) {
      bob.current.position.y = 0;
      bob.current.scale.setScalar(1);
      return;
    }
    const s = 1.08 + Math.sin(state.clock.getElapsedTime() * 4) * 0.04;
    bob.current.scale.setScalar(s);
    bob.current.position.y = 0.08 + Math.sin(state.clock.getElapsedTime() * 3) * 0.05;
  });

  if (!p.visible) return null;

  return (
    <group position={[x, CHIBI_SCALE * 0.62, z]} scale={DESK_SCALE} userData={{ handoffProp: p.mid ? "mid" : "carry" }}>
      <group ref={bob}>
        {p.mid ? (
          <pointLight color="#ff6a32" intensity={1.8} distance={6} />
        ) : null}
        <mesh position={[0, 0, 0]} castShadow>
          <boxGeometry args={[0.38, 0.28, 0.08]} />
          <meshStandardMaterial color="#f3e1c8" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.12, 0.01]}>
          <boxGeometry args={[0.38, 0.08, 0.09]} />
          <meshStandardMaterial color="#ff6a32" metalness={0.15} roughness={0.4} />
        </mesh>
        <mesh position={[0, -0.02, 0.045]}>
          <boxGeometry args={[0.24, 0.02, 0.01]} />
          <meshStandardMaterial color="#c45c20" />
        </mesh>
        <Html center distanceFactor={22} style={{ pointerEvents: "none" }}>
          <span data-handoff-prop={p.mid ? "mid" : "carry"} />
        </Html>
      </group>
    </group>
  );
}

export function focusPointFor(member: BoardMember): [number, number, number] {
  const [x, , z] = toWorld(member.x, member.y);
  // Seated chibis sit slightly behind the desk origin; aim at the helmet, not the desk top.
  return [x, seatedHelmetHeight() * 0.72, z + SEATED_Z_OFFSET];
}
