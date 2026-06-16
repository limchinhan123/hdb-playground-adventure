import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { Group } from 'three';
import { useGameState } from './GameState';
import { ACTIVITY_ANCHORS, BUILD_PIECES, COLLECTIBLES, SNAP_PADS } from './runtime';

function BobbingStar({ color = '#ffe066' }: { color?: string }) {
  const group = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!group.current) return;
    const elapsed = clock.getElapsedTime();
    group.current.rotation.y = elapsed * 1.35;
    group.current.position.y = Math.sin(elapsed * 2.2) * 0.08;
  });
  return (
    <group ref={group}>
      <mesh castShadow>
        <icosahedronGeometry args={[0.22, 1]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} roughness={0.45} />
      </mesh>
      <pointLight color={color} intensity={0.85} distance={2.1} />
    </group>
  );
}

export function TrailMarkers() {
  const { state } = useGameState();
  if (!state.trailEnabled) return null;

  return (
    <group>
      {ACTIVITY_ANCHORS.filter((anchor) => !state.collected.includes(anchor.id)).map((anchor) => (
        <group key={anchor.id} position={[anchor.position.x, 0.035, anchor.position.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.42, 0.58, 42]} />
            <meshStandardMaterial color="#fff3a3" emissive="#ffbf37" emissiveIntensity={0.72} transparent opacity={0.92} />
          </mesh>
          <mesh position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.32, 32]} />
            <meshStandardMaterial color="#ffffff" transparent opacity={0.24} />
          </mesh>
        </group>
      ))}

      {COLLECTIBLES.filter((collectible) => !state.collectedStars.includes(collectible.id)).map((collectible) => (
        <group key={collectible.id} position={[collectible.position.x, collectible.position.y, collectible.position.z]}>
          <BobbingStar />
        </group>
      ))}

      {SNAP_PADS.map((pad) => {
        const build = state.placedBuilds[pad.id];
        const piece = build ? BUILD_PIECES[build.pieceId] : BUILD_PIECES[state.selectedPiece];
        return (
          <group key={pad.id} position={[pad.position.x, 0.025, pad.position.z]}>
            <mesh rotation={[-Math.PI / 2, 0, build?.rotation ?? 0]}>
              <boxGeometry args={[1.35, 1.35, 0.035]} />
              <meshStandardMaterial color={build ? '#dbffe5' : '#fff8c9'} emissive={piece.color} emissiveIntensity={build ? 0.12 : 0.2} transparent opacity={0.78} />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.76, 0.84, 4]} />
              <meshStandardMaterial color={piece.color} emissive={piece.color} emissiveIntensity={0.45} transparent opacity={0.92} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
