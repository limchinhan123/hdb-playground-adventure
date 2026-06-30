import { useMemo, useRef, type ReactNode } from 'react';
import { Html, RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { CatmullRomCurve3, DoubleSide, Group, Quaternion, Vector3 } from 'three';
import { useGameState } from './GameState';
import {
  BUS_IDLE_ROUTE_POINTS,
  BUILD_PIECES,
  CHARACTER_SPECS,
  MALL_TRAIN_CENTER,
  MALL_TRAIN_RADIUS,
  SNAP_PADS,
  TIGER_RIDE_POINTS,
  runtimeCharacters,
} from './runtime';
import type { BuildPieceId, CharacterId } from './types';

const palette = {
  sky: '#8ad9ff',
  cream: '#fff3df',
  path: '#ffd987',
  rubberBlue: '#71d8ef',
  rubberPurple: '#c997ff',
  rubberPink: '#ffa9c7',
  rubberYellow: '#f8dd72',
  rubberGreen: '#9de477',
  green: '#27b472',
  deepGreen: '#178b5b',
  yellow: '#ffc928',
  orange: '#ff8a35',
  red: '#f45445',
  blue: '#2778e6',
  teal: '#20c9bf',
  brown: '#b37a44',
  hdb: '#f6eadc',
  hdbShadow: '#d8bda4',
};

function SoftBox({
  position,
  scale,
  color,
  radius = 0.08,
  roughness = 0.72,
  rotation,
  cast = true,
}: {
  position: [number, number, number];
  scale: [number, number, number];
  color: string;
  radius?: number;
  roughness?: number;
  rotation?: [number, number, number];
  cast?: boolean;
}) {
  return (
    <RoundedBox args={scale} radius={radius} smoothness={5} position={position} rotation={rotation} castShadow={cast} receiveShadow>
      <meshStandardMaterial color={color} roughness={roughness} />
    </RoundedBox>
  );
}

function Pole({
  position,
  height,
  color,
  radius = 0.08,
  rotation,
}: {
  position: [number, number, number];
  height: number;
  color: string;
  radius?: number;
  rotation?: [number, number, number];
}) {
  return (
    <mesh position={position} rotation={rotation} castShadow receiveShadow>
      <cylinderGeometry args={[radius, radius, height, 20]} />
      <meshStandardMaterial color={color} metalness={0.04} roughness={0.42} />
    </mesh>
  );
}

function FlatOval({ position, scale, color, rotation = 0 }: { position: [number, number, number]; scale: [number, number, number]; color: string; rotation?: number }) {
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, rotation]} scale={scale} receiveShadow>
      <circleGeometry args={[1, 72]} />
      <meshStandardMaterial color={color} roughness={0.95} />
    </mesh>
  );
}

function Tree({ position, scale = 1, color = palette.green }: { position: [number, number, number]; scale?: number; color?: string }) {
  return (
    <group position={position} scale={scale}>
      <Pole position={[0, 0.78, 0]} height={1.56} color={palette.brown} radius={0.12} />
      {[
        [-0.34, 1.7, 0],
        [0.36, 1.66, 0.12],
        [0, 2.0, -0.22],
        [0.06, 1.9, 0.36],
      ].map((leaf, index) => (
        <mesh key={index} position={leaf as [number, number, number]} castShadow>
          <sphereGeometry args={[0.52, 22, 16]} />
          <meshStandardMaterial color={index % 2 ? '#8ddc42' : color} roughness={0.86} />
        </mesh>
      ))}
    </group>
  );
}

function Bush({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      {[-0.28, 0, 0.28].map((x) => (
        <mesh key={x} position={[x, 0.22, 0]} castShadow receiveShadow>
          <sphereGeometry args={[0.32, 18, 12]} />
          <meshStandardMaterial color="#7bd741" roughness={0.9} />
        </mesh>
      ))}
      {[[-0.22, 0.42, 0.22], [0.14, 0.36, -0.1]].map((flower, index) => (
        <mesh key={index} position={flower as [number, number, number]} castShadow>
          <sphereGeometry args={[0.055, 10, 8]} />
          <meshStandardMaterial color={index ? '#fff7a6' : '#ffffff'} roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
}

function WorldLabel({
  position,
  children,
  tone = 'cream',
}: {
  position: [number, number, number];
  children: ReactNode;
  tone?: 'cream' | 'green' | 'orange';
}) {
  return (
    <Html position={position} center distanceFactor={8.5} pointerEvents="none" zIndexRange={[18, 0]}>
      <div className={`world-label ${tone}`}>{children}</div>
    </Html>
  );
}

function HdbBlock({ position, floors = 8, accent = '#eaa071' }: { position: [number, number, number]; floors?: number; accent?: string }) {
  const windows = [];
  for (let floor = 0; floor < floors; floor += 1) {
    for (let column = 0; column < 5; column += 1) {
      windows.push(
        <SoftBox
          key={`${floor}-${column}`}
          position={[-1.65 + column * 0.82, 0.72 + floor * 0.62, 0.31]}
          scale={[0.36, 0.26, 0.035]}
          color={floor % 2 ? '#9ed2e8' : '#f2d5b5'}
          radius={0.02}
          cast={false}
        />,
      );
    }
  }
  return (
    <group position={position}>
      <SoftBox position={[0, floors * 0.31 + 0.38, 0]} scale={[4.6, floors * 0.62 + 0.42, 0.62]} color={palette.hdb} radius={0.08} cast={false} />
      <SoftBox position={[-2.15, floors * 0.31 + 0.38, 0.35]} scale={[0.38, floors * 0.62 + 0.46, 0.08]} color={accent} radius={0.03} cast={false} />
      <SoftBox position={[-2.16, floors * 0.58, 0.42]} scale={[0.25, 0.58, 0.035]} color="#ffffff" radius={0.02} cast={false} />
      {windows}
    </group>
  );
}

function CurvedSlide({ color = palette.red, points }: { color?: string; points: Vector3[] }) {
  const curve = useMemo(() => new CatmullRomCurve3(points), [points]);
  return (
    <mesh castShadow receiveShadow>
      <tubeGeometry args={[curve, 72, 0.24, 18, false]} />
      <meshStandardMaterial color={color} roughness={0.38} side={DoubleSide} />
    </mesh>
  );
}

function PlaygroundTower() {
  const redSlide = useMemo(() => [
    new Vector3(0.3, 2.02, 0.0),
    new Vector3(0.95, 1.76, 0.05),
    new Vector3(1.25, 1.25, 0.75),
    new Vector3(0.82, 0.75, 1.25),
    new Vector3(1.55, 0.32, 2.05),
    new Vector3(2.35, 0.12, 2.55),
  ], []);
  const yellowSlide = useMemo(() => [
    new Vector3(-1.1, 1.45, 0.35),
    new Vector3(-1.65, 1.0, 1.05),
    new Vector3(-2.3, 0.46, 1.7),
    new Vector3(-3.0, 0.12, 2.15),
  ], []);

  return (
    <group position={[0.4, 0, 1.2]}>
      <SoftBox position={[0, 1.45, 0]} scale={[2.5, 0.22, 1.9]} color="#26a96c" radius={0.12} />
      <SoftBox position={[0, 2.52, 0]} scale={[2.2, 0.26, 1.7]} color={palette.yellow} radius={0.18} />
      {[
        [-1.05, 1.22, -0.72],
        [1.05, 1.22, -0.72],
        [-1.05, 1.22, 0.72],
        [1.05, 1.22, 0.72],
      ].map((position, index) => (
        <Pole key={index} position={position as [number, number, number]} height={2.45} color={index % 2 ? palette.yellow : palette.green} radius={0.09} />
      ))}
      <SoftBox position={[0, 2.05, -0.82]} scale={[2.1, 0.66, 0.16]} color="#f86948" radius={0.08} />
      <SoftBox position={[0, 1.91, 0.84]} scale={[2.15, 0.52, 0.16]} color="#ffe06d" radius={0.08} />
      <CurvedSlide color={palette.red} points={redSlide} />
      <CurvedSlide color="#ffd23f" points={yellowSlide} />
      {Array.from({ length: 7 }, (_, index) => (
        <SoftBox
          key={index}
          position={[-1.68, 0.18 + index * 0.2, -1.02 + index * 0.16]}
          scale={[0.75, 0.11, 0.18]}
          color="#ffcf39"
          radius={0.05}
        />
      ))}
      <group position={[3.45, 0.02, 1.7]} rotation={[0, 0, -0.48]}>
        <SoftBox position={[0, 0.72, 0]} scale={[1.28, 1.45, 0.16]} color="#705650" radius={0.09} />
        {[
          [-0.36, 0.28, -0.11],
          [0.16, 0.24, -0.11],
          [0.38, 0.58, -0.11],
          [-0.08, 0.82, -0.11],
          [0.32, 1.15, -0.11],
          [-0.38, 1.2, -0.11],
        ].map((position, index) => (
          <mesh key={index} position={position as [number, number, number]} castShadow>
            <sphereGeometry args={[0.12, 16, 10]} />
            <meshStandardMaterial color={[palette.orange, palette.blue, palette.green][index % 3]} roughness={0.65} />
          </mesh>
        ))}
      </group>
      <group position={[-2.75, 0.56, -1.18]}>
        <Pole position={[0, 0.5, 0]} height={1.0} color={palette.yellow} radius={0.055} rotation={[Math.PI / 2, 0, 0]} />
        <Pole position={[0.33, 0.5, 0]} height={1.0} color={palette.yellow} radius={0.055} rotation={[Math.PI / 2, 0, 0]} />
        {[-0.36, -0.12, 0.12, 0.36].map((z) => (
          <Pole key={z} position={[0.17, 0.5, z]} height={0.36} color={palette.yellow} radius={0.042} rotation={[0, 0, Math.PI / 2]} />
        ))}
      </group>
    </group>
  );
}

function SwingSet() {
  return (
    <group position={[-6.6, 0, 0.3]}>
      <Pole position={[-1.25, 1.35, 0]} height={2.7} color={palette.blue} radius={0.09} rotation={[0, 0, -0.16]} />
      <Pole position={[1.25, 1.35, 0]} height={2.7} color={palette.blue} radius={0.09} rotation={[0, 0, 0.16]} />
      <Pole position={[0, 2.55, 0]} height={2.75} color={palette.red} radius={0.09} rotation={[0, 0, Math.PI / 2]} />
      {[-0.48, 0.48].map((x) => (
        <group key={x}>
          <Pole position={[x - 0.23, 1.42, 0]} height={1.65} color="#65656a" radius={0.026} />
          <Pole position={[x + 0.23, 1.42, 0]} height={1.65} color="#65656a" radius={0.026} />
          <SoftBox position={[x, 0.57, 0]} scale={[0.58, 0.12, 0.34]} color="#272a2d" radius={0.06} />
        </group>
      ))}
    </group>
  );
}

function Rope({ from, to, color = palette.blue }: { from: [number, number, number]; to: [number, number, number]; color?: string }) {
  const start = new Vector3(...from);
  const end = new Vector3(...to);
  const midpoint = start.clone().add(end).multiplyScalar(0.5);
  const length = start.distanceTo(end);
  const quaternion = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), end.clone().sub(start).normalize());
  return (
    <mesh position={midpoint} quaternion={quaternion} castShadow>
      <cylinderGeometry args={[0.035, 0.035, length, 10]} />
      <meshStandardMaterial color={color} roughness={0.62} />
    </mesh>
  );
}

function RopeNet() {
  const base: Array<[number, number, number]> = [
    [5.45, 0.14, -4.2],
    [8.8, 0.14, -4.2],
    [8.8, 0.14, -1.05],
    [5.45, 0.14, -1.05],
  ];
  const top: [number, number, number] = [7.15, 3.25, -2.65];
  const lines: Array<[[number, number, number], [number, number, number]]> = [
    ...base.map((point, index) => [point, base[(index + 1) % base.length]] as [[number, number, number], [number, number, number]]),
    ...base.map((point) => [point, top] as [[number, number, number], [number, number, number]]),
  ];
  for (let level = 0.55; level < 2.8; level += 0.42) {
    const ratio = level / 3.25;
    lines.push([[5.45 + 1.7 * ratio, level, -2.65], [8.8 - 1.7 * ratio, level, -2.65]]);
    lines.push([[7.15, level, -4.2 + 1.55 * ratio], [7.15, level, -1.05 - 1.55 * ratio]]);
  }
  return (
    <group>
      {lines.map(([from, to], index) => <Rope key={index} from={from} to={to} color={index % 3 ? '#1a70cf' : '#27b8ff'} />)}
      <mesh position={top} castShadow>
        <sphereGeometry args={[0.38, 20, 14]} />
        <meshStandardMaterial color="#2471e8" roughness={0.5} />
      </mesh>
    </group>
  );
}

function Tunnel() {
  return (
    <group position={[-3.25, 0.42, -1.35]} rotation={[0, Math.PI / 2, 0]}>
      <mesh castShadow receiveShadow>
        <torusGeometry args={[0.52, 0.22, 18, 42, Math.PI]} />
        <meshStandardMaterial color={palette.teal} roughness={0.54} side={DoubleSide} />
      </mesh>
      <SoftBox position={[0, -0.4, 0]} scale={[1.4, 0.16, 1.02]} color="#66dddb" radius={0.08} />
    </group>
  );
}

function WelcomeSign() {
  return (
    <group position={[-7.35, 0.7, 6.45]} rotation={[0, -0.24, 0]}>
      <Pole position={[-0.82, -0.28, 0]} height={1.55} color={palette.brown} radius={0.07} />
      <Pole position={[0.82, -0.28, 0]} height={1.55} color={palette.brown} radius={0.07} />
      <SoftBox position={[0, 0.25, 0]} scale={[2.2, 1.1, 0.12]} color="#fff6df" radius={0.13} />
      <SoftBox position={[-0.48, 0.26, -0.08]} scale={[0.28, 0.48, 0.035]} color="#3d92d2" radius={0.02} cast={false} />
      <mesh position={[-0.13, 0.28, -0.09]} castShadow>
        <sphereGeometry args={[0.18, 16, 12]} />
        <meshStandardMaterial color="#ff6f7e" roughness={0.65} />
      </mesh>
      <SoftBox position={[0.28, 0.26, -0.08]} scale={[0.28, 0.48, 0.035]} color="#ffbf42" radius={0.02} cast={false} />
      <SoftBox position={[0.65, 0.26, -0.08]} scale={[0.28, 0.48, 0.035]} color="#53ad5d" radius={0.02} cast={false} />
    </group>
  );
}

function ShelterAndBenches() {
  return (
    <group position={[4.2, 0, -6.6]}>
      <SoftBox position={[0, 2.1, 0]} scale={[8.4, 0.22, 1.15]} color="#fff4df" radius={0.16} />
      <SoftBox position={[0, 2.26, 0.05]} scale={[8.6, 0.08, 1.28]} color="#ffd6a2" radius={0.08} />
      {[-3.4, -1.1, 1.1, 3.4].map((x) => <Pole key={x} position={[x, 1.02, 0]} height={2.05} color="#b7c0c2" radius={0.065} />)}
      {[-2.7, 0.2, 3.2].map((x) => (
        <group key={x} position={[x, 0.18, 0.55]}>
          <SoftBox position={[0, 0.28, 0]} scale={[1.05, 0.18, 0.34]} color="#c7784d" radius={0.05} />
          <SoftBox position={[0, 0.55, 0.16]} scale={[1.05, 0.16, 0.12]} color="#b96b42" radius={0.04} />
        </group>
      ))}
    </group>
  );
}

function BuildPieceMesh({ pieceId }: { pieceId: BuildPieceId }) {
  const piece = BUILD_PIECES[pieceId];
  switch (pieceId) {
    case 'ramp':
      return (
        <mesh castShadow receiveShadow rotation={[0, 0, 0]}>
          <coneGeometry args={[0.54, 0.76, 4]} />
          <meshStandardMaterial color={piece.color} roughness={0.62} />
        </mesh>
      );
    case 'bridge':
      return <SoftBox position={[0, 0, 0]} scale={[1.2, 0.28, 0.54]} color={piece.color} radius={0.08} />;
    case 'fence':
      return (
        <group>
          {[-0.4, 0, 0.4].map((x) => <Pole key={x} position={[x, 0.22, 0]} height={0.45} color={piece.color} radius={0.04} />)}
          <Pole position={[0, 0.35, 0]} height={0.95} color={piece.accent} radius={0.035} rotation={[0, 0, Math.PI / 2]} />
        </group>
      );
    case 'arch':
      return (
        <group>
          <Pole position={[-0.36, 0.32, 0]} height={0.64} color={piece.color} radius={0.08} />
          <Pole position={[0.36, 0.32, 0]} height={0.64} color={piece.color} radius={0.08} />
          <mesh position={[0, 0.72, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
            <torusGeometry args={[0.36, 0.08, 12, 28, Math.PI]} />
            <meshStandardMaterial color={piece.color} roughness={0.6} />
          </mesh>
        </group>
      );
    case 'flower':
      return (
        <group>
          <SoftBox position={[0, 0.12, 0]} scale={[0.36, 0.24, 0.36]} color="#e6a95a" radius={0.08} />
          <Pole position={[0, 0.42, 0]} height={0.56} color="#36ac62" radius={0.035} />
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh key={i} position={[Math.cos(i * 1.26) * 0.14, 0.72 + Math.sin(i * 1.26) * 0.02, Math.sin(i * 1.26) * 0.14]} castShadow>
              <sphereGeometry args={[0.08, 12, 8]} />
              <meshStandardMaterial color={piece.color} roughness={0.64} />
            </mesh>
          ))}
        </group>
      );
    case 'star':
      return (
        <mesh position={[0, 0.36, 0]} castShadow>
          <icosahedronGeometry args={[0.34, 1]} />
          <meshStandardMaterial color={piece.color} emissive="#ffce47" emissiveIntensity={0.22} roughness={0.45} />
        </mesh>
      );
    case 'flag':
      return (
        <group>
          <Pole position={[0, 0.42, 0]} height={0.84} color="#ffffff" radius={0.035} />
          <SoftBox position={[0.26, 0.68, 0]} scale={[0.44, 0.28, 0.05]} color={piece.color} radius={0.035} />
        </group>
      );
    default:
      return <SoftBox position={[0, 0.25, 0]} scale={[0.58, 0.58, 0.58]} color={piece.color} radius={0.1} />;
  }
}

function PlacedBuilds() {
  const { state } = useGameState();
  return (
    <>
      {SNAP_PADS.map((pad) => {
        const build = state.placedBuilds[pad.id];
        if (!build) return null;
        return (
          <group key={pad.id} position={[pad.position.x, 0.08, pad.position.z]} rotation={[0, build.rotation, 0]}>
            <BuildPieceMesh pieceId={build.pieceId} />
          </group>
        );
      })}
    </>
  );
}

function StarterBuildZone() {
  return (
    <group position={[1.72, 0.06, 5.15]} rotation={[0, -0.08, 0]}>
      <SoftBox position={[0, 0.015, 0]} scale={[2.55, 0.08, 1.86]} color="#d9fff0" radius={0.14} />
      <SoftBox position={[0, 0.03, 0]} scale={[2.36, 0.035, 1.68]} color="#fff5a8" radius={0.08} cast={false} />
      {[-0.72, 0, 0.72].map((x) => (
        <Pole key={`x-${x}`} position={[x, 0.08, 0]} height={1.75} color="#ffffff" radius={0.012} rotation={[Math.PI / 2, 0, 0]} />
      ))}
      {[-0.54, 0, 0.54].map((z) => (
        <Pole key={`z-${z}`} position={[0, 0.09, z]} height={2.25} color="#ffffff" radius={0.012} rotation={[0, 0, Math.PI / 2]} />
      ))}
      <group position={[-0.54, 0.19, 0.28]}>
        <BuildPieceMesh pieceId="cube" />
      </group>
      <group position={[0.05, 0.16, 0.12]} rotation={[0, Math.PI / 2, 0]}>
        <BuildPieceMesh pieceId="arch" />
      </group>
      <group position={[0.68, 0.18, -0.25]}>
        <BuildPieceMesh pieceId="flag" />
      </group>
      <group position={[0.52, 0.14, 0.55]}>
        <BuildPieceMesh pieceId="flower" />
      </group>
      <group position={[0.08, 1.28, -0.08]}>
        <mesh castShadow>
          <sphereGeometry args={[0.24, 24, 16]} />
          <meshStandardMaterial color="#ffffff" roughness={0.32} />
        </mesh>
        <mesh position={[0, -0.28, 0]} rotation={[Math.PI / 4, 0, 0]} castShadow>
          <coneGeometry args={[0.12, 0.24, 4]} />
          <meshStandardMaterial color="#ffffff" roughness={0.32} />
        </mesh>
        <group position={[0, -0.02, 0]} scale={0.42}>
          <BuildPieceMesh pieceId="cube" />
        </group>
      </group>
    </group>
  );
}

function GardenPlanter({ position, color = '#ff8bc7' }: { position: [number, number, number]; color?: string }) {
  return (
    <group position={position}>
      <SoftBox position={[0, 0.16, 0]} scale={[1.08, 0.32, 0.48]} color="#d99055" radius={0.08} />
      {[-0.34, 0, 0.34].map((x, index) => (
        <group key={x} position={[x, 0.38, 0]}>
          <Pole position={[0, 0.16, 0]} height={0.32} color="#36ac62" radius={0.025} />
          <mesh position={[0, 0.34, 0]} castShadow>
            <sphereGeometry args={[0.09, 12, 8]} />
            <meshStandardMaterial color={index % 2 ? '#ffe26c' : color} roughness={0.68} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function MarketCrate({ position, color, fruit = '#ff8a35' }: { position: [number, number, number]; color: string; fruit?: string }) {
  return (
    <group position={position}>
      <SoftBox position={[0, 0.16, 0]} scale={[0.72, 0.3, 0.5]} color={color} radius={0.07} />
      {[-0.22, 0, 0.22].map((x, index) => (
        <mesh key={x} position={[x, 0.37, index % 2 ? 0.08 : -0.08]} castShadow>
          <sphereGeometry args={[0.105, 14, 10]} />
          <meshStandardMaterial color={index === 1 ? '#9de477' : fruit} roughness={0.68} />
        </mesh>
      ))}
    </group>
  );
}

function ShengXiongMart() {
  return (
    <group position={[15.1, 0, 12.35]} rotation={[0, -0.04, 0]}>
      <SoftBox position={[0, 0.035, 0]} scale={[5.6, 0.08, 2.9]} color="#d9fff0" radius={0.16} />
      <SoftBox position={[0, 0.34, 1.32]} scale={[5.85, 0.44, 0.16]} color="#fff6df" radius={0.1} />
      <SoftBox position={[-2.86, 0.34, 0]} scale={[0.16, 0.44, 2.3]} color="#f6eadc" radius={0.09} />
      <SoftBox position={[2.86, 0.34, 0]} scale={[0.16, 0.44, 2.3]} color="#f6eadc" radius={0.09} />
      <SoftBox position={[0, 3.18, 0.42]} scale={[6.2, 0.2, 1.86]} color="#7bd741" radius={0.18} />
      <SoftBox position={[0, 3.36, 0.34]} scale={[6.42, 0.1, 2.05]} color="#fff4df" radius={0.12} />
      <WorldLabel position={[0, 3.74, -0.66]} tone="green">SHENG XIONG</WorldLabel>

      {[-1.65, 0, 1.65].map((x, index) => (
        <group key={x} position={[x, 0, 0.58]}>
          <SoftBox position={[0, 0.42, 0]} scale={[1.05, 0.18, 0.48]} color="#ffcf80" radius={0.05} />
          <SoftBox position={[0, 0.78, 0]} scale={[1.05, 0.16, 0.48]} color="#ffd987" radius={0.05} />
          <SoftBox position={[0, 1.12, 0]} scale={[1.05, 0.14, 0.48]} color="#fff1a8" radius={0.05} />
          <MarketCrate position={[0, 0.1, -0.62]} color={index % 2 ? '#71d8ef' : '#ffa9c7'} fruit={index % 2 ? '#f45445' : '#ff8a35'} />
        </group>
      ))}

      <group position={[-2.0, 0, -0.84]}>
        <SoftBox position={[0, 0.38, 0]} scale={[1.28, 0.62, 0.72]} color="#65c99c" radius={0.12} />
        <SoftBox position={[0.38, 0.78, -0.1]} scale={[0.46, 0.2, 0.4]} color="#fff6df" radius={0.05} />
        <SoftBox position={[-0.34, 0.78, -0.13]} scale={[0.4, 0.12, 0.28]} color="#2778e6" radius={0.04} />
      </group>
      <MarketCrate position={[1.78, 0.02, -0.82]} color="#ffe26c" fruit="#ff6d74" />
      <MarketCrate position={[2.28, 0.02, -0.24]} color="#95e06c" fruit="#ffbf42" />
    </group>
  );
}

function FoodCourtTable({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <Pole position={[0, 0.36, 0]} height={0.62} color="#c7784d" radius={0.07} />
      <SoftBox position={[0, 0.72, 0]} scale={[0.96, 0.16, 0.78]} color="#fff6df" radius={0.09} />
      {[
        [0.78, 0, 0],
        [-0.78, 0, 0],
        [0, 0, 0.68],
        [0, 0, -0.68],
      ].map((seat, index) => (
        <SoftBox key={index} position={[seat[0], 0.36, seat[2]] as [number, number, number]} scale={[0.36, 0.2, 0.36]} color={index % 2 ? '#71d8ef' : '#ffa9c7'} radius={0.08} />
      ))}
      <mesh position={[-0.18, 0.84, -0.08]} castShadow>
        <sphereGeometry args={[0.12, 16, 10]} />
        <meshStandardMaterial color="#fff1d7" roughness={0.62} />
      </mesh>
      <mesh position={[0.18, 0.84, 0.1]} castShadow>
        <sphereGeometry args={[0.1, 16, 10]} />
        <meshStandardMaterial color="#f45445" roughness={0.62} />
      </mesh>
    </group>
  );
}

function FoodStall({ position, color, label }: { position: [number, number, number]; color: string; label: string }) {
  return (
    <group position={position}>
      <SoftBox position={[0, 0.28, 0]} scale={[1.9, 0.38, 0.42]} color="#fff6df" radius={0.1} />
      <SoftBox position={[0, 1.17, -0.1]} scale={[2.02, 0.34, 0.48]} color={color} radius={0.08} />
      <SoftBox position={[0, 0.28, -0.36]} scale={[1.58, 0.28, 0.28]} color="#d99055" radius={0.06} />
      <WorldLabel position={[0, 1.48, -0.42]} tone="orange">{label}</WorldLabel>
    </group>
  );
}

function KoufuFoodCourt() {
  return (
    <group position={[15.95, 0, 19.05]} rotation={[0, 0.04, 0]}>
      <SoftBox position={[0, 0.035, 0]} scale={[7.3, 0.08, 4.65]} color="#fff0cd" radius={0.18} />
      <SoftBox position={[0, 3.32, 0.08]} scale={[7.75, 0.2, 3.2]} color="#fff4df" radius={0.18} />
      <SoftBox position={[0, 3.5, 0.16]} scale={[7.95, 0.08, 3.38]} color="#ffd6a2" radius={0.1} />
      {[-3.28, -1.08, 1.08, 3.28].map((x) => (
        <Pole key={x} position={[x, 1.15, -1.92]} height={2.26} color="#b7c0c2" radius={0.06} />
      ))}
      {[-3.28, 3.28].map((x) => (
        <Pole key={x} position={[x, 1.15, 1.92]} height={2.26} color="#b7c0c2" radius={0.06} />
      ))}
      <WorldLabel position={[0, 3.88, -1.62]} tone="orange">KOUFU</WorldLabel>
      <FoodStall position={[-1.7, 0, 1.72]} color="#71d8ef" label="UDON" />
      <FoodStall position={[2.55, 0, 1.72]} color="#ffcf80" label="CHICKEN RICE" />
      <SoftBox position={[-3.08, 0.58, 1.52]} scale={[0.92, 1.16, 0.54]} color="#5ad0b9" radius={0.12} />
      <FoodCourtTable position={[-2.35, 0, -0.78]} />
      <FoodCourtTable position={[0.2, 0, -1.0]} />
      <FoodCourtTable position={[2.64, 0, -0.62]} />
      <SoftBox position={[-2.78, 0.22, -2.2]} scale={[1.3, 0.18, 0.34]} color="#c7784d" radius={0.05} />
      <SoftBox position={[2.72, 0.22, -2.18]} scale={[1.3, 0.18, 0.34]} color="#c7784d" radius={0.05} />
    </group>
  );
}

function RetailFoodLoop() {
  return (
    <group>
      <FlatOval position={[8.95, -0.034, 15.35]} scale={[4.35, 1.44, 1]} color={palette.path} rotation={0.14} />
      <FlatOval position={[12.6, -0.033, 13.1]} scale={[3.7, 1.52, 1]} color="#d9fff0" rotation={-0.12} />
      <FlatOval position={[15.25, -0.032, 12.35]} scale={[4.85, 2.28, 1]} color="#bdf7cb" rotation={-0.04} />
      <FlatOval position={[15.95, -0.031, 16.2]} scale={[2.35, 3.85, 1]} color={palette.path} rotation={0.02} />
      <FlatOval position={[15.95, -0.03, 19.05]} scale={[6.28, 3.35, 1]} color="#ffe9a8" rotation={0.08} />

      <ShengXiongMart />
      <KoufuFoodCourt />

      <SoftBox position={[12.0, 0.03, 12.35]} scale={[1.5, 0.05, 1.5]} color="#dbffe5" radius={0.14} cast={false} />
      <SoftBox position={[13.15, 0.03, 18.65]} scale={[1.5, 0.05, 1.5]} color="#ffe7f1" radius={0.14} cast={false} />
      <HdbBlock position={[18.95, 0, 24.45]} floors={8} accent="#a9d4ff" />
      <HdbBlock position={[12.95, 0, 24.65]} floors={7} accent="#ffd987" />
      {[
        [10.8, 0, 16.95],
        [20.0, 0, 15.25],
        [20.2, 0, 21.4],
        [10.95, 0, 22.05],
      ].map((position, index) => (
        <Tree key={`retail-tree-${index}`} position={position as [number, number, number]} scale={index % 2 ? 0.78 : 0.9} color={index % 2 ? '#75d23d' : palette.green} />
      ))}
      {[11.2, 19.65].map((x, index) => (
        <Bush key={`retail-bush-${index}`} position={[x, 0, 14.55 + index * 4.5]} scale={1.08} />
      ))}
    </group>
  );
}

function SparkleTotsSchool() {
  return (
    <group position={[2.8, 0, 33.2]} rotation={[0, 0.025, 0]}>
      <SoftBox position={[0, 0.035, 0]} scale={[9.6, 0.08, 6.2]} color="#fff5d9" radius={0.2} />
      <SoftBox position={[0, 1.42, 0.62]} scale={[8.35, 2.75, 1.28]} color="#fff9ef" radius={0.16} />
      <SoftBox position={[-4.25, 1.18, -0.5]} scale={[1.55, 2.18, 3.4]} color="#fff9ef" radius={0.16} />
      <SoftBox position={[4.25, 1.18, -0.5]} scale={[1.55, 2.18, 3.4]} color="#fff9ef" radius={0.16} />
      <SoftBox position={[0, 2.95, 0.56]} scale={[8.85, 0.26, 1.55]} color="#fff3df" radius={0.16} />
      <SoftBox position={[0, 3.15, 0.5]} scale={[9.05, 0.11, 1.72]} color="#ffd6a2" radius={0.12} />
      <SoftBox position={[-3.95, 0.58, 1.34]} scale={[0.62, 1.04, 0.08]} color="#f45445" radius={0.03} cast={false} />
      <SoftBox position={[-3.18, 0.58, 1.34]} scale={[0.62, 1.04, 0.08]} color="#ffc928" radius={0.03} cast={false} />
      <SoftBox position={[-2.41, 0.58, 1.34]} scale={[0.62, 1.04, 0.08]} color="#27b472" radius={0.03} cast={false} />
      <SoftBox position={[-1.64, 0.58, 1.34]} scale={[0.62, 1.04, 0.08]} color="#2778e6" radius={0.03} cast={false} />
      <SoftBox position={[-0.87, 0.58, 1.34]} scale={[0.62, 1.04, 0.08]} color="#b491ff" radius={0.03} cast={false} />
      <SoftBox position={[0.32, 0.74, 1.38]} scale={[1.05, 1.38, 0.08]} color="#bdefff" radius={0.05} cast={false} />
      <SoftBox position={[1.45, 0.74, 1.38]} scale={[1.05, 1.38, 0.08]} color="#bdefff" radius={0.05} cast={false} />
      <SoftBox position={[0.88, 0.2, 1.32]} scale={[1.86, 0.1, 0.2]} color="#ff7fb8" radius={0.04} />
      <WorldLabel position={[0, 3.68, -0.34]} tone="orange">SPARKLE TOTS</WorldLabel>
      <WorldLabel position={[0, 2.72, 1.18]} tone="cream">BIG SCHOOL CAMPUS</WorldLabel>

      {[-3.1, -1.72, 2.12, 3.5].map((x, index) => (
        <SoftBox
          key={`school-window-${x}`}
          position={[x, 1.62, 1.32]}
          scale={[0.82, 0.56, 0.08]}
          color={index % 2 ? '#f9e4b7' : '#9ed2e8'}
          radius={0.04}
          cast={false}
        />
      ))}
      {[-3.74, -2.64, -1.54, 2.78, 3.88].map((x, index) => (
        <SoftBox
          key={`school-side-window-${x}`}
          position={[x, 1.14, -2.22]}
          scale={[0.64, 0.48, 0.07]}
          color={index % 2 ? '#c997ff' : '#71d8ef'}
          radius={0.04}
          cast={false}
        />
      ))}

      <group position={[-0.2, 0, -3.35]}>
        <SoftBox position={[0, 0.04, 0]} scale={[3.7, 0.08, 1.95]} color="#d9fff0" radius={0.16} />
        <SoftBox position={[0, 0.05, 0]} scale={[1.58, 0.05, 1.58]} color="#ffe7f1" radius={0.14} cast={false} />
        <GardenPlanter position={[-1.45, 0, 0.42]} color="#ff8bc7" />
        <GardenPlanter position={[1.4, 0, 0.38]} color="#71d8ef" />
        <group position={[0, 0.2, -0.44]} rotation={[0, Math.PI / 2, 0]}>
          <BuildPieceMesh pieceId="arch" />
        </group>
      </group>

      <group position={[-3.15, 0, -3.05]}>
        <SoftBox position={[0, 0.16, 0]} scale={[1.4, 0.3, 0.72]} color="#ffcf80" radius={0.08} />
        <SoftBox position={[0, 0.54, 0]} scale={[1.28, 0.2, 0.62]} color="#fff1a8" radius={0.07} />
        <SoftBox position={[-0.46, 0.82, -0.08]} scale={[0.24, 0.26, 0.22]} color="#78d2ff" radius={0.05} />
        <SoftBox position={[0, 0.82, -0.08]} scale={[0.24, 0.26, 0.22]} color="#ff8bc7" radius={0.05} />
        <SoftBox position={[0.46, 0.82, -0.08]} scale={[0.24, 0.26, 0.22]} color="#95e06c" radius={0.05} />
      </group>
    </group>
  );
}

function HollandVillageLandmark() {
  const panelColors = ['#794b3b', '#a15c3c', '#d07a37', '#f5a13a', '#d28b4f'];
  return (
    <group position={[18.9, 0, 35.4]} rotation={[0, -0.12, 0]}>
      <SoftBox position={[0, 0.035, 0]} scale={[9.2, 0.08, 4.8]} color="#f2e2cf" radius={0.18} />
      <SoftBox position={[-2.15, 1.55, 0]} scale={[4.4, 3.0, 1.82]} color="#eee4d8" radius={0.16} />
      <SoftBox position={[1.78, 1.62, 0.14]} scale={[4.55, 3.15, 1.65]} color="#6d554d" radius={0.18} />
      <SoftBox position={[1.78, 3.28, 0.04]} scale={[4.85, 0.3, 1.82]} color="#7b4a42" radius={0.2} />
      {Array.from({ length: 5 }, (_, row) => (
        Array.from({ length: 7 }, (__, column) => (
          <SoftBox
            key={`${row}-${column}`}
            position={[0.12 + column * 0.55, 0.64 + row * 0.45, -0.78]}
            scale={[0.42, 0.3, 0.055]}
            color={panelColors[(row + column) % panelColors.length]}
            radius={0.035}
            cast={false}
          />
        ))
      ))}
      <WorldLabel position={[1.78, 3.82, -0.98]} tone="orange">HOLLAND VILLAGE</WorldLabel>
      <SoftBox position={[-3.78, 0.6, -0.96]} scale={[1.08, 1.14, 0.18]} color="#2f2d2d" radius={0.08} />
      <SoftBox position={[-2.42, 0.56, -0.96]} scale={[1.08, 0.98, 0.18]} color="#d0b093" radius={0.08} />
      <SoftBox position={[3.85, 0.52, -0.96]} scale={[1.1, 0.9, 0.2]} color="#2ab66f" radius={0.08} />
      <SoftBox position={[0.4, 0.12, -2.24]} scale={[6.2, 0.08, 0.36]} color="#5f6469" radius={0.05} cast={false} />
      {[-2.25, -0.75, 0.75, 2.25].map((x) => (
        <SoftBox key={x} position={[x, 0.16, -2.46]} scale={[0.7, 0.035, 0.16]} color="#fff7df" radius={0.02} cast={false} />
      ))}
      <group position={[16.2 - 18.9, 0, 37.35 - 35.4]}>
        <SoftBox position={[0, 0.04, 0]} scale={[1.62, 0.05, 1.62]} color="#fff8c9" radius={0.14} cast={false} />
      </group>
    </group>
  );
}

function GymnasticsSchool() {
  return (
    <group position={[26.5, 0, 40.8]} rotation={[0, 0.04, 0]}>
      <SoftBox position={[0, 0.035, 0]} scale={[8.5, 0.08, 6.1]} color="#d9fff0" radius={0.18} />
      <SoftBox position={[0, 1.72, 4.0]} scale={[7.2, 3.35, 1.65]} color="#fff9ef" radius={0.18} />
      <SoftBox position={[0, 3.46, 3.9]} scale={[7.55, 0.28, 1.9]} color="#71d8ef" radius={0.18} />
      <SoftBox position={[0, 3.68, 3.8]} scale={[7.75, 0.11, 2.08]} color="#2778e6" radius={0.1} />
      <WorldLabel position={[0, 4.16, 2.72]} tone="green">GYMNASTICS SCHOOL</WorldLabel>
      {[-2.72, -1.36, 0, 1.36, 2.72].map((x, index) => (
        <SoftBox key={x} position={[x, 1.78, 3.18]} scale={[0.86, 0.62, 0.08]} color={index % 2 ? '#ffa9c7' : '#9ed2e8'} radius={0.04} cast={false} />
      ))}

      <SoftBox position={[-2.55, 0.12, -2.25]} scale={[2.15, 0.18, 1.35]} color="#ff8bc7" radius={0.12} />
      <SoftBox position={[-0.08, 0.12, -2.05]} scale={[2.3, 0.18, 1.35]} color="#71d8ef" radius={0.12} />
      <SoftBox position={[2.35, 0.12, -2.25]} scale={[2.15, 0.18, 1.35]} color="#c997ff" radius={0.12} />
      <SoftBox position={[-0.25, 0.45, -3.65]} scale={[2.4, 0.16, 0.18]} color="#b37a44" radius={0.07} />
      {[-1.1, 0.62].map((x) => <Pole key={x} position={[x, 0.28, -3.65]} height={0.52} color="#b37a44" radius={0.045} />)}
      <mesh position={[2.65, 0.3, -3.0]} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <torusGeometry args={[0.48, 0.09, 16, 36]} />
        <meshStandardMaterial color="#f6d96e" roughness={0.58} />
      </mesh>
      <SoftBox position={[2.65, 0.12, -3.0]} scale={[1.2, 0.12, 1.2]} color="#fff1a8" radius={0.14} />
      <group position={[-2.45, 0.2, -3.02]}>
        <BuildPieceMesh pieceId="cube" />
      </group>
      <SoftBox position={[25.65 - 26.5, 0.04, 38.95 - 40.8]} scale={[1.58, 0.05, 1.58]} color="#ffe7f1" radius={0.14} cast={false} />
    </group>
  );
}

function CampusVillageLoop() {
  return (
    <group>
      <FlatOval position={[11.1, -0.033, 24.75]} scale={[3.3, 4.0, 1]} color={palette.path} rotation={-0.35} />
      <FlatOval position={[6.2, -0.032, 28.7]} scale={[5.8, 1.72, 1]} color="#d9fff0" rotation={-0.24} />
      <FlatOval position={[2.7, -0.031, 33.25]} scale={[5.9, 4.65, 1]} color="#ffe9f3" rotation={0.03} />
      <FlatOval position={[10.2, -0.03, 34.4]} scale={[7.7, 1.72, 1]} color={palette.path} rotation={0.06} />
      <FlatOval position={[18.5, -0.029, 35.5]} scale={[7.2, 4.0, 1]} color="#f0d3b9" rotation={-0.12} />
      <FlatOval position={[24.3, -0.028, 38.35]} scale={[5.5, 1.86, 1]} color={palette.path} rotation={0.35} />
      <FlatOval position={[26.8, -0.027, 41.2]} scale={[5.9, 4.6, 1]} color="#c8f5ff" rotation={0.04} />

      <SparkleTotsSchool />
      <HollandVillageLandmark />
      <GymnasticsSchool />

      <HdbBlock position={[-3.6, 0, 43.6]} floors={8} accent="#ffcf80" />
      <HdbBlock position={[7.2, 0, 44.1]} floors={9} accent="#b4a4ff" />
      <HdbBlock position={[15.6, 0, 45.0]} floors={8} accent="#86d6c2" />
      <HdbBlock position={[30.6, 0, 45.0]} floors={7} accent="#ee9a6d" />

      {[
        [-2.6, 0, 30.3],
        [-2.3, 0, 37.7],
        [8.4, 0, 31.3],
        [11.8, 0, 37.6],
        [21.8, 0, 31.6],
        [23.0, 0, 43.6],
        [30.9, 0, 37.6],
      ].map((position, index) => (
        <Tree key={`campus-tree-${index}`} position={position as [number, number, number]} scale={index % 2 ? 0.8 : 0.94} color={index % 3 ? palette.green : '#75d23d'} />
      ))}
      {[[-0.4, 0, 36.4], [8.5, 0, 36.2], [15.5, 0, 32.8], [22.4, 0, 36.8], [30.2, 0, 42.7]].map((position, index) => (
        <Bush key={`campus-bush-${index}`} position={position as [number, number, number]} scale={0.92 + index * 0.04} />
      ))}
    </group>
  );
}

function otherCharacterId(id: CharacterId): CharacterId {
  return id === 'rae' ? 'zoe' : 'rae';
}

function RidePassenger({ id, position }: { id: CharacterId; position: [number, number, number] }) {
  const spec = CHARACTER_SPECS[id];
  const skin = id === 'rae' ? '#f2b498' : '#efb18f';
  return (
    <group position={position}>
      <mesh position={[0, 0.18, 0]} castShadow>
        <sphereGeometry args={[0.13, 18, 12]} />
        <meshStandardMaterial color={skin} roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.255, 0.01]} scale={[1.05, 0.62, 0.86]} castShadow>
        <sphereGeometry args={[0.13, 16, 10]} />
        <meshStandardMaterial color="#17100e" roughness={0.55} />
      </mesh>
      <mesh position={[0, -0.02, 0]} castShadow>
        <capsuleGeometry args={[0.105, 0.12, 8, 12]} />
        <meshStandardMaterial color={spec.color} roughness={0.75} />
      </mesh>
    </group>
  );
}

function MovingBus() {
  const group = useRef<Group>(null);
  const { state } = useGameState();
  const route = useMemo(() => new CatmullRomCurve3(BUS_IDLE_ROUTE_POINTS, true), []);
  const active = runtimeCharacters[state.activeCharacterId];
  const riding = active.mode === 'autoActivity' && active.activity === 'busRide';

  useFrame(({ clock }) => {
    if (!group.current) return;
    if (riding) {
      group.current.position.set(active.x, 0.18, active.z);
      group.current.rotation.y = active.yaw;
    } else {
      const progress = (clock.getElapsedTime() * 0.045) % 1;
      const point = route.getPointAt(progress);
      const tangent = route.getTangentAt(progress);
      group.current.position.set(point.x, point.y, point.z);
      group.current.rotation.y = Math.atan2(tangent.x, tangent.z);
    }
  });

  return (
    <group ref={group}>
      <SoftBox position={[0, 0.52, 0]} scale={[1.78, 0.86, 0.9]} color="#ffd64d" radius={0.16} />
      <SoftBox position={[0.5, 0.82, -0.46]} scale={[0.58, 0.34, 0.05]} color="#bdefff" radius={0.03} cast={false} />
      <SoftBox position={[-0.22, 0.82, -0.46]} scale={[0.48, 0.34, 0.05]} color="#bdefff" radius={0.03} cast={false} />
      <SoftBox position={[-0.78, 0.58, -0.47]} scale={[0.22, 0.42, 0.06]} color="#ff8a35" radius={0.03} cast={false} />
      <SoftBox position={[0.86, 0.6, -0.46]} scale={[0.18, 0.18, 0.07]} color="#fff9ef" radius={0.04} cast={false} />
      {riding ? (
        <>
          <SoftBox position={[-0.34, 0.86, -0.08]} scale={[0.36, 0.16, 0.3]} color="#fff6df" radius={0.06} cast={false} />
          <SoftBox position={[0.34, 0.86, -0.08]} scale={[0.36, 0.16, 0.3]} color="#fff6df" radius={0.06} cast={false} />
          <RidePassenger id={state.activeCharacterId} position={[-0.34, 0.92, -0.1]} />
          <RidePassenger id={otherCharacterId(state.activeCharacterId)} position={[0.34, 0.92, -0.1]} />
        </>
      ) : null}
      {[-0.58, 0.58].map((x) => (
        <mesh key={x} position={[x, 0.16, -0.42]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.18, 0.12, 18]} />
          <meshStandardMaterial color="#2f2d2d" roughness={0.55} />
        </mesh>
      ))}
      <WorldLabel position={[0, 1.18, -0.72]} tone="orange">BUS</WorldLabel>
    </group>
  );
}

function BusStopStation() {
  return (
    <group position={[31.2, 0, 22.8]} rotation={[0, 0.05, 0]}>
      <SoftBox position={[0, 0.03, 0]} scale={[5.2, 0.06, 2.7]} color="#fff4df" radius={0.16} />
      <SoftBox position={[0.2, 0.08, 1.4]} scale={[6.4, 0.06, 1.1]} color="#5f6469" radius={0.06} cast={false} />
      {[-2.4, -0.8, 0.8, 2.4].map((x) => (
        <SoftBox key={x} position={[x, 0.12, 1.4]} scale={[0.7, 0.035, 0.14]} color="#fff7df" radius={0.02} cast={false} />
      ))}
      <SoftBox position={[-1.2, 1.85, -0.55]} scale={[2.7, 0.2, 1.0]} color="#fff6df" radius={0.16} />
      <SoftBox position={[-1.2, 2.03, -0.52]} scale={[2.92, 0.08, 1.15]} color="#ffd6a2" radius={0.09} />
      {[-2.25, -0.15].map((x) => <Pole key={x} position={[x, 0.92, -0.55]} height={1.8} color="#b7c0c2" radius={0.05} />)}
      <SoftBox position={[-1.2, 0.34, -0.18]} scale={[1.3, 0.2, 0.42]} color="#c7784d" radius={0.06} />
      <Pole position={[1.62, 0.78, -0.58]} height={1.48} color="#2778e6" radius={0.06} />
      <SoftBox position={[1.62, 1.54, -0.58]} scale={[0.82, 0.56, 0.12]} color="#9ed2e8" radius={0.08} />
      <WorldLabel position={[1.62, 2.0, -0.68]} tone="cream">BUS STOP</WorldLabel>
      <SoftBox position={[29.9 - 31.2, 0.04, 22.25 - 22.8]} scale={[1.58, 0.05, 1.58]} color="#fff8c9" radius={0.14} cast={false} />
    </group>
  );
}

function MovingMallTrain() {
  const group = useRef<Group>(null);
  const { state } = useGameState();
  const active = runtimeCharacters[state.activeCharacterId];
  const riding = active.mode === 'autoActivity' && active.activity === 'mallTrain';
  useFrame(({ clock }) => {
    if (!group.current) return;
    if (riding) {
      group.current.position.set(active.x - MALL_TRAIN_CENTER.x, 0.26, active.z - MALL_TRAIN_CENTER.z);
      group.current.rotation.y = Math.PI - active.yaw;
    } else {
      const angle = clock.getElapsedTime() * 0.72;
      group.current.position.set(Math.cos(angle) * MALL_TRAIN_RADIUS, 0.26, Math.sin(angle) * MALL_TRAIN_RADIUS);
      group.current.rotation.y = -angle + Math.PI / 2;
    }
  });
  return (
    <group ref={group}>
      {[0, -0.72, -1.44].map((offset, index) => (
        <group key={offset} position={[offset, 0, 0]}>
          <SoftBox position={[0, 0.3, 0]} scale={[0.7, 0.5, 0.58]} color={index === 0 ? '#ff6d74' : index === 1 ? '#78d2ff' : '#ffe05b'} radius={0.1} />
          <SoftBox position={[0.18, 0.58, -0.3]} scale={[0.24, 0.14, 0.04]} color="#ffffff" radius={0.025} cast={false} />
          <SoftBox position={[-0.2, 0.58, -0.3]} scale={[0.24, 0.14, 0.04]} color="#ffffff" radius={0.025} cast={false} />
          {[-0.14, 0.14].map((x) => (
            <mesh key={x} position={[x, 0.045, -0.28]} castShadow>
              <sphereGeometry args={[0.075, 10, 8]} />
              <meshStandardMaterial color="#2f2d2d" roughness={0.55} />
            </mesh>
          ))}
        </group>
      ))}
      {riding ? (
        <>
          <RidePassenger id={state.activeCharacterId} position={[-0.06, 0.62, -0.04]} />
          <RidePassenger id={otherCharacterId(state.activeCharacterId)} position={[-0.76, 0.62, -0.04]} />
        </>
      ) : null}
    </group>
  );
}

function GreatWorldMall() {
  return (
    <group position={[48.1, 0, 30.2]} rotation={[0, -0.03, 0]}>
      <SoftBox position={[0, 0.035, 0]} scale={[9.6, 0.08, 6.4]} color="#fff0cd" radius={0.18} />
      <SoftBox position={[0, 1.72, 1.5]} scale={[8.4, 3.36, 1.48]} color="#fff9ef" radius={0.18} />
      <SoftBox position={[0, 3.45, 1.4]} scale={[8.78, 0.26, 1.7]} color="#ffb15b" radius={0.18} />
      <SoftBox position={[0, 3.66, 1.3]} scale={[9.0, 0.1, 1.88]} color="#ffd6a2" radius={0.12} />
      <WorldLabel position={[0, 4.12, 0.28]} tone="orange">GREAT WORLD</WorldLabel>
      {[-3.2, -1.6, 0, 1.6, 3.2].map((x, index) => (
        <SoftBox key={x} position={[x, 1.72, 0.73]} scale={[0.86, 0.7, 0.08]} color={index % 2 ? '#f9e4b7' : '#9ed2e8'} radius={0.04} cast={false} />
      ))}
      <SoftBox position={[-3.55, 0.52, 0.68]} scale={[1.04, 0.9, 0.12]} color="#c997ff" radius={0.08} cast={false} />
      <SoftBox position={[3.52, 0.52, 0.68]} scale={[1.04, 0.9, 0.12]} color="#71d8ef" radius={0.08} cast={false} />
      <mesh position={[0, 0.11, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[2.75, 72]} />
        <meshStandardMaterial color="#d9fff0" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.135, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <torusGeometry args={[2.28, 0.09, 14, 112]} />
        <meshStandardMaterial color="#ff8bc7" roughness={0.58} />
      </mesh>
      <mesh position={[0, 0.17, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <torusGeometry args={[2.08, 0.045, 12, 96]} />
        <meshStandardMaterial color="#796d68" roughness={0.68} />
      </mesh>
      <mesh position={[0, 0.185, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <torusGeometry args={[1.62, 0.03, 10, 96]} />
        <meshStandardMaterial color="#ffffff" roughness={0.82} />
      </mesh>
      {[0, Math.PI / 2, Math.PI, Math.PI * 1.5].map((angle) => (
        <SoftBox
          key={angle}
          position={[Math.cos(angle) * 2.08, 0.22, Math.sin(angle) * 2.08]}
          scale={[0.48, 0.1, 0.2]}
          color="#fff6df"
          radius={0.05}
          rotation={[0, -angle, 0]}
          cast={false}
        />
      ))}
      <group position={[0, 0, 0]}>
        <MovingMallTrain />
      </group>
      <WorldLabel position={[-2.9, 1.28, -2.75]} tone="cream">MALL TRAIN LOOP</WorldLabel>
      <SoftBox position={[50.7 - 48.1, 0.04, 28.4 - 30.2]} scale={[1.62, 0.05, 1.62]} color="#dbffe5" radius={0.14} cast={false} />
    </group>
  );
}

function LegoBrickStack({ position, colors }: { position: [number, number, number]; colors: string[] }) {
  return (
    <group position={position}>
      {colors.map((color, index) => (
        <group key={`${color}-${index}`} position={[0, index * 0.22, 0]}>
          <SoftBox position={[0, 0.12, 0]} scale={[0.82, 0.2, 0.52]} color={color} radius={0.055} />
          {[-0.24, 0, 0.24].map((x) => (
            <mesh key={x} position={[x, 0.24, -0.12]} castShadow>
              <cylinderGeometry args={[0.065, 0.065, 0.035, 14]} />
              <meshStandardMaterial color={color} roughness={0.58} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function LegoShop() {
  return (
    <group position={[71.3, 0, 31.7]} rotation={[0, -0.08, 0]}>
      <SoftBox position={[0, 0.035, 0]} scale={[8.8, 0.08, 5.8]} color="#fff4df" radius={0.2} />
      <SoftBox position={[0, 1.55, 1.4]} scale={[7.3, 3.0, 1.48]} color="#fff9ef" radius={0.18} />
      <SoftBox position={[0, 3.18, 1.28]} scale={[7.7, 0.34, 1.72]} color="#ffcf3d" radius={0.18} />
      <SoftBox position={[0, 3.43, 1.2]} scale={[7.95, 0.1, 1.92]} color="#f45445" radius={0.12} />
      <WorldLabel position={[0, 3.86, 0.12]} tone="orange">LEGO SHOP</WorldLabel>
      {[-2.9, -1.45, 0, 1.45, 2.9].map((x, index) => (
        <SoftBox key={x} position={[x, 1.5, 0.68]} scale={[0.9, 0.62, 0.08]} color={index % 2 ? '#78d2ff' : '#ffe05b'} radius={0.04} cast={false} />
      ))}
      {[
        [-2.8, 0, -1.05, ['#f45445', '#78d2ff', '#ffe05b']],
        [-1.35, 0, -1.25, ['#95e06c', '#ff8bc7', '#b491ff']],
        [0.1, 0, -1.08, ['#ffb15b', '#71d8ef', '#f45445']],
        [1.55, 0, -1.25, ['#ffe05b', '#95e06c', '#78d2ff']],
        [2.95, 0, -1.0, ['#b491ff', '#ff8bc7', '#ffb15b']],
      ].map(([x, y, z, colors]) => (
        <LegoBrickStack key={`${x}-${z}`} position={[x as number, y as number, z as number]} colors={colors as string[]} />
      ))}
      <group position={[0.25, 0, -2.1]}>
        <SoftBox position={[0, 0.38, 0]} scale={[2.45, 0.42, 0.92]} color="#d9fff0" radius={0.12} />
        <LegoBrickStack position={[-0.62, 0.45, -0.05]} colors={['#78d2ff', '#ffe05b']} />
        <LegoBrickStack position={[0.56, 0.45, -0.05]} colors={['#f45445', '#95e06c']} />
      </group>
      <SoftBox position={[72.4 - 71.3, 0.04, 33.45 - 31.7]} scale={[1.58, 0.05, 1.58]} color="#fff8c9" radius={0.14} cast={false} />
      <WorldLabel position={[2.5, 1.22, -2.3]} tone="cream">BRICK BUILD TABLE</WorldLabel>
    </group>
  );
}

function ZooFence({ width, depth }: { width: number; depth: number }) {
  const posts: Array<[number, number, number]> = [];
  for (let x = -width / 2; x <= width / 2 + 0.01; x += 0.72) {
    posts.push([x, 0.34, -depth / 2], [x, 0.34, depth / 2]);
  }
  for (let z = -depth / 2 + 0.72; z <= depth / 2 - 0.01; z += 0.72) {
    posts.push([-width / 2, 0.34, z], [width / 2, 0.34, z]);
  }
  return (
    <group>
      {posts.map((position, index) => <Pole key={index} position={position} height={0.68} color="#b37a44" radius={0.032} />)}
      <Pole position={[0, 0.62, -depth / 2]} height={width} color="#d99055" radius={0.025} rotation={[0, 0, Math.PI / 2]} />
      <Pole position={[0, 0.62, depth / 2]} height={width} color="#d99055" radius={0.025} rotation={[0, 0, Math.PI / 2]} />
      <Pole position={[-width / 2, 0.62, 0]} height={depth} color="#d99055" radius={0.025} rotation={[Math.PI / 2, 0, 0]} />
      <Pole position={[width / 2, 0.62, 0]} height={depth} color="#d99055" radius={0.025} rotation={[Math.PI / 2, 0, 0]} />
    </group>
  );
}

function ZooAnimal({ kind, position }: { kind: 'panda' | 'giraffe' | 'lion' | 'tiger'; position: [number, number, number] }) {
  if (kind === 'giraffe') {
    return (
      <group position={position}>
        <mesh position={[0, 0.52, 0]} scale={[1.35, 0.72, 0.72]} castShadow>
          <sphereGeometry args={[0.26, 18, 12]} />
          <meshStandardMaterial color="#f6c56c" roughness={0.76} />
        </mesh>
        <Pole position={[0.32, 0.96, -0.08]} height={1.05} color="#f6c56c" radius={0.09} />
        <mesh position={[0.32, 1.58, -0.1]} castShadow>
          <sphereGeometry args={[0.18, 16, 10]} />
          <meshStandardMaterial color="#f6c56c" roughness={0.76} />
        </mesh>
        {[[-0.18, 0.38, -0.12], [0.12, 0.46, 0.12], [0.38, 1.26, -0.08]].map((spot, index) => (
          <mesh key={index} position={spot as [number, number, number]} castShadow>
            <sphereGeometry args={[0.06, 10, 8]} />
            <meshStandardMaterial color="#b37a44" roughness={0.72} />
          </mesh>
        ))}
      </group>
    );
  }
  if (kind === 'lion') {
    return (
      <group position={position}>
        <mesh position={[0, 0.42, 0]} scale={[1.25, 0.7, 0.72]} castShadow>
          <sphereGeometry args={[0.28, 18, 12]} />
          <meshStandardMaterial color="#e6a95a" roughness={0.78} />
        </mesh>
        <mesh position={[0.34, 0.58, -0.12]} castShadow>
          <sphereGeometry args={[0.25, 18, 12]} />
          <meshStandardMaterial color="#b37a44" roughness={0.74} />
        </mesh>
        <mesh position={[0.37, 0.6, -0.16]} castShadow>
          <sphereGeometry args={[0.16, 16, 10]} />
          <meshStandardMaterial color="#e6a95a" roughness={0.78} />
        </mesh>
      </group>
    );
  }
  if (kind === 'tiger') {
    return (
      <group position={position}>
        <mesh position={[0, 0.42, 0]} scale={[1.28, 0.66, 0.72]} castShadow>
          <sphereGeometry args={[0.28, 18, 12]} />
          <meshStandardMaterial color="#ff9f35" roughness={0.78} />
        </mesh>
        <mesh position={[0.34, 0.58, -0.12]} castShadow>
          <sphereGeometry args={[0.21, 18, 12]} />
          <meshStandardMaterial color="#ff9f35" roughness={0.78} />
        </mesh>
        {[[-0.22, 0.56, -0.12], [0.0, 0.66, 0.12], [0.22, 0.54, -0.08]].map((stripe, index) => (
          <SoftBox key={index} position={stripe as [number, number, number]} scale={[0.05, 0.28, 0.05]} color="#17100e" radius={0.02} />
        ))}
        {[-0.08, 0.08].map((x) => (
          <mesh key={x} position={[0.43 + x, 0.63, -0.27]} castShadow>
            <sphereGeometry args={[0.026, 10, 8]} />
            <meshStandardMaterial color="#17100e" roughness={0.28} />
          </mesh>
        ))}
        <mesh position={[0.5, 0.56, -0.31]} castShadow>
          <sphereGeometry args={[0.035, 10, 8]} />
          <meshStandardMaterial color="#fff6df" roughness={0.62} />
        </mesh>
      </group>
    );
  }
  return (
    <group position={position}>
      <mesh position={[0, 0.44, 0]} scale={[1.2, 0.76, 0.72]} castShadow>
        <sphereGeometry args={[0.28, 20, 14]} />
        <meshStandardMaterial color="#fff9ef" roughness={0.78} />
      </mesh>
      <mesh position={[0.34, 0.58, -0.14]} castShadow>
        <sphereGeometry args={[0.22, 18, 12]} />
        <meshStandardMaterial color="#fff9ef" roughness={0.78} />
      </mesh>
      {[-0.12, 0.12].map((x) => (
        <mesh key={x} position={[0.34 + x, 0.72, -0.17]} castShadow>
          <sphereGeometry args={[0.07, 12, 8]} />
          <meshStandardMaterial color="#17100e" roughness={0.56} />
        </mesh>
      ))}
      {[-0.18, 0.08].map((x) => (
        <Pole key={x} position={[x, 0.22, -0.35]} height={0.7} color="#7bd741" radius={0.018} rotation={[0.3, 0, x]} />
      ))}
    </group>
  );
}

function ToyTigerRide() {
  const group = useRef<Group>(null);
  const { state } = useGameState();
  const route = useMemo(() => new CatmullRomCurve3(TIGER_RIDE_POINTS, true), []);
  const active = runtimeCharacters[state.activeCharacterId];
  const riding = active.mode === 'autoActivity' && active.activity === 'tigerRide';

  useFrame(({ clock }) => {
    if (!group.current) return;
    if (riding) {
      group.current.position.set(active.x, 0.2, active.z);
      group.current.rotation.y = active.yaw;
      return;
    }
    const progress = (clock.getElapsedTime() * 0.075) % 1;
    const point = route.getPointAt(progress);
    const tangent = route.getTangentAt(progress);
    group.current.position.set(point.x, 0.2, point.z);
    group.current.rotation.y = Math.atan2(tangent.x, tangent.z);
  });

  return (
    <group ref={group}>
      <mesh position={[0, 0.42, 0]} scale={[1.7, 0.72, 0.82]} castShadow receiveShadow>
        <sphereGeometry args={[0.32, 22, 14]} />
        <meshStandardMaterial color="#ff9f35" roughness={0.76} />
      </mesh>
      <mesh position={[0.62, 0.55, -0.06]} scale={[1, 0.92, 0.86]} castShadow>
        <sphereGeometry args={[0.24, 20, 14]} />
        <meshStandardMaterial color="#ff9f35" roughness={0.76} />
      </mesh>
      {[-0.38, -0.12, 0.16, 0.42].map((x, index) => (
        <SoftBox key={x} position={[x, 0.68, index % 2 ? 0.18 : -0.18]} scale={[0.06, 0.38, 0.05]} color="#17100e" radius={0.02} />
      ))}
      {[-0.12, 0.12].map((x) => (
        <mesh key={x} position={[0.72 + x, 0.64, -0.29]} castShadow>
          <sphereGeometry args={[0.03, 12, 8]} />
          <meshStandardMaterial color="#17100e" roughness={0.22} />
        </mesh>
      ))}
      <SoftBox position={[0.0, 0.82, -0.02]} scale={[0.86, 0.16, 0.56]} color="#fff6df" radius={0.08} />
      <SoftBox position={[0.0, 0.9, -0.02]} scale={[0.72, 0.08, 0.44]} color="#ff6d74" radius={0.06} />
      <mesh position={[-0.82, 0.45, 0.12]} rotation={[0.35, 0, -0.7]} castShadow>
        <torusGeometry args={[0.28, 0.04, 8, 28, Math.PI]} />
        <meshStandardMaterial color="#ff9f35" roughness={0.76} />
      </mesh>
      {riding ? (
        <>
          <RidePassenger id={state.activeCharacterId} position={[-0.18, 1.04, -0.02]} />
          <RidePassenger id={otherCharacterId(state.activeCharacterId)} position={[0.32, 1.02, -0.02]} />
        </>
      ) : null}
    </group>
  );
}

function ZooPark() {
  return (
    <group position={[58.2, 0, 46.8]} rotation={[0, 0.04, 0]}>
      <SoftBox position={[1.8, 0.035, 0.35]} scale={[17.4, 0.08, 11.6]} color="#dff7c7" radius={0.2} />
      <SoftBox position={[-3.15, 0.12, -3.25]} scale={[3.3, 0.1, 2.15]} color="#fff6df" radius={0.18} cast={false} />
      <SoftBox position={[2.8, 0.12, -2.9]} scale={[3.4, 0.1, 2.3]} color="#d9fff0" radius={0.18} cast={false} />
      <SoftBox position={[1.6, 0.12, 2.35]} scale={[4.5, 0.1, 2.4]} color="#ffe9a8" radius={0.18} cast={false} />
      <SoftBox position={[6.85, 0.12, 3.45]} scale={[4.2, 0.1, 2.3]} color="#fff1a8" radius={0.18} cast={false} />
      <group position={[-3.15, 0, -3.25]}>
        <ZooFence width={3.2} depth={2.2} />
        <ZooAnimal kind="panda" position={[0.1, 0, 0.05]} />
        <WorldLabel position={[0, 1.28, -1.38]} tone="cream">PANDA</WorldLabel>
      </group>
      <group position={[2.8, 0, -2.9]}>
        <ZooFence width={3.3} depth={2.3} />
        <ZooAnimal kind="giraffe" position={[0, 0, 0.05]} />
        <WorldLabel position={[0, 1.68, -1.38]} tone="cream">GIRAFFE</WorldLabel>
      </group>
      <group position={[1.6, 0, 2.35]}>
        <ZooFence width={4.4} depth={2.3} />
        <ZooAnimal kind="lion" position={[-0.45, 0, -0.05]} />
        <WorldLabel position={[0, 1.2, -1.4]} tone="cream">QUIET LION LOOKOUT</WorldLabel>
      </group>
      <group position={[6.85, 0, 3.45]}>
        <ZooFence width={4.0} depth={2.2} />
        <ZooAnimal kind="tiger" position={[-0.42, 0, -0.02]} />
        <WorldLabel position={[0, 1.2, -1.36]} tone="cream">TIGER LOOKOUT</WorldLabel>
      </group>
      {TIGER_RIDE_POINTS.map((point, index) => (
        <SoftBox
          key={`tiger-ride-point-${index}`}
          position={[point.x - 58.2, 0.08, point.z - 46.8]}
          scale={[0.72, 0.08, 0.36]}
          color={index % 2 ? '#ffcf80' : '#fff6df'}
          radius={0.08}
          rotation={[0, index * 0.55, 0]}
          cast={false}
        />
      ))}
      <WorldLabel position={[7.5, 1.18, 1.25]} tone="orange">SAFE TIGER SAFARI RIDE</WorldLabel>
      <SoftBox position={[-4.55, 1.18, -4.28]} scale={[0.36, 2.26, 0.32]} color="#ff8a35" radius={0.08} />
      <SoftBox position={[-2.2, 1.18, -4.28]} scale={[0.36, 2.26, 0.32]} color="#ff8a35" radius={0.08} />
      <mesh position={[-3.38, 2.24, -4.28]} rotation={[0, Math.PI / 2, 0]} castShadow>
        <torusGeometry args={[1.18, 0.14, 14, 34, Math.PI]} />
        <meshStandardMaterial color="#ffc928" roughness={0.58} />
      </mesh>
      <WorldLabel position={[-3.38, 2.58, -4.68]} tone="green">ZOO</WorldLabel>
      <SoftBox position={[55.0 - 58.2, 0.04, 43.15 - 46.8]} scale={[1.62, 0.05, 1.62]} color="#fff8c9" radius={0.14} cast={false} />
      <GardenPlanter position={[-5.0, 0, 0.7]} color="#ff8bc7" />
      <GardenPlanter position={[4.8, 0, 1.0]} color="#ffe26c" />
      {[
        [-5.2, 0, -2.1],
        [-4.5, 0, 3.4],
        [5.0, 0, -0.6],
        [4.3, 0, 3.6],
        [8.4, 0, 0.2],
        [9.1, 0, 4.7],
      ].map((position, index) => (
        <Tree key={`zoo-tree-${index}`} position={position as [number, number, number]} scale={0.74 + index * 0.04} color={index % 2 ? '#75d23d' : palette.green} />
      ))}
    </group>
  );
}

function SwimmingPool() {
  return (
    <group position={[39.2, 0, 55.2]} rotation={[0, -0.12, 0]}>
      <SoftBox position={[0, 0.035, 0]} scale={[9.8, 0.08, 6.4]} color="#fff4df" radius={0.2} />
      <SoftBox position={[0, 0.08, 0.05]} scale={[7.2, 0.1, 4.25]} color="#bdefff" radius={0.28} cast={false} />
      <mesh position={[0, 0.15, 0.05]} rotation={[-Math.PI / 2, 0, 0]} scale={[3.4, 2.0, 1]} receiveShadow>
        <circleGeometry args={[1, 72]} />
        <meshStandardMaterial color="#52d9ff" roughness={0.42} metalness={0.02} transparent opacity={0.74} />
      </mesh>
      <mesh position={[0, 0.165, 0.05]} rotation={[-Math.PI / 2, 0, 0]} scale={[3.15, 1.65, 1]} receiveShadow>
        <ringGeometry args={[0.72, 1.0, 72]} />
        <meshStandardMaterial color="#e9fbff" roughness={0.56} transparent opacity={0.66} />
      </mesh>
      {[-1.8, 0, 1.8].map((x, index) => (
        <Pole key={x} position={[x, 0.24, 0.05]} height={3.25} color={index % 2 ? '#fff6df' : '#ff8bc7'} radius={0.025} rotation={[Math.PI / 2, 0, 0]} />
      ))}
      <group position={[-3.28, 0, -1.35]}>
        <Pole position={[0, 0.58, 0]} height={0.98} color="#b7c0c2" radius={0.04} />
        <Pole position={[0.42, 0.58, 0]} height={0.98} color="#b7c0c2" radius={0.04} />
        {[0.25, 0.5, 0.75].map((y) => (
          <Pole key={y} position={[0.21, y, 0]} height={0.42} color="#b7c0c2" radius={0.025} rotation={[0, 0, Math.PI / 2]} />
        ))}
      </group>
      <SoftBox position={[-3.72, 1.6, 2.62]} scale={[2.9, 0.2, 1.0]} color="#fff6df" radius={0.16} />
      <SoftBox position={[-3.72, 1.82, 2.58]} scale={[3.1, 0.08, 1.14]} color="#71d8ef" radius={0.09} />
      <Pole position={[-4.85, 0.82, 2.62]} height={1.6} color="#b7c0c2" radius={0.05} />
      <Pole position={[-2.58, 0.82, 2.62]} height={1.6} color="#b7c0c2" radius={0.05} />
      <SoftBox position={[2.9, 0.46, 2.38]} scale={[1.55, 0.72, 0.76]} color="#fff6df" radius={0.12} />
      <SoftBox position={[2.9, 0.9, 2.0]} scale={[1.3, 0.14, 0.1]} color="#2778e6" radius={0.03} cast={false} />
      <WorldLabel position={[0, 2.22, 2.4]} tone="green">SWIMMING POOL</WorldLabel>
      <WorldLabel position={[2.9, 1.28, 1.72]} tone="cream">WALK SLOW</WorldLabel>
      <SoftBox position={[37.6 - 39.2, 0.04, 57.45 - 55.2]} scale={[1.58, 0.05, 1.58]} color="#dbffe5" radius={0.14} cast={false} />
      <group position={[-1.65, 0.28, 1.35]} rotation={[0, 0.3, 0]}>
        <BuildPieceMesh pieceId="bridge" />
      </group>
      {[[-4.8, 0, -2.8], [4.6, 0, -2.5], [4.2, 0, 2.95]].map((position, index) => (
        <Tree key={`pool-tree-${index}`} position={position as [number, number, number]} scale={0.72 + index * 0.08} color={index % 2 ? '#75d23d' : palette.green} />
      ))}
      <GardenPlanter position={[4.5, 0, 1.42]} color="#71d8ef" />
    </group>
  );
}

function FarAdventureLoop() {
  return (
    <group>
      <FlatOval position={[30.9, -0.026, 22.85]} scale={[5.3, 2.08, 1]} color="#fff4df" rotation={0.05} />
      <FlatOval position={[33.0, -0.026, 27.4]} scale={[5.4, 1.62, 1]} color={palette.path} rotation={0.18} />
      <FlatOval position={[37.0, -0.025, 26.0]} scale={[5.6, 2.35, 1]} color="#fff0cd" rotation={-0.08} />
      <FlatOval position={[44.4, -0.024, 28.25]} scale={[6.4, 1.72, 1]} color={palette.path} rotation={0.22} />
      <FlatOval position={[48.1, -0.023, 30.2]} scale={[6.35, 4.5, 1]} color="#ffe9f3" rotation={-0.03} />
      <FlatOval position={[52.0, -0.022, 38.0]} scale={[2.1, 6.9, 1]} color={palette.path} rotation={-0.38} />
      <FlatOval position={[58.2, -0.021, 46.8]} scale={[7.4, 5.7, 1]} color="#c8f5c2" rotation={0.04} />
      <FlatOval position={[44.4, -0.020, 52.9]} scale={[7.6, 1.72, 1]} color={palette.path} rotation={-0.34} />
      <FlatOval position={[39.2, -0.019, 55.2]} scale={[6.1, 4.2, 1]} color="#bdefff" rotation={-0.12} />
      <FlatOval position={[63.4, -0.020, 35.6]} scale={[7.5, 1.62, 1]} color={palette.path} rotation={-0.38} />
      <FlatOval position={[71.3, -0.019, 31.7]} scale={[6.2, 3.8, 1]} color="#fff0cd" rotation={-0.08} />

      <SoftBox position={[38.0, 0.04, 23.9]} scale={[17.5, 0.05, 1.25]} color="#5f6469" radius={0.08} cast={false} />
      {Array.from({ length: 9 }, (_, index) => (
        <SoftBox key={index} position={[30.6 + index * 1.85, 0.075, 23.9]} scale={[0.72, 0.035, 0.12]} color="#fff7df" radius={0.02} cast={false} />
      ))}

      <BusStopStation />
      <MovingBus />
      <GreatWorldMall />
      <ZooPark />
      <ToyTigerRide />
      <SwimmingPool />
      <LegoShop />

      <HdbBlock position={[39.0, 0, 43.9]} floors={8} accent="#ffd987" />
      <HdbBlock position={[47.4, 0, 45.3]} floors={9} accent="#a9d4ff" />
      <HdbBlock position={[64.6, 0, 55.5]} floors={7} accent="#ee9a6d" />
      <HdbBlock position={[76.8, 0, 43.6]} floors={8} accent="#b4a4ff" />
      {[
        [32.4, 0, 31.4],
        [40.0, 0, 31.9],
        [44.8, 0, 35.4],
        [51.6, 0, 34.2],
        [53.2, 0, 43.5],
        [63.2, 0, 43.2],
        [53.4, 0, 53.5],
        [62.8, 0, 52.6],
        [36.2, 0, 60.4],
        [44.9, 0, 58.8],
        [68.9, 0, 36.2],
        [76.6, 0, 34.4],
      ].map((position, index) => (
        <Tree key={`far-tree-${index}`} position={position as [number, number, number]} scale={index % 2 ? 0.86 : 1.02} color={index % 3 ? palette.green : '#75d23d'} />
      ))}
      {[35.9, 42.5, 50.8, 55.0, 63.4, 70.6, 77.0].map((x, index) => (
        <Bush key={`far-bush-${index}`} position={[x, 0, 34.0 + index * 3.4]} scale={0.96} />
      ))}
    </group>
  );
}

function NoticeBoard() {
  return (
    <group position={[-2.1, 0.76, 13.18]} rotation={[0, 0.14, 0]}>
      <Pole position={[-0.5, -0.24, 0]} height={1.26} color={palette.brown} radius={0.05} />
      <Pole position={[0.5, -0.24, 0]} height={1.26} color={palette.brown} radius={0.05} />
      <SoftBox position={[0, 0.22, 0]} scale={[1.45, 0.92, 0.1]} color="#fff6df" radius={0.08} />
      <SoftBox position={[-0.34, 0.36, -0.07]} scale={[0.42, 0.22, 0.035]} color="#c997ff" radius={0.03} cast={false} />
      <SoftBox position={[0.31, 0.22, -0.07]} scale={[0.5, 0.2, 0.035]} color="#71d8ef" radius={0.03} cast={false} />
      <SoftBox position={[-0.08, -0.04, -0.07]} scale={[0.82, 0.18, 0.035]} color="#f8dd72" radius={0.03} cast={false} />
    </group>
  );
}

function NeighborhoodLoop() {
  return (
    <group>
      <FlatOval position={[0.8, -0.038, 10.9]} scale={[3.7, 1.45, 1]} color={palette.path} rotation={0.08} />
      <FlatOval position={[1.6, -0.037, 13.3]} scale={[5.7, 1.75, 1]} color="#ffd987" rotation={-0.04} />
      <FlatOval position={[4.9, -0.036, 15.75]} scale={[6.0, 3.15, 1]} color={palette.rubberGreen} rotation={0.16} />
      <FlatOval position={[-4.6, -0.035, 13.0]} scale={[3.0, 2.0, 1]} color="#d9fff0" rotation={-0.2} />
      <group position={[-4.15, 0, 12.35]}>
        <SoftBox position={[0, 2.48, 0]} scale={[3.75, 0.18, 0.86]} color="#fff4df" radius={0.14} />
        <SoftBox position={[0, 2.62, 0.04]} scale={[3.95, 0.07, 0.98]} color="#ffd6a2" radius={0.08} />
        {[-1.45, -0.48, 0.48, 1.45].map((x) => <Pole key={x} position={[x, 1.18, 0]} height={2.36} color="#b7c0c2" radius={0.052} />)}
        {[-1.1, 1.02].map((x) => (
          <group key={x} position={[x, 0.18, 0.52]}>
            <SoftBox position={[0, 0.28, 0]} scale={[1.05, 0.18, 0.34]} color="#c7784d" radius={0.05} />
            <SoftBox position={[0, 0.55, 0.16]} scale={[1.05, 0.16, 0.12]} color="#b96b42" radius={0.04} />
          </group>
        ))}
      </group>
      <NoticeBoard />
      <SoftBox position={[2.45, 0.58, 12.2]} scale={[0.92, 1.16, 0.72]} color="#f6eadc" radius={0.1} />
      <SoftBox position={[2.45, 1.18, 11.8]} scale={[0.7, 0.18, 0.08]} color="#9ed2e8" radius={0.03} />
      <GardenPlanter position={[3.4, 0, 14.55]} color="#ff8bc7" />
      <GardenPlanter position={[5.0, 0, 15.25]} color="#ffe26c" />
      <GardenPlanter position={[6.55, 0, 16.0]} color="#ffa9c7" />
      <GardenPlanter position={[3.85, 0, 17.0]} color="#71d8ef" />
      <SoftBox position={[1.0, 0.03, 13.05]} scale={[1.6, 0.05, 1.6]} color="#e9dcff" radius={0.14} cast={false} />
      <SoftBox position={[7.85, 0.42, 13.55]} scale={[0.72, 0.84, 0.72]} color="#5ad0b9" radius={0.12} />
      {[
        [-8.7, 0, 15.15],
        [-6.4, 0, 16.2],
        [8.7, 0, 17.2],
        [2.0, 0, 18.1],
      ].map((position, index) => (
        <Tree key={`neighborhood-tree-${index}`} position={position as [number, number, number]} scale={index % 2 ? 0.78 : 0.88} color={index % 2 ? '#75d23d' : palette.green} />
      ))}
      {[[-6.7, 0, 13.7], [7.2, 0, 15.1], [5.8, 0, 18.0]].map((position, index) => (
        <Bush key={`neighborhood-bush-${index}`} position={position as [number, number, number]} scale={0.95 + index * 0.05} />
      ))}
      {[0, 1, 2].map((index) => (
        <group key={`butterfly-${index}`} position={[3.35 + index * 1.12, 0.9 + index * 0.12, 16.25 - index * 0.42]} rotation={[0.1, index * 0.7, 0.2]}>
          <mesh position={[-0.045, 0, 0]} scale={[0.8, 1, 0.2]} castShadow>
            <sphereGeometry args={[0.06, 10, 8]} />
            <meshStandardMaterial color={index % 2 ? '#c997ff' : '#ff8bc7'} roughness={0.55} />
          </mesh>
          <mesh position={[0.045, 0, 0]} scale={[0.8, 1, 0.2]} castShadow>
            <sphereGeometry args={[0.06, 10, 8]} />
            <meshStandardMaterial color="#ffe26c" roughness={0.55} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function PlaygroundEnvironment() {
  return (
    <>
      <color attach="background" args={[palette.sky]} />
      <fog attach="fog" args={[palette.sky, 54, 148]} />
      <hemisphereLight args={['#fff7df', '#96d6a7', 1.85]} />
      <directionalLight
        castShadow
        position={[-8, 14, 9]}
        intensity={2.4}
        shadow-mapSize-width={1536}
        shadow-mapSize-height={1536}
        shadow-camera-left={-34}
        shadow-camera-right={94}
        shadow-camera-top={84}
        shadow-camera-bottom={-26}
      />

      <mesh position={[24.8, -0.055, 25.8]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[132, 118]} />
        <meshStandardMaterial color={palette.cream} roughness={0.94} />
      </mesh>
      <FlatOval position={[0, -0.04, 4.8]} scale={[6.7, 3.4, 1]} color={palette.path} rotation={0.1} />
      <FlatOval position={[0.8, -0.035, 0.8]} scale={[8.2, 4.1, 1]} color={palette.rubberPurple} rotation={-0.2} />
      <FlatOval position={[5.4, -0.034, -2.4]} scale={[6.2, 3.4, 1]} color={palette.rubberBlue} rotation={0.15} />
      <FlatOval position={[-6.3, -0.033, 0.55]} scale={[4.0, 2.8, 1]} color={palette.rubberPink} rotation={-0.15} />
      <FlatOval position={[3.3, -0.032, 4.25]} scale={[3.5, 1.8, 1]} color={palette.rubberYellow} rotation={-0.35} />
      <FlatOval position={[-4.8, -0.031, -3.5]} scale={[3.1, 2.4, 1]} color={palette.rubberGreen} rotation={0.45} />

      <HdbBlock position={[-7.6, 0, -11.8]} floors={9} accent="#ee9a6d" />
      <HdbBlock position={[-2.4, 0, -12.5]} floors={10} accent="#b4a4ff" />
      <HdbBlock position={[3.0, 0, -12.0]} floors={9} accent="#86d6c2" />
      <HdbBlock position={[8.4, 0, -12.6]} floors={10} accent="#ffcf80" />
      <ShelterAndBenches />

      <PlaygroundTower />
      <SwingSet />
      <RopeNet />
      <Tunnel />
      <WelcomeSign />
      <StarterBuildZone />
      <NeighborhoodLoop />
      <RetailFoodLoop />
      <CampusVillageLoop />
      <FarAdventureLoop />
      <PlacedBuilds />

      <SoftBox position={[10.5, 0.55, 4.65]} scale={[1.35, 1.1, 1.25]} color="#65c99c" radius={0.18} />
      <SoftBox position={[10.5, 1.2, 4.25]} scale={[1.15, 0.16, 0.5]} color="#ffdb62" radius={0.08} />
      <SoftBox position={[-8.7, 0.38, -1.25]} scale={[0.72, 0.76, 0.72]} color="#5ad0b9" radius={0.12} />

      {[
        [-10.7, 0, -1.8],
        [-8.6, 0, -6.5],
        [-12.8, 0, 7.4],
        [10.8, 0, -5.0],
        [11.8, 0, 1.4],
        [12.6, 0, 7.6],
        [-11.4, 0, 5.4],
      ].map((position, index) => (
        <Tree key={index} position={position as [number, number, number]} scale={index % 3 === 0 ? 1.16 : 0.98} color={index % 2 ? '#75d23d' : palette.green} />
      ))}
      {[
        [-10.6, 0, 3.2],
        [-8.8, 0, 6.2],
        [-6.2, 0, -5.0],
        [6.6, 0, 6.7],
        [11.6, 0, 3.4],
      ].map((position, index) => <Bush key={index} position={position as [number, number, number]} scale={1 + index * 0.04} />)}
    </>
  );
}
