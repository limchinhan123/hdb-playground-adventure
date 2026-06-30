import { Html, RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { Group, MathUtils } from 'three';
import { useGameState } from './GameState';
import { NEIGHBORHOOD_INTERACTIONS, PET_SAFE_POINTS, distance2D } from './runtime';
import type { NeighborhoodActorId, NpcId, PetId } from './types';

const actorState: Record<NeighborhoodActorId, { x: number; z: number; yaw: number; target: number }> = {
  'aunty-mei': { x: -3.7, z: 12.65, yaw: -0.35, target: 0 },
  'uncle-tan': { x: 4.05, z: 14.85, yaw: 0.45, target: 0 },
  'mart-helper': { x: 16.55, z: 12.1, yaw: -1.25, target: 0 },
  'cashier-lin': { x: 13.55, z: 12.35, yaw: 0.65, target: 0 },
  'noodle-aunty': { x: 14.55, z: 20.65, yaw: 0.05, target: 0 },
  'rice-uncle': { x: 19.05, z: 20.65, yaw: -0.2, target: 0 },
  'tray-helper': { x: 12.95, z: 20.6, yaw: 0.55, target: 0 },
  'teacher-siti': { x: 1.4, z: 28.9, yaw: -0.12, target: 0 },
  'story-aunty': { x: 5.0, z: 29.6, yaw: 0.6, target: 0 },
  'village-guide': { x: 19.15, z: 32.75, yaw: -0.35, target: 0 },
  'coach-min': { x: 24.7, z: 36.7, yaw: 0.3, target: 0 },
  'bus-captain': { x: 34.05, z: 25.15, yaw: 1.35, target: 0 },
  'mall-guide': { x: 45.65, z: 29.0, yaw: -0.45, target: 0 },
  'zoo-ranger': { x: 54.55, z: 44.05, yaw: 0.65, target: 0 },
  'zoo-keeper': { x: 61.0, z: 46.4, yaw: -0.85, target: 0 },
  'pool-coach': { x: 36.4, z: 53.35, yaw: 0.6, target: 0 },
  'lego-helper': { x: 70.8, z: 31.8, yaw: -0.45, target: 0 },
  momo: { x: -5.85, z: 11.85, yaw: 0.35, target: 0 },
  biscuit: { x: 6.65, z: 13.9, yaw: -0.75, target: 0 },
};

function ToyRoundedBox({
  position,
  scale,
  color,
  radius = 0.06,
}: {
  position: [number, number, number];
  scale: [number, number, number];
  color: string;
  radius?: number;
}) {
  return (
    <RoundedBox args={scale} radius={radius} smoothness={4} position={position} castShadow receiveShadow>
      <meshStandardMaterial color={color} roughness={0.74} />
    </RoundedBox>
  );
}

function HumanNpc({ id, name, color, accent }: { id: NpcId; name: string; color: string; accent: string }) {
  const group = useRef<Group>(null);
  const state = actorState[id];
  useFrame(({ clock }) => {
    if (!group.current) return;
    const phase = clock.getElapsedTime();
    group.current.position.y = Math.sin(phase * 1.6 + state.x) * 0.012;
    group.current.rotation.y = MathUtils.damp(group.current.rotation.y, state.yaw + Math.sin(phase * 0.5) * 0.08, 4, 0.016);
  });
  return (
    <group ref={group} position={[state.x, 0.04, state.z]} rotation={[0, state.yaw, 0]}>
      <mesh position={[0, 0.63, 0]} castShadow receiveShadow>
        <capsuleGeometry args={[0.2, 0.34, 10, 18]} />
        <meshStandardMaterial color={color} roughness={0.78} />
      </mesh>
      <mesh position={[0, 1.0, 0]} castShadow>
        <sphereGeometry args={[0.24, 24, 16]} />
        <meshStandardMaterial color="#efb18f" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.12, 0.02]} scale={[1.05, 0.66, 0.88]} castShadow>
        <sphereGeometry args={[0.24, 22, 14]} />
        <meshStandardMaterial color="#241513" roughness={0.58} />
      </mesh>
      <ToyRoundedBox position={[0, 0.38, 0]} scale={[0.42, 0.18, 0.38]} color={accent} radius={0.08} />
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.24, 0.67, 0]} rotation={[0, 0, side * 0.24]}>
          <mesh position={[0, -0.13, 0]} castShadow>
            <capsuleGeometry args={[0.04, 0.24, 8, 10]} />
            <meshStandardMaterial color="#efb18f" roughness={0.82} />
          </mesh>
          <mesh position={[0, -0.29, 0]} castShadow>
            <sphereGeometry args={[0.048, 12, 8]} />
            <meshStandardMaterial color="#efb18f" roughness={0.82} />
          </mesh>
        </group>
      ))}
      {[-0.08, 0.08].map((x) => (
        <mesh key={x} position={[x, 1.0, -0.235]} scale={[1, 1.12, 0.3]} castShadow>
          <sphereGeometry args={[0.034, 14, 10]} />
          <meshStandardMaterial color="#211513" roughness={0.2} />
        </mesh>
      ))}
      <mesh position={[0, 0.93, -0.236]} rotation={[0, 0, Math.PI]}>
        <torusGeometry args={[0.047, 0.0048, 8, 18, Math.PI]} />
        <meshStandardMaterial color="#8d3a43" roughness={0.6} />
      </mesh>
      <Html position={[0, 1.42, 0]} center distanceFactor={7.5} pointerEvents="none" zIndexRange={[20, 0]}>
        <div className="neighbor-name">{name}</div>
      </Html>
    </group>
  );
}

function ToyPet({ id, name, kind }: { id: PetId; name: string; kind: 'cat' | 'puppy' }) {
  const group = useRef<Group>(null);
  const { state } = useGameState();
  const pose = actorState[id];
  useFrame(({ clock }, delta) => {
    if (!group.current) return;
    const safePoints = PET_SAFE_POINTS[id];
    const currentTarget = safePoints[pose.target % safePoints.length];
    if (distance2D({ x: pose.x, z: pose.z }, currentTarget) < 0.25) {
      pose.target = (pose.target + 1) % safePoints.length;
    }
    const nextTarget = state.friendship.completed.includes('guide-puppy') && id === 'biscuit'
      ? safePoints[safePoints.length - 1]
      : currentTarget;
    pose.x = MathUtils.damp(pose.x, nextTarget.x, id === 'biscuit' ? 1.2 : 0.72, delta);
    pose.z = MathUtils.damp(pose.z, nextTarget.z, id === 'biscuit' ? 1.2 : 0.72, delta);
    pose.yaw = MathUtils.damp(pose.yaw, Math.atan2(nextTarget.x - pose.x, nextTarget.z - pose.z), 4, delta);
    group.current.position.set(pose.x, 0.08 + Math.sin(clock.getElapsedTime() * (id === 'biscuit' ? 7 : 2.2)) * 0.018, pose.z);
    group.current.rotation.y = pose.yaw;
  });
  const bodyColor = kind === 'cat' ? '#f3b36b' : '#fff5df';
  const accent = kind === 'cat' ? '#fff0d6' : '#d78b52';
  const heartCount = state.friendship.petHearts[id];
  return (
    <group ref={group} position={[pose.x, 0.08, pose.z]}>
      <mesh position={[0, 0.22, 0]} scale={[1.15, 0.72, 0.78]} castShadow receiveShadow>
        <sphereGeometry args={[0.22, 22, 14]} />
        <meshStandardMaterial color={bodyColor} roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.44, -0.18]} castShadow>
        <sphereGeometry args={[0.18, 22, 14]} />
        <meshStandardMaterial color={bodyColor} roughness={0.78} />
      </mesh>
      {kind === 'cat' ? (
        <>
          {[-0.08, 0.08].map((x) => (
            <mesh key={x} position={[x, 0.61, -0.18]} rotation={[0, 0, x > 0 ? -0.4 : 0.4]} castShadow>
              <coneGeometry args={[0.055, 0.12, 3]} />
              <meshStandardMaterial color={bodyColor} roughness={0.78} />
            </mesh>
          ))}
          <mesh position={[0.25, 0.26, 0.18]} rotation={[0.6, 0.2, 0.9]} castShadow>
            <torusGeometry args={[0.18, 0.028, 8, 24, Math.PI]} />
            <meshStandardMaterial color={bodyColor} roughness={0.78} />
          </mesh>
        </>
      ) : (
        <>
          {[-0.14, 0.14].map((x) => (
            <mesh key={x} position={[x, 0.43, -0.15]} rotation={[0.15, 0, x > 0 ? -0.7 : 0.7]} castShadow>
              <capsuleGeometry args={[0.04, 0.16, 6, 8]} />
              <meshStandardMaterial color={accent} roughness={0.78} />
            </mesh>
          ))}
          <mesh position={[0, 0.32, -0.34]} scale={[0.9, 0.55, 0.75]} castShadow>
            <sphereGeometry args={[0.08, 14, 10]} />
            <meshStandardMaterial color={accent} roughness={0.78} />
          </mesh>
        </>
      )}
      {[-0.06, 0.06].map((x) => (
        <mesh key={x} position={[x, 0.46, -0.34]} scale={[1, 1.15, 0.32]} castShadow>
          <sphereGeometry args={[0.026, 12, 8]} />
          <meshStandardMaterial color="#211513" roughness={0.18} />
        </mesh>
      ))}
      <mesh position={[0, 0.42, -0.365]} castShadow>
        <sphereGeometry args={[0.022, 12, 8]} />
        <meshStandardMaterial color="#211513" roughness={0.18} />
      </mesh>
      {[-0.14, 0.14].map((x) => (
        <mesh key={x} position={[x, 0.08, -0.03]} castShadow>
          <sphereGeometry args={[0.05, 12, 8]} />
          <meshStandardMaterial color={accent} roughness={0.76} />
        </mesh>
      ))}
      <Html position={[0, 0.9, 0]} center distanceFactor={7.5} pointerEvents="none" zIndexRange={[20, 0]}>
        <div className="neighbor-name pet">{name} {heartCount > 0 ? '♥'.repeat(heartCount) : ''}</div>
      </Html>
    </group>
  );
}

export function NeighborhoodActors() {
  return (
    <>
      <HumanNpc id="aunty-mei" name="Aunty Mei" color="#a9d4ff" accent="#6fb5ef" />
      <HumanNpc id="uncle-tan" name="Uncle Tan" color="#95e06c" accent="#5fb654" />
      <HumanNpc id="mart-helper" name="Sheng Helper" color="#7bd741" accent="#fff1a8" />
      <HumanNpc id="cashier-lin" name="Cashier Lin" color="#71d8ef" accent="#2778e6" />
      <HumanNpc id="noodle-aunty" name="Udon Aunty" color="#ffa9c7" accent="#ff8a35" />
      <HumanNpc id="rice-uncle" name="Rice Uncle" color="#ffcf80" accent="#f45445" />
      <HumanNpc id="tray-helper" name="Tray Helper" color="#c997ff" accent="#b491ff" />
      <HumanNpc id="teacher-siti" name="Teacher Siti" color="#fff1a8" accent="#ef7aa9" />
      <HumanNpc id="story-aunty" name="Story Aunty" color="#c997ff" accent="#71d8ef" />
      <HumanNpc id="village-guide" name="Village Guide" color="#ffcf80" accent="#b96b42" />
      <HumanNpc id="coach-min" name="Coach Min" color="#71d8ef" accent="#2778e6" />
      <HumanNpc id="bus-captain" name="Bus Captain" color="#9ed2e8" accent="#2778e6" />
      <HumanNpc id="mall-guide" name="Mall Guide" color="#ffe06d" accent="#ff8a35" />
      <HumanNpc id="zoo-ranger" name="Zoo Ranger" color="#95e06c" accent="#5fb654" />
      <HumanNpc id="zoo-keeper" name="Zoo Keeper" color="#ffcf80" accent="#b37a44" />
      <HumanNpc id="pool-coach" name="Pool Coach" color="#71d8ef" accent="#2778e6" />
      <HumanNpc id="lego-helper" name="Lego Helper" color="#ff6d74" accent="#ffe05b" />
      <ToyPet id="momo" name="Momo" kind="cat" />
      <ToyPet id="biscuit" name="Biscuit" kind="puppy" />
    </>
  );
}

export function getNeighborhoodDebugState() {
  return {
    actors: Object.fromEntries(Object.entries(actorState).map(([id, pose]) => [id, { ...pose }])),
  };
}
