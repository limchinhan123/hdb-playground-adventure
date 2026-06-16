import { Canvas } from '@react-three/fiber';
import { AudioDirector } from './AudioDirector';
import { CharacterActors, CharacterController, ThirdPersonCamera } from './PlayerController';
import { NeighborhoodActors } from './NeighborhoodActors';
import { PlaygroundEnvironment } from './PlaygroundEnvironment';
import { TrailMarkers } from './TrailMarkers';

export function PlaygroundGame() {
  return (
    <>
      <Canvas
        shadows
        camera={{ fov: 46, near: 0.04, far: 140, position: [0, 3.25, 12] }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <PlaygroundEnvironment />
        <TrailMarkers />
        <CharacterActors />
        <NeighborhoodActors />
        <ThirdPersonCamera />
        <CharacterController />
      </Canvas>
      <AudioDirector />
    </>
  );
}

export default PlaygroundGame;
