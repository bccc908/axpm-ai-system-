"use client";

import { FLOOR_WORLD_D, FLOOR_WORLD_W, spanX, spanZ, toWorld } from "@/components/team-office/office-coords";

const WALL = "#eef3f8";
const TRIM = "#d5dee8";
const WOOD = "#d3ae7a";
const WOOD_LINE = "#c0925a";
const GLASS = "#9ecdeb";
const POT = "#c46a4a";
const LEAF = ["#2f8a4a", "#3ea35a", "#247a40"] as const;

function BayGlass({ width, height }: { width: number; height: number }) {
  return (
    <group>
      <mesh>
        <boxGeometry args={[width, height, 0.05]} />
        <meshStandardMaterial color={GLASS} emissive="#d7eef8" emissiveIntensity={0.28} roughness={0.12} metalness={0.18} transparent opacity={0.86} />
      </mesh>
      <mesh position={[0, 0, 0.03]}>
        <boxGeometry args={[0.05, height, 0.04]} />
        <meshStandardMaterial color="#f7fbff" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.02, 0.03]}>
        <boxGeometry args={[width, 0.05, 0.04]} />
        <meshStandardMaterial color="#f7fbff" roughness={0.4} />
      </mesh>
    </group>
  );
}

function LetterA({ x }: { x: number }) {
  return (
    <group position={[x, 0, 0]}>
      <mesh position={[-0.16, 0, 0]} rotation={[0, 0, 0.38]}><boxGeometry args={[0.1, 0.82, 0.16]} /><meshStandardMaterial color="#f4f7fb" roughness={0.32} /></mesh>
      <mesh position={[0.16, 0, 0]} rotation={[0, 0, -0.38]}><boxGeometry args={[0.1, 0.82, 0.16]} /><meshStandardMaterial color="#f4f7fb" roughness={0.32} /></mesh>
      <mesh position={[0, -0.06, 0.01]}><boxGeometry args={[0.28, 0.1, 0.16]} /><meshStandardMaterial color="#f4f7fb" roughness={0.32} /></mesh>
    </group>
  );
}

function LetterX({ x }: { x: number }) {
  return (
    <group position={[x, 0, 0]}>
      <mesh rotation={[0, 0, 0.46]}><boxGeometry args={[0.1, 0.86, 0.16]} /><meshStandardMaterial color="#f4f7fb" roughness={0.32} /></mesh>
      <mesh rotation={[0, 0, -0.46]}><boxGeometry args={[0.1, 0.86, 0.16]} /><meshStandardMaterial color="#f4f7fb" roughness={0.32} /></mesh>
    </group>
  );
}

function LetterP({ x }: { x: number }) {
  return (
    <group position={[x, 0, 0]}>
      <mesh position={[-0.14, 0, 0]}><boxGeometry args={[0.1, 0.8, 0.16]} /><meshStandardMaterial color="#f4f7fb" roughness={0.32} /></mesh>
      <mesh position={[0.02, 0.22, 0]}><boxGeometry args={[0.28, 0.12, 0.16]} /><meshStandardMaterial color="#f4f7fb" roughness={0.32} /></mesh>
      <mesh position={[0.1, 0.08, 0]}><boxGeometry args={[0.12, 0.28, 0.16]} /><meshStandardMaterial color="#f4f7fb" roughness={0.32} /></mesh>
      <mesh position={[0.02, -0.06, 0]}><boxGeometry args={[0.28, 0.12, 0.16]} /><meshStandardMaterial color="#f4f7fb" roughness={0.32} /></mesh>
    </group>
  );
}

function LetterM({ x }: { x: number }) {
  return (
    <group position={[x, 0, 0]}>
      <mesh position={[-0.22, 0, 0]}><boxGeometry args={[0.1, 0.8, 0.16]} /><meshStandardMaterial color="#f4f7fb" roughness={0.32} /></mesh>
      <mesh position={[0.22, 0, 0]}><boxGeometry args={[0.1, 0.8, 0.16]} /><meshStandardMaterial color="#f4f7fb" roughness={0.32} /></mesh>
      <mesh position={[-0.1, 0.12, 0]} rotation={[0, 0, 0.7]}><boxGeometry args={[0.1, 0.46, 0.16]} /><meshStandardMaterial color="#f4f7fb" roughness={0.32} /></mesh>
      <mesh position={[0.1, 0.12, 0]} rotation={[0, 0, -0.7]}><boxGeometry args={[0.1, 0.46, 0.16]} /><meshStandardMaterial color="#f4f7fb" roughness={0.32} /></mesh>
    </group>
  );
}

export function AxpmLetterSign() {
  const [wx, , wz] = toWorld(220, 30);
  return (
    <group position={[wx, 2.15, wz - 0.12]} userData={{ officeBrand: "axpm" }}>
      <LetterA x={-0.95} />
      <LetterX x={-0.32} />
      <LetterP x={0.32} />
      <LetterM x={0.98} />
    </group>
  );
}

export function Plant3D({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  const [wx, , wz] = toWorld(x, y);
  return (
    <group position={[wx, 0, wz]} scale={scale}>
      <mesh position={[0, 0.16, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.13, 0.32, 12]} />
        <meshStandardMaterial color={POT} roughness={0.62} />
      </mesh>
      <mesh position={[0, 0.58, 0]} castShadow>
        <sphereGeometry args={[0.28, 14, 12]} />
        <meshStandardMaterial color={LEAF[0]} roughness={0.55} />
      </mesh>
      <mesh position={[-0.16, 0.78, 0.06]} castShadow>
        <sphereGeometry args={[0.2, 12, 10]} />
        <meshStandardMaterial color={LEAF[1]} roughness={0.52} />
      </mesh>
      <mesh position={[0.15, 0.82, -0.05]} castShadow>
        <sphereGeometry args={[0.22, 12, 10]} />
        <meshStandardMaterial color={LEAF[2]} roughness={0.52} />
      </mesh>
      <mesh position={[0.02, 1.02, 0.04]}>
        <sphereGeometry args={[0.14, 10, 8]} />
        <meshStandardMaterial color={LEAF[1]} roughness={0.5} />
      </mesh>
    </group>
  );
}

function Bookshelf({ x, y, rotateY = 0 }: { x: number; y: number; rotateY?: number }) {
  const [wx, , wz] = toWorld(x, y);
  return (
    <group position={[wx, 0, wz]} rotation={[0, rotateY, 0]}>
      <mesh position={[0, 0.95, 0]} castShadow>
        <boxGeometry args={[1.15, 1.9, 0.32]} />
        <meshStandardMaterial color="#3a3228" roughness={0.62} />
      </mesh>
      {[0.35, 0.85, 1.35].map((h) => (
        <mesh key={h} position={[0, h, 0.02]}>
          <boxGeometry args={[1.05, 0.05, 0.28]} />
          <meshStandardMaterial color="#2c261e" />
        </mesh>
      ))}
      {[-0.38, -0.14, 0.1, 0.34].map((sx, bookI) => (
        <mesh key={sx} position={[sx, 1.08, 0.08]}>
          <boxGeometry args={[0.16, 0.32, 0.1]} />
          <meshStandardMaterial color={["#ff6a32", "#089fac", "#7e8aa3", "#e8b86d"][bookI]} />
        </mesh>
      ))}
    </group>
  );
}

function Sofa({ x, y }: { x: number; y: number }) {
  const [wx, , wz] = toWorld(x, y);
  return (
    <group position={[wx, 0, wz]}>
      <mesh position={[0, 0.28, 0]} castShadow>
        <boxGeometry args={[2.2, 0.34, 0.72]} />
        <meshStandardMaterial color="#463552" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.58, -0.26]}>
        <boxGeometry args={[2.2, 0.48, 0.2]} />
        <meshStandardMaterial color="#5a4468" roughness={0.66} />
      </mesh>
      {[-0.98, 0.98].map((sx) => (
        <mesh key={sx} position={[sx, 0.5, 0.02]}>
          <boxGeometry args={[0.2, 0.42, 0.72]} />
          <meshStandardMaterial color="#5a4468" />
        </mesh>
      ))}
    </group>
  );
}

function CoffeeStation({ x, y }: { x: number; y: number }) {
  const [wx, , wz] = toWorld(x, y);
  return (
    <group position={[wx, 0, wz]}>
      <mesh position={[0, 0.55, 0]} castShadow>
        <boxGeometry args={[1.35, 1.1, 0.48]} />
        <meshStandardMaterial color="#efe8dc" roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.12, 0]}>
        <boxGeometry args={[1.4, 0.08, 0.52]} />
        <meshStandardMaterial color="#f7f1e6" roughness={0.42} />
      </mesh>
      <mesh position={[-0.28, 1.32, 0]} castShadow>
        <boxGeometry args={[0.34, 0.32, 0.28]} />
        <meshStandardMaterial color="#2a3140" roughness={0.4} metalness={0.25} />
      </mesh>
      <mesh position={[0.22, 1.24, 0.08]}>
        <cylinderGeometry args={[0.07, 0.07, 0.12, 12]} />
        <meshStandardMaterial color="#f3f0ea" />
      </mesh>
      <mesh position={[0.42, 1.22, 0.06]}>
        <cylinderGeometry args={[0.05, 0.05, 0.1, 12]} />
        <meshStandardMaterial color="#d9ecec" />
      </mesh>
    </group>
  );
}

function Pendant({ x, z, color = "#fff4dc" }: { x: number; z: number; color?: string }) {
  return (
    <group position={[x, 3.35, z]}>
      <mesh>
        <cylinderGeometry args={[0.22, 0.3, 0.12, 16]} />
        <meshStandardMaterial color="#f4f7fb" emissive={color} emissiveIntensity={0.55} roughness={0.35} />
      </mesh>
      <pointLight intensity={0.4} distance={10} color={color} />
    </group>
  );
}

function CityBackdrop() {
  const back = -FLOOR_WORLD_D / 2 - 2.4;
  const right = FLOOR_WORLD_W / 2 + 2.4;
  const blocks = [
    [-12, 3.2, 2.2, 6.2, 1.8],
    [-8, 5.1, 1.8, 10, 1.8],
    [-4.6, 2.6, 1.6, 5.1, 1.6],
    [-1, 6.4, 2, 12.6, 1.8],
    [3.2, 3.8, 1.7, 7.4, 1.6],
    [7.4, 5.6, 2.1, 11, 1.8],
    [11.6, 2.9, 1.8, 5.6, 1.7],
  ] as const;
  return (
    <group>
      <mesh position={[0, 6, back - 4]} rotation={[0, 0, 0]}>
        <planeGeometry args={[80, 18]} />
        <meshBasicMaterial color="#b9d7ee" />
      </mesh>
      {blocks.map((b, i) => (
        <mesh key={`b-${i}`} position={[b[0], b[1] / 2, back - 0.8]}>
          <boxGeometry args={[b[2], b[1], b[4]]} />
          <meshStandardMaterial color={i % 2 ? "#dfe7ef" : "#cfd8e4"} roughness={0.85} />
        </mesh>
      ))}
      {blocks.slice(0, 5).map((b, i) => (
        <mesh key={`r-${i}`} position={[right + 0.8, b[1] / 2 + 0.4, -6 + i * 4.2]}>
          <boxGeometry args={[b[4], b[1] + 0.8, b[2] + 0.4]} />
          <meshStandardMaterial color={i % 2 ? "#d5dee8" : "#e4ebf2"} roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}

export function OfficeShell() {
  const outerH = 3.15;
  const back = -FLOOR_WORLD_D / 2;
  const right = FLOOR_WORLD_W / 2;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[FLOOR_WORLD_W + 8, FLOOR_WORLD_D + 8]} />
        <meshStandardMaterial color="#c9d9e8" roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[FLOOR_WORLD_W + 1.8, FLOOR_WORLD_D + 1.8]} />
        <meshStandardMaterial color={WOOD} roughness={0.78} />
      </mesh>
      {Array.from({ length: 23 }, (_, i) => {
        const x = -FLOOR_WORLD_W / 2 + (i + 0.5) * (FLOOR_WORLD_W / 23);
        return (
          <mesh key={`plank-${i}`} position={[x, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.04, FLOOR_WORLD_D]} />
            <meshStandardMaterial color={WOOD_LINE} />
          </mesh>
        );
      })}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.3, 0.018, 0.2]} receiveShadow>
        <planeGeometry args={[FLOOR_WORLD_W - 2.4, FLOOR_WORLD_D - 2.2]} />
        <meshStandardMaterial color="#6d4b9c" roughness={0.82} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.3, 0.022, 0.2]} receiveShadow>
        <planeGeometry args={[FLOOR_WORLD_W - 3.3, FLOOR_WORLD_D - 3.1]} />
        <meshStandardMaterial color="#7b58ad" roughness={0.8} />
      </mesh>

      {/* Solid front and left walls; windowed back and right walls. */}
      <mesh position={[0, outerH / 2, FLOOR_WORLD_D / 2 + 0.08]} receiveShadow>
        <boxGeometry args={[FLOOR_WORLD_W + 0.4, outerH, 0.16]} />
        <meshStandardMaterial color={WALL} roughness={0.78} />
      </mesh>
      <mesh position={[-FLOOR_WORLD_W / 2 - 0.08, outerH / 2, 0]} receiveShadow>
        <boxGeometry args={[0.16, outerH, FLOOR_WORLD_D + 0.4]} />
        <meshStandardMaterial color={WALL} roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.42, back - 0.02]} receiveShadow>
        <boxGeometry args={[FLOOR_WORLD_W + 0.4, 0.84, 0.16]} />
        <meshStandardMaterial color={TRIM} roughness={0.7} />
      </mesh>
      <mesh position={[0, 2.85, back - 0.02]}>
        <boxGeometry args={[FLOOR_WORLD_W + 0.4, 0.55, 0.16]} />
        <meshStandardMaterial color={WALL} roughness={0.76} />
      </mesh>
      {[-12, -6, 0, 6, 12].map((x) => (
        <group key={`bw-${x}`} position={[x, 1.7, back - 0.06]}>
          <BayGlass width={4.4} height={1.7} />
        </group>
      ))}
      <mesh position={[right + 0.02, 0.42, 0]} receiveShadow>
        <boxGeometry args={[0.16, 0.84, FLOOR_WORLD_D + 0.4]} />
        <meshStandardMaterial color={TRIM} roughness={0.7} />
      </mesh>
      <mesh position={[right + 0.02, 2.85, 0]}>
        <boxGeometry args={[0.16, 0.55, FLOOR_WORLD_D + 0.4]} />
        <meshStandardMaterial color={WALL} roughness={0.76} />
      </mesh>
      {[-8, -2.5, 3, 8.5].map((z) => (
        <group key={`rw-${z}`} position={[right + 0.06, 1.7, z]} rotation={[0, Math.PI / 2, 0]}>
          <BayGlass width={4.2} height={1.7} />
        </group>
      ))}
      <CityBackdrop />
      <AxpmLetterSign />
    </group>
  );
}

export function OfficeFurnishings() {
  return (
    <group>
      <Plant3D x={70} y={70} scale={2.6} />
      <Plant3D x={360} y={70} scale={2.2} />
      <Plant3D x={740} y={70} scale={2.4} />
      <Plant3D x={1100} y={70} scale={2.3} />
      <Plant3D x={1410} y={70} scale={2.7} />
      <Plant3D x={70} y={390} scale={2.2} />
      <Plant3D x={500} y={390} scale={1.9} />
      <Plant3D x={1410} y={390} scale={2.3} />
      <Plant3D x={70} y={900} scale={2.5} />
      <Plant3D x={1080} y={900} scale={2.2} />
      <Plant3D x={1410} y={900} scale={2.6} />
      <Bookshelf x={48} y={210} />
      <Bookshelf x={900} y={70} />
      <Bookshelf x={48} y={700} rotateY={0.08} />
      <Sofa x={128} y={110} />
      <CoffeeStation x={1410} y={250} />
      <Pendant x={-8} z={-4} />
      <Pendant x={2} z={-4} />
      <Pendant x={10} z={-4} />
      <Pendant x={-8} z={3} color="#ffe9d2" />
      <Pendant x={6} z={3} color="#ffe9d2" />
      <Pendant x={-2} z={8} />
    </group>
  );
}

export function RoomRug({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const [cx, , cz] = toWorld(x + w / 2, y + h / 2);
  return (
    <mesh position={[cx, 0.026, cz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[spanX(w) - 0.55, spanZ(h) - 0.55]} />
      <meshStandardMaterial color="#7452a8" roughness={0.8} />
    </mesh>
  );
}
