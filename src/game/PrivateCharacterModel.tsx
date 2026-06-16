import { useEffect, useMemo } from 'react';
import { useAnimations, useGLTF } from '@react-three/drei';
import { Object3D } from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { AnimationClip, CharacterId } from './types';

const URLS: Record<CharacterId, string> = {
  rae: '/@private/companions/rae.glb',
  zoe: '/@private/companions/zoe.glb',
};

export default function PrivateCharacterModel({ id, animation }: { id: CharacterId; animation: AnimationClip; active: boolean }) {
  const { scene, animations } = useGLTF(URLS[id]);
  const clonedScene = useMemo(() => clone(scene) as Object3D, [scene]);
  const { actions } = useAnimations(animations, clonedScene);

  useEffect(() => {
    const action = actions[animation] ?? actions.idle;
    action?.reset().fadeIn(0.18).play();
    return () => {
      action?.fadeOut(0.18);
    };
  }, [actions, animation]);

  return <primitive object={clonedScene} />;
}
