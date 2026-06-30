import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { CatmullRomCurve3, Group, MathUtils, Quaternion, Vector3 } from 'three';
import { useGameState } from './GameState';
import { getNeighborhoodDebugState } from './NeighborhoodActors';
import {
  ACTIVITY_ANCHORS,
  BUS_RIDE_POINTS,
  BUILD_ORDER,
  CHARACTER_GROUND_Y,
  CHARACTER_SPECS,
  COLLECTIBLES,
  MALL_TRAIN_CENTER,
  MALL_TRAIN_RADIUS,
  NEIGHBORHOOD_INTERACTIONS,
  SNAP_PADS,
  TIGER_RIDE_POINTS,
  WORLD_BOUNDS,
  distance2D,
  nearestActivity,
  nearestCollectible,
  nearestNeighborhoodInteraction,
  nearestSnapPad,
  runtimeCharacters,
} from './runtime';
import type { ActivityId, AnimationClip, CharacterId } from './types';

const FORWARD = new Vector3();
const SIDE = new Vector3();
const TARGET = new Vector3();
const START = new Vector3();
const END = new Vector3();
const LOOK_AT = new Vector3();
const CAMERA_TARGET = new Vector3();
const CAMERA_LOOK = new Vector3();
const UNIT_Y = new Vector3(0, 1, 0);
const BUS_RIDE_CURVE = new CatmullRomCurve3(BUS_RIDE_POINTS);
const TIGER_RIDE_CURVE = new CatmullRomCurve3(TIGER_RIDE_POINTS);

function isHiddenRideActivity(activity: ActivityId | null) {
  return activity === 'busRide' || activity === 'mallTrain' || activity === 'tigerRide';
}

function isTogetherActivity(activity: ActivityId | null) {
  return activity === 'busRide' || activity === 'mallTrain' || activity === 'tigerRide' || activity === 'swimPool';
}

const actionRuntime: Record<CharacterId, {
  started: number;
  duration: number;
  from: Vector3;
  to: Vector3;
  rotation: number;
  swingAmplitude: number;
}> = {
  rae: {
    started: 0,
    duration: 1,
    from: new Vector3(),
    to: new Vector3(),
    rotation: 0,
    swingAmplitude: 0.2,
  },
  zoe: {
    started: 0,
    duration: 1,
    from: new Vector3(),
    to: new Vector3(),
    rotation: 0,
    swingAmplitude: 0.18,
  },
};

function ease(value: number) {
  return value * value * (3 - 2 * value);
}

function activePose(id: CharacterId) {
  return runtimeCharacters[id];
}

function otherId(id: CharacterId): CharacterId {
  return id === 'rae' ? 'zoe' : 'rae';
}

function activityStatus(activity: ActivityId) {
  switch (activity) {
    case 'ladder':
      return 'Climbing the tower';
    case 'slide':
      return 'Sliding down';
    case 'swing':
      return 'Pumping the swing';
    case 'wall':
      return 'Climbing the wall';
    case 'net':
      return 'Crossing the rope net';
    case 'tunnel':
      return 'Crawling through the tunnel';
    case 'balanceBeam':
      return 'Balancing on the beam';
    case 'tumbleMat':
      return 'Rolling on the tumble mat';
    case 'miniTrampoline':
      return 'Bouncing on the mini trampoline';
    case 'busRide':
      return 'Riding the bus to Great World';
    case 'mallTrain':
      return 'Riding the Great World train';
    case 'zooTrail':
      return 'Walking the zoo safari trail';
    case 'swimPool':
      return 'Swimming end-to-end at the pool';
    case 'tigerRide':
      return 'Riding the safe tiger safari';
    default:
      return 'Jumping';
  }
}

function startActivity(characterId: CharacterId, activityId: ActivityId, dispatch: ReturnType<typeof useGameState>['dispatch']) {
  const pose = activePose(characterId);
  const anchor = ACTIVITY_ANCHORS.find((candidate) => candidate.id === activityId);
  if (!anchor || !anchor.destination || !anchor.duration) return;
  const runtime = actionRuntime[characterId];
  runtime.started = performance.now() / 1000;
  runtime.duration = anchor.duration;
  runtime.from.set(pose.x, pose.y, pose.z);
  runtime.to.copy(anchor.destination);
  runtime.swingAmplitude = characterId === 'rae' ? 0.26 : 0.2;
  pose.mode = activityId === 'swing' ? 'swing' : 'autoActivity';
  pose.activity = activityId;
  pose.animation = anchor.animation;
  pose.speed = 0;
  dispatch({ type: 'set-status', status: activityStatus(activityId) });
  dispatch({ type: 'collect-quest', quest: activityId, rewardPiece: anchor.rewardPiece });
}

export function CharacterController() {
  const { state, dispatch } = useGameState();
  const keys = useRef(new Set<string>());
  const prompt = useRef('');
  const escapeStarted = useRef<number | null>(null);

  const setPrompt = useCallback((nextPrompt: string) => {
    if (prompt.current === nextPrompt) return;
    prompt.current = nextPrompt;
    dispatch({ type: 'set-prompt', prompt: nextPrompt });
  }, [dispatch]);

  const useAction = useCallback(() => {
    if (state.panelOpen) return;
    const pose = activePose(state.activeCharacterId);
    if (pose.mode === 'swing') {
      pose.mode = 'floor';
      pose.activity = null;
      pose.y = CHARACTER_GROUND_Y;
      pose.animation = 'land';
      dispatch({ type: 'set-status', status: `${CHARACTER_SPECS[pose.id].displayName} hopped off the swing` });
      return;
    }
    if (pose.mode !== 'floor') return;

    const collectible = nearestCollectible(pose, state.collectedStars);
    if (collectible) {
      dispatch({ type: 'collect-star', id: collectible.id, rewardPiece: collectible.rewardPiece });
      dispatch({ type: 'set-status', status: `${collectible.label} collected` });
      pose.animation = 'wave';
      return;
    }

    const neighborhoodInteraction = nearestNeighborhoodInteraction(pose);
    const hasFreshNeighborhoodQuest = Boolean(
      neighborhoodInteraction && !state.friendship.completed.includes(neighborhoodInteraction.id),
    );

    if (neighborhoodInteraction && hasFreshNeighborhoodQuest) {
      dispatch({
        type: 'complete-friendship',
        quest: neighborhoodInteraction.id,
        rewardPiece: neighborhoodInteraction.rewardPiece,
        petId: neighborhoodInteraction.petId,
      });
      dispatch({ type: 'set-status', status: neighborhoodInteraction.status });
      pose.animation = neighborhoodInteraction.actorType === 'human' ? 'wave' : 'point';
      return;
    }

    const pad = nearestSnapPad(pose);
    if (pad) {
      const build = state.placedBuilds[pad.id];
      if (build) {
        dispatch({ type: 'rotate-build', padId: pad.id });
        dispatch({ type: 'set-status', status: `${pad.label} block rotated` });
      } else {
        dispatch({
          type: 'place-build',
          padId: pad.id,
          pieceId: state.selectedPiece,
          rotation: actionRuntime[state.activeCharacterId].rotation,
        });
        dispatch({ type: 'set-status', status: `${pad.label} decorated` });
      }
      pose.animation = 'point';
      return;
    }

    const activity = nearestActivity(pose);
    if (activity && !hasFreshNeighborhoodQuest) {
      startActivity(state.activeCharacterId, activity.id, dispatch);
      return;
    }

    if (neighborhoodInteraction) {
      const alreadyCompleted = state.friendship.completed.includes(neighborhoodInteraction.id);
      dispatch({
        type: 'complete-friendship',
        quest: neighborhoodInteraction.id,
        rewardPiece: neighborhoodInteraction.rewardPiece,
        petId: neighborhoodInteraction.petId,
      });
      dispatch({ type: 'set-status', status: alreadyCompleted ? neighborhoodInteraction.repeatStatus : neighborhoodInteraction.status });
      pose.animation = neighborhoodInteraction.actorType === 'human' ? 'wave' : 'point';
      return;
    }

    if (activity) {
      startActivity(state.activeCharacterId, activity.id, dispatch);
      return;
    }

    pose.mode = 'jump';
    pose.activity = 'jumpRun';
    pose.jumpVelocity = 3.5;
    pose.animation = 'jump';
    dispatch({ type: 'collect-quest', quest: 'jumpRun', rewardPiece: 'cube' });
    dispatch({ type: 'set-status', status: `${CHARACTER_SPECS[pose.id].displayName} jumped` });
  }, [dispatch, state.activeCharacterId, state.collectedStars, state.friendship.completed, state.panelOpen, state.placedBuilds, state.selectedPiece]);

  const removeBuild = useCallback(() => {
    const pose = activePose(state.activeCharacterId);
    const pad = nearestSnapPad(pose);
    if (!pad || !state.placedBuilds[pad.id]) return;
    dispatch({ type: 'remove-build', padId: pad.id });
  }, [dispatch, state.activeCharacterId, state.placedBuilds]);

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      const controls = state.settings.controls;
      keys.current.add(event.code);
      if (event.code === controls.action && !event.repeat) {
        event.preventDefault();
        useAction();
      }
      if (event.code === controls.switchCharacter && !event.repeat) {
        event.preventDefault();
        const current = activePose(state.activeCharacterId);
        const companion = activePose(otherId(state.activeCharacterId));
        if (current.mode === 'floor' && companion.mode === 'floor') dispatch({ type: 'switch-character' });
      }
      if (event.code === controls.cyclePiece && !event.repeat) {
        event.preventDefault();
        dispatch({ type: 'cycle-piece' });
      }
      if (event.code === controls.rotatePiece && !event.repeat) {
        event.preventDefault();
        const pose = activePose(state.activeCharacterId);
        const pad = nearestSnapPad(pose);
        if (pad && state.placedBuilds[pad.id]) {
          dispatch({ type: 'rotate-build', padId: pad.id });
        } else {
          actionRuntime[state.activeCharacterId].rotation += Math.PI / 2;
          dispatch({ type: 'set-status', status: 'Build preview rotated' });
        }
      }
      if (event.code === controls.removePiece && !event.repeat) {
        event.preventDefault();
        removeBuild();
      }
      if (event.code === 'Escape' && escapeStarted.current === null) escapeStarted.current = performance.now();
    };
    const up = (event: KeyboardEvent) => {
      keys.current.delete(event.code);
      if (event.code === 'Escape') escapeStarted.current = null;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [dispatch, removeBuild, state.activeCharacterId, state.placedBuilds, state.settings.controls, useAction]);

  useEffect(() => {
    const useFromHud = () => useAction();
    window.addEventListener('hdb-playground:use-action', useFromHud);
    return () => window.removeEventListener('hdb-playground:use-action', useFromHud);
  }, [useAction]);

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    window.__HDB_PLAYGROUND_DEBUG__ = {
      teleport(target) {
        const pose = activePose(state.activeCharacterId);
        const activity = ACTIVITY_ANCHORS.find((candidate) => candidate.id === target);
        const pad = SNAP_PADS.find((candidate) => candidate.id === target);
        const collectible = COLLECTIBLES.find((candidate) => candidate.id === target);
        const neighborhood = NEIGHBORHOOD_INTERACTIONS.find((candidate) => candidate.id === target || candidate.actorId === target);
        const destination = activity?.position ?? pad?.position ?? collectible?.position ?? neighborhood?.position;
        if (!destination) return false;
        pose.x = destination.x;
        pose.y = CHARACTER_GROUND_Y;
        pose.z = destination.z + 0.32;
        if (destination.x > 33) pose.yaw = Math.PI / 2;
        if (destination.z > 24) pose.yaw = Math.PI;
        pose.speed = 0;
        pose.mode = 'floor';
        pose.activity = null;
        pose.animation = 'idle';
        return { x: pose.x, z: pose.z, target };
      },
      getCharacters() {
        return {
          activeCharacterId: state.activeCharacterId,
          rae: { ...runtimeCharacters.rae },
          zoe: { ...runtimeCharacters.zoe },
        };
      },
      getState() {
        return {
          activeCharacterId: state.activeCharacterId,
          collected: state.collected,
          collectedStars: state.collectedStars,
          inventory: state.inventory,
          placedBuilds: state.placedBuilds,
          friendship: state.friendship,
        };
      },
      getNeighborhood() {
        return getNeighborhoodDebugState();
      },
    };
    return () => {
      delete window.__HDB_PLAYGROUND_DEBUG__;
    };
  }, [state.activeCharacterId, state.collected, state.collectedStars, state.friendship, state.inventory, state.placedBuilds]);

  useFrame((_, delta) => {
    if (escapeStarted.current && performance.now() - escapeStarted.current > 2000) {
      escapeStarted.current = null;
      dispatch({ type: 'toggle-panel', open: true });
    }

    const controls = state.settings.controls;
    const active = activePose(state.activeCharacterId);
    const companion = activePose(otherId(state.activeCharacterId));
    const activeSpec = CHARACTER_SPECS[state.activeCharacterId];
    const now = performance.now() / 1000;

    if (!state.panelOpen && active.mode === 'floor') {
      const left = keys.current.has(controls.turnLeft);
      const right = keys.current.has(controls.turnRight);
      const forward = keys.current.has(controls.forward);
      const backward = keys.current.has(controls.backward);
      if (left !== right) active.yaw += (left ? 1 : -1) * delta * 2.35;
      const direction = forward ? 1 : backward ? -0.58 : 0;
      const targetSpeed = direction * (activeSpec.energy === 'bouncy' ? 3.1 : 2.75);
      active.speed = MathUtils.damp(active.speed, targetSpeed, direction ? 5.2 : 6.5, delta);
      FORWARD.set(Math.sin(active.yaw), 0, -Math.cos(active.yaw));
      active.x += FORWARD.x * active.speed * delta;
      active.z += FORWARD.z * active.speed * delta;
      active.x = MathUtils.clamp(active.x, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX);
      active.z = MathUtils.clamp(active.z, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ);
      active.animation = Math.abs(active.speed) > 2.2 ? 'run' : Math.abs(active.speed) > 0.15 ? 'walk' : 'idle';
    }

    if (active.mode === 'jump') {
      active.jumpVelocity -= 8.8 * delta;
      active.y += active.jumpVelocity * delta;
      if (active.y <= CHARACTER_GROUND_Y) {
        active.y = CHARACTER_GROUND_Y;
        active.jumpVelocity = 0;
        active.mode = 'floor';
        active.activity = null;
        active.animation = 'land';
      }
    }

    if (active.mode === 'autoActivity') {
      const runtime = actionRuntime[state.activeCharacterId];
      const progress = Math.min(1, (now - runtime.started) / runtime.duration);
      START.copy(runtime.from);
      END.copy(runtime.to);
      const eased = ease(progress);
      if (active.activity === 'mallTrain') {
        const angle = eased * Math.PI * 2 - Math.PI / 2;
        active.x = MALL_TRAIN_CENTER.x + Math.cos(angle) * MALL_TRAIN_RADIUS;
        active.z = MALL_TRAIN_CENTER.z + Math.sin(angle) * MALL_TRAIN_RADIUS;
        active.y = -1.35;
        active.yaw = MathUtils.damp(active.yaw, angle + Math.PI / 2, 6, delta);
      } else if (active.activity === 'busRide') {
        const point = BUS_RIDE_CURVE.getPointAt(eased);
        const tangent = BUS_RIDE_CURVE.getTangentAt(eased);
        active.x = point.x;
        active.z = point.z;
        active.yaw = MathUtils.damp(active.yaw, Math.atan2(tangent.x, tangent.z), 5, delta);
      } else if (active.activity === 'tigerRide') {
        const point = TIGER_RIDE_CURVE.getPointAt(eased);
        const tangent = TIGER_RIDE_CURVE.getTangentAt(eased);
        active.x = point.x;
        active.z = point.z;
        active.yaw = MathUtils.damp(active.yaw, Math.atan2(tangent.x, tangent.z), 5, delta);
      } else if (active.activity === 'swimPool') {
        const outbound = eased <= 0.5;
        const lapProgress = outbound ? ease(eased * 2) : 1 - ease((eased - 0.5) * 2);
        active.x = MathUtils.lerp(START.x, END.x, lapProgress);
        active.z = MathUtils.lerp(START.z, END.z, lapProgress);
        const yawTarget = outbound
          ? Math.atan2(END.x - START.x, END.z - START.z)
          : Math.atan2(START.x - END.x, START.z - END.z);
        active.yaw = MathUtils.damp(active.yaw, yawTarget, 6, delta);
      } else {
        active.x = MathUtils.lerp(START.x, END.x, eased);
        active.z = MathUtils.lerp(START.z, END.z, eased);
      }
      if (active.activity === 'ladder') active.y = MathUtils.lerp(CHARACTER_GROUND_Y, 1.86, eased);
      else if (active.activity === 'wall') active.y = CHARACTER_GROUND_Y + Math.sin(eased * Math.PI) * 1.02;
      else if (active.activity === 'slide') active.y = MathUtils.lerp(1.86, CHARACTER_GROUND_Y, eased);
      else if (active.activity === 'miniTrampoline') active.y = CHARACTER_GROUND_Y + Math.sin(eased * Math.PI * 2) * 0.9;
      else if (active.activity === 'tumbleMat') active.y = CHARACTER_GROUND_Y + Math.sin(eased * Math.PI) * 0.18;
      else if (active.activity === 'balanceBeam') active.y = CHARACTER_GROUND_Y + 0.24;
      else if (active.activity === 'mallTrain') active.y = -1.35;
      else if (active.activity === 'busRide') active.y = CHARACTER_GROUND_Y + 0.34 + Math.sin(eased * Math.PI * 4) * 0.035;
      else if (active.activity === 'swimPool') {
        active.y = CHARACTER_GROUND_Y + 0.1 + Math.sin(eased * Math.PI * 6) * 0.035;
      }
      else if (active.activity === 'tigerRide') active.y = CHARACTER_GROUND_Y + 0.54 + Math.sin(eased * Math.PI * 4) * 0.035;
      else if (active.activity === 'zooTrail') {
        active.y = CHARACTER_GROUND_Y + Math.sin(eased * Math.PI) * 0.12;
        active.yaw = MathUtils.damp(active.yaw, Math.PI / 2.4, 5, delta);
      }
      else active.y = CHARACTER_GROUND_Y + Math.sin(eased * Math.PI) * 0.28;
      if (progress >= 1) {
        if (active.activity === 'mallTrain') {
          active.x = MALL_TRAIN_CENTER.x;
          active.z = MALL_TRAIN_CENTER.z - 2.35;
          active.yaw = Math.PI;
        } else if (active.activity === 'busRide') {
          const finalPoint = BUS_RIDE_POINTS[BUS_RIDE_POINTS.length - 1];
          active.x = finalPoint.x;
          active.z = finalPoint.z;
          active.yaw = Math.PI / 2;
        } else if (active.activity === 'tigerRide') {
          const finalPoint = TIGER_RIDE_POINTS[TIGER_RIDE_POINTS.length - 1];
          active.x = finalPoint.x;
          active.z = finalPoint.z;
          active.yaw = Math.PI / 2;
        }
        active.mode = 'floor';
        active.activity = null;
        active.y = CHARACTER_GROUND_Y;
        active.animation = 'land';
        dispatch({ type: 'set-status', status: `${CHARACTER_SPECS[active.id].displayName} finished the activity` });
      }
    }

    if (active.mode === 'swing') {
      const runtime = actionRuntime[state.activeCharacterId];
      if (keys.current.has(controls.forward) || keys.current.has(controls.backward)) {
        runtime.swingAmplitude = Math.min(0.74, runtime.swingAmplitude + delta * 0.2);
      }
      const phase = now * 2.2;
      active.x = -6.6;
      active.y = 0.25 + Math.abs(Math.sin(phase)) * runtime.swingAmplitude * 0.38;
      active.z = 0.38 + Math.sin(phase) * runtime.swingAmplitude * 1.4;
      active.yaw = Math.sin(phase) * 0.22;
      active.animation = runtime.swingAmplitude > 0.36 ? 'swingPump' : 'swingSit';
    }

    if (active.mode === 'autoActivity' && isTogetherActivity(active.activity)) {
      FORWARD.set(Math.sin(active.yaw), 0, -Math.cos(active.yaw));
      SIDE.set(FORWARD.z, 0, -FORWARD.x);
      const rideSide = state.activeCharacterId === 'rae' ? -0.42 : 0.42;
      const rideBack = active.activity === 'mallTrain' ? 0.48 : active.activity === 'swimPool' ? 0.24 : active.activity === 'tigerRide' ? 0.16 : -0.2;
      TARGET.set(active.x, 0, active.z).addScaledVector(SIDE, rideSide).addScaledVector(FORWARD, rideBack);
      companion.x = MathUtils.damp(companion.x, TARGET.x, 12, delta);
      companion.z = MathUtils.damp(companion.z, TARGET.z, 12, delta);
      companion.y = active.y;
      companion.yaw = active.yaw;
      companion.mode = 'autoActivity';
      companion.activity = active.activity;
      companion.animation = active.activity === 'swimPool' ? 'swim' : active.activity === 'mallTrain' || active.activity === 'tigerRide' ? 'swingSit' : 'idle';
      companion.speed = 0;
    } else if (companion.mode !== 'floor' && isTogetherActivity(companion.activity)) {
      companion.mode = 'floor';
      companion.activity = null;
      companion.y = CHARACTER_GROUND_Y;
      companion.animation = 'land';
    }

    if (companion.mode === 'floor') {
      FORWARD.set(Math.sin(active.yaw), 0, -Math.cos(active.yaw));
      SIDE.set(FORWARD.z, 0, -FORWARD.x);
      const sideOffset = state.activeCharacterId === 'rae' ? -1.25 : 1.25;
      const backOffset = active.mode === 'floor' ? 1.25 : 2.1;
      TARGET.set(active.x, 0, active.z).addScaledVector(SIDE, sideOffset).addScaledVector(FORWARD, backOffset);
      const pad = nearestSnapPad(active);
      if (pad && distance2D(TARGET, pad.position) < 1.0) TARGET.addScaledVector(SIDE, sideOffset > 0 ? 1.0 : -1.0);
      companion.x = MathUtils.damp(companion.x, TARGET.x, companion.id === 'rae' ? 3.4 : 2.7, delta);
      companion.z = MathUtils.damp(companion.z, TARGET.z, companion.id === 'rae' ? 3.4 : 2.7, delta);
      companion.y = CHARACTER_GROUND_Y;
      const moveSpeed = Math.hypot(companion.x - TARGET.x, companion.z - TARGET.z);
      companion.yaw = MathUtils.damp(companion.yaw, Math.atan2(active.x - companion.x, active.z - companion.z), 4.4, delta);
      companion.animation = moveSpeed > 0.9 ? 'run' : moveSpeed > 0.18 ? 'walk' : companion.id === 'rae' && Math.sin(now * 0.7) > 0.86 ? 'wave' : 'idle';
    }

    const collectible = nearestCollectible(active, state.collectedStars);
    const pad = nearestSnapPad(active);
    const neighborhoodInteraction = nearestNeighborhoodInteraction(active);
    const activity = nearestActivity(active);
    const hasFreshNeighborhoodQuest = Boolean(
      neighborhoodInteraction && !state.friendship.completed.includes(neighborhoodInteraction.id),
    );
    const key = state.settings.controls.action === 'Space' ? 'SPACE' : state.settings.controls.action;
    if (active.mode === 'swing') setPrompt('UP/DOWN PUMP · SPACE EXIT');
    else if (active.mode !== 'floor') setPrompt('PLAYING...');
    else if (collectible) setPrompt(`${key} COLLECT ${collectible.label.toUpperCase()}`);
    else if (pad && state.placedBuilds[pad.id]) setPrompt(`${key} ROTATE · BACKSPACE REMOVE`);
    else if (pad) setPrompt(`${key} BUILD ${pad.label.toUpperCase()}`);
    else if (activity && !hasFreshNeighborhoodQuest) setPrompt(`${key} ${activity.label}`);
    else if (neighborhoodInteraction) {
      const done = state.friendship.completed.includes(neighborhoodInteraction.id);
      setPrompt(`${key} ${done ? neighborhoodInteraction.repeatAction : neighborhoodInteraction.action}`);
    }
    else if (activity) setPrompt(`${key} ${activity.label}`);
    else setPrompt('ARROWS MOVE · SPACE JUMP');
  });

  return null;
}

function CharacterVisual({ id, animation, active }: { id: CharacterId; animation: AnimationClip; active: boolean }) {
  return <ToyCharacter id={id} animation={animation} active={active} />;
}

export function CharacterActors() {
  const { state } = useGameState();
  return (
    <>
      {(['rae', 'zoe'] as CharacterId[]).map((id) => (
        <CharacterActor key={id} id={id} active={state.activeCharacterId === id} />
      ))}
    </>
  );
}

function CharacterActor({ id, active }: { id: CharacterId; active: boolean }) {
  const group = useRef<Group>(null);
  const [clip, setClip] = useState<AnimationClip>('idle');

  useFrame(({ clock }, delta) => {
    if (!group.current) return;
    const pose = runtimeCharacters[id];
    const hiddenForRide = pose.mode === 'autoActivity' && isHiddenRideActivity(pose.activity);
    group.current.visible = !hiddenForRide;
    group.current.scale.setScalar(hiddenForRide ? 0.001 : 1);
    group.current.position.x = MathUtils.damp(group.current.position.x, pose.x, 16, delta);
    group.current.position.y = MathUtils.damp(group.current.position.y, pose.y, 16, delta);
    group.current.position.z = MathUtils.damp(group.current.position.z, pose.z, 16, delta);
    group.current.rotation.y = MathUtils.damp(group.current.rotation.y, pose.yaw, 12, delta);
    group.current.userData.elapsed = clock.getElapsedTime();
    if (pose.animation !== clip) setClip(pose.animation);
  });

  return (
    <group ref={group} position={[runtimeCharacters[id].x, runtimeCharacters[id].y, runtimeCharacters[id].z]}>
      {active ? (
        <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.46, 0.58, 36]} />
          <meshStandardMaterial color="#fff5a8" emissive="#ffd25c" emissiveIntensity={0.7} transparent opacity={0.82} />
        </mesh>
      ) : null}
      <CharacterVisual id={id} animation={clip} active={active} />
      {!active ? <CharacterNameTag id={id} /> : null}
    </group>
  );
}

function CharacterNameTag({ id }: { id: CharacterId }) {
  const label = useRef<HTMLDivElement>(null);
  useFrame(() => {
    if (!label.current) return;
    const pose = runtimeCharacters[id];
    const hiddenForRide = pose.mode === 'autoActivity' && isHiddenRideActivity(pose.activity);
    label.current.style.display = hiddenForRide ? 'none' : '';
  });

  return (
    <Html position={[0, 1.55, 0]} center distanceFactor={7.5} pointerEvents="none" zIndexRange={[20, 0]}>
      <div ref={label} className={`character-name ${id}`}>
        {CHARACTER_SPECS[id].displayName} <span>♥</span>
      </div>
    </Html>
  );
}

function ToyCharacter({ id, animation, active }: { id: CharacterId; animation: AnimationClip; active: boolean }) {
  const spec = CHARACTER_SPECS[id];
  const group = useRef<Group>(null);
  const phaseSpeed = animation === 'run' ? 10 : animation === 'swim' ? 7.4 : animation === 'walk' ? 6.5 : 2.8;
  const armSwing = useMemo(() => ({ left: 0, right: 0 }), []);
  const scale = id === 'rae' ? 1.04 : 0.96;

  useFrame(({ clock }) => {
    if (!group.current) return;
    const pose = runtimeCharacters[id];
    const hiddenForRide = pose.mode === 'autoActivity' && isHiddenRideActivity(pose.activity);
    const phase = clock.getElapsedTime() * phaseSpeed;
    const moving = animation === 'run' || animation === 'walk';
    group.current.visible = !hiddenForRide;
    group.current.scale.setScalar(hiddenForRide ? 0.001 : scale);
    group.current.position.y = Math.sin(phase * 2) * (moving || animation === 'swim' ? 0.035 : 0.01);
    armSwing.left = moving ? Math.sin(phase) * 0.45 : animation === 'wave' ? -1.25 + Math.sin(phase * 1.8) * 0.2 : -0.14;
    armSwing.right = moving ? -Math.sin(phase) * 0.45 : animation === 'point' ? -1.05 : 0.14;
  });

  const skin = id === 'rae' ? '#f2b498' : '#efb18f';
  const shorts = id === 'rae' ? '#f05b9c' : '#f5b84f';
  const backpack = id === 'rae' ? '#ffa4d0' : '#ffd75f';
  const backpackAccent = id === 'rae' ? '#f05b9c' : '#f0a92e';
  const eyeRadius = id === 'rae' ? 0.049 : 0.042;
  const eyeY = id === 'rae' ? 1.0 : 0.996;
  const eyeZ = -0.302;

  return (
    <group ref={group} scale={scale}>
      <mesh position={[0, 0.66, 0.24]} scale={[0.86, 1.08, 0.5]} castShadow receiveShadow>
        <sphereGeometry args={[0.22, 24, 16]} />
        <meshStandardMaterial color={backpack} roughness={0.72} />
      </mesh>
      <mesh position={[0, 0.66, 0.39]} scale={[0.75, 0.52, 0.16]} castShadow receiveShadow>
        <sphereGeometry args={[0.16, 18, 12]} />
        <meshStandardMaterial color={backpackAccent} roughness={0.74} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={`strap-${side}`} position={[side * 0.14, 0.69, 0.13]} rotation={[0.12, 0, side * 0.18]} castShadow>
          <capsuleGeometry args={[0.025, 0.34, 6, 8]} />
          <meshStandardMaterial color={id === 'rae' ? '#ffe4f0' : '#fff3a9'} roughness={0.78} />
        </mesh>
      ))}
      <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
        <capsuleGeometry args={[0.24, 0.24, 10, 18]} />
        <meshStandardMaterial color={spec.color} roughness={0.74} />
      </mesh>
      <mesh position={[0, 0.46, 0]} castShadow receiveShadow>
        <sphereGeometry args={[0.245, 24, 16]} />
        <meshStandardMaterial color={shorts} roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.98, 0]} castShadow>
        <sphereGeometry args={[0.29, 30, 22]} />
        <meshStandardMaterial color={skin} roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.08, 0.015]} scale={[1.08, 0.72, 0.9]} castShadow>
        <sphereGeometry args={[0.295, 26, 18]} />
        <meshStandardMaterial color="#17100e" roughness={0.52} />
      </mesh>
      {spec.hair === 'bangs'
        ? (
          <>
            {[-0.15, -0.075, 0, 0.075, 0.15].map((x, index) => (
              <mesh key={`bang-${x}`} position={[x, 1.04 - Math.abs(index - 2) * 0.012, -0.258]} scale={[0.62, 0.34, 0.16]} castShadow>
                <sphereGeometry args={[0.07, 14, 10]} />
                <meshStandardMaterial color="#17100e" roughness={0.55} />
              </mesh>
            ))}
            {[-1, 1].map((side) => (
              <group key={`pigtail-${side}`} position={[side * 0.31, 1.02, 0.03]}>
                <mesh scale={[0.92, 0.78, 0.86]} castShadow>
                  <sphereGeometry args={[0.15, 20, 14]} />
                  <meshStandardMaterial color="#17100e" roughness={0.55} />
                </mesh>
                <mesh position={[0, -0.02, -0.02]} scale={[1.08, 0.48, 1.08]} castShadow>
                  <sphereGeometry args={[0.062, 14, 10]} />
                  <meshStandardMaterial color="#ff74b7" roughness={0.62} />
                </mesh>
              </group>
            ))}
          </>
        )
        : (
          <>
            {[-0.23, 0.23].map((x) => (
              <mesh key={`bob-${x}`} position={[x, 0.91, -0.02]} scale={[0.62, 1.05, 0.56]} castShadow>
                <sphereGeometry args={[0.17, 20, 14]} />
                <meshStandardMaterial color="#17100e" roughness={0.55} />
              </mesh>
            ))}
            <mesh position={[0, 0.93, 0.19]} scale={[1.05, 0.76, 0.42]} castShadow>
              <sphereGeometry args={[0.22, 20, 14]} />
              <meshStandardMaterial color="#17100e" roughness={0.55} />
            </mesh>
            <mesh position={[0.24, 1.08, -0.11]} rotation={[0.2, 0.2, 0.4]} castShadow>
              <capsuleGeometry args={[0.025, 0.12, 6, 8]} />
              <meshStandardMaterial color="#75d7ff" roughness={0.58} />
            </mesh>
          </>
        )}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 0.112, eyeY, eyeZ]} scale={[spec.eyeScale, 1.18, 0.26]} castShadow>
            <sphereGeometry args={[eyeRadius, 22, 16]} />
            <meshStandardMaterial color="#211513" roughness={0.2} />
          </mesh>
          <mesh position={[side * 0.126, eyeY + 0.018, eyeZ - 0.015]} scale={[1, 1, 0.45]} castShadow>
            <sphereGeometry args={[eyeRadius * 0.22, 10, 8]} />
            <meshStandardMaterial color="#ffffff" roughness={0.1} />
          </mesh>
          <mesh position={[side * 0.225, 0.952, -0.19]} castShadow>
            <sphereGeometry args={[0.026, 14, 10]} />
            <meshStandardMaterial color="#f5a7a5" roughness={0.78} transparent opacity={0.78} />
          </mesh>
          <mesh position={[side * 0.22, 0.97, -0.01]} castShadow>
            <sphereGeometry args={[0.04, 14, 10]} />
            <meshStandardMaterial color={skin} roughness={0.78} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.925, -0.302]} rotation={[0, 0, Math.PI]}>
        <torusGeometry args={[0.062, 0.0065, 8, 28, Math.PI]} />
        <meshStandardMaterial color="#8d3a43" roughness={0.6} />
      </mesh>
      {[-1, 1].map((side) => (
        <Limb key={`arm-${side}`} side={side} color={skin} shoulderColor={spec.color} animation={animation} active={active} />
      ))}
      {[-1, 1].map((side) => (
        <Leg key={`leg-${side}`} side={side} color={skin} shoeColor="#fff4f6" animation={animation} />
      ))}
    </group>
  );
}

function Limb({ side, color, shoulderColor, animation, active }: { side: number; color: string; shoulderColor: string; animation: AnimationClip; active: boolean }) {
  const arm = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!arm.current) return;
    const phase = clock.getElapsedTime() * (animation === 'run' ? 10 : 6.5);
    let angle = (animation === 'run' || animation === 'walk') ? Math.sin(phase) * side * 0.56 : side * 0.18;
    if (animation === 'wave' && side < 0) angle = -1.2 + Math.sin(phase * 1.6) * 0.24;
    if (animation === 'point' && side > 0) angle = 1.05;
    if (animation === 'swim') angle = side * 0.86 + Math.sin(phase * 1.25) * 0.42;
    if (animation.includes('Climb') || animation.includes('net')) angle = side * 0.95 + Math.sin(phase) * 0.2;
    arm.current.rotation.z = angle;
  });
  return (
    <group ref={arm} position={[side * 0.25, 0.68, 0]}>
      <mesh position={[side * 0.04, -0.02, 0]} rotation={[0, 0, side * 0.2]} castShadow>
        <capsuleGeometry args={[0.055, 0.19, 8, 12]} />
        <meshStandardMaterial color={shoulderColor} roughness={0.76} />
      </mesh>
      <mesh position={[side * 0.06, -0.19, 0]} castShadow>
        <capsuleGeometry args={[0.046, 0.22, 8, 12]} />
        <meshStandardMaterial color={color} roughness={0.82} />
      </mesh>
      <mesh position={[side * 0.06, -0.34, 0]} castShadow>
        <sphereGeometry args={[active ? 0.058 : 0.052, 16, 12]} />
        <meshStandardMaterial color={color} roughness={0.82} />
      </mesh>
    </group>
  );
}

function Leg({ side, color, shoeColor, animation }: { side: number; color: string; shoeColor: string; animation: AnimationClip }) {
  const leg = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!leg.current) return;
    const phase = clock.getElapsedTime() * (animation === 'run' ? 10 : 6.5);
    if (animation === 'swim') leg.current.rotation.x = Math.sin(phase * 1.35 + side) * 0.38;
    else leg.current.rotation.x = (animation === 'run' || animation === 'walk') ? Math.sin(phase) * side * 0.32 : 0;
  });
  return (
    <group ref={leg} position={[side * 0.105, 0.33, 0]}>
      <mesh position={[0, -0.11, 0]} castShadow>
        <capsuleGeometry args={[0.07, 0.23, 8, 12]} />
        <meshStandardMaterial color={color} roughness={0.82} />
      </mesh>
      <mesh position={[0, -0.29, -0.03]} scale={[1.2, 0.72, 1.42]} castShadow receiveShadow>
        <sphereGeometry args={[0.075, 16, 12]} />
        <meshStandardMaterial color={shoeColor} roughness={0.58} />
      </mesh>
    </group>
  );
}

export function ThirdPersonCamera() {
  const { camera } = useThree();
  const { state } = useGameState();

  useFrame((_, delta) => {
    const active = activePose(state.activeCharacterId);
    if (active.mode === 'autoActivity' && active.activity === 'mallTrain') {
      CAMERA_TARGET.set(MALL_TRAIN_CENTER.x - 1.3, CHARACTER_GROUND_Y + 4.65, MALL_TRAIN_CENTER.z - 7.2);
      CAMERA_LOOK.set(MALL_TRAIN_CENTER.x, CHARACTER_GROUND_Y + 0.68, MALL_TRAIN_CENTER.z);
      camera.position.lerp(CAMERA_TARGET, state.settings.comfortCamera ? 1 - Math.exp(-delta * 4.2) : 1 - Math.exp(-delta * 8));
      camera.lookAt(CAMERA_LOOK);
      return;
    }
    FORWARD.set(Math.sin(active.yaw), 0, -Math.cos(active.yaw));
    SIDE.set(FORWARD.z, 0, -FORWARD.x);
    const activitySide = active.mode === 'autoActivity' || active.mode === 'swing' ? 2.1 : -1.25;
    const height = active.mode === 'swing' ? 2.35 : active.mode === 'autoActivity' ? 3.05 : 2.65;
    const distance = active.mode === 'floor' ? 5.0 : 5.4;
    CAMERA_TARGET
      .set(active.x, active.y + height, active.z)
      .addScaledVector(FORWARD, -distance)
      .addScaledVector(SIDE, activitySide);
    CAMERA_LOOK.set(active.x, active.y + 0.9, active.z).addScaledVector(FORWARD, 2.6);
    camera.position.lerp(CAMERA_TARGET, state.settings.comfortCamera ? 1 - Math.exp(-delta * 4.2) : 1 - Math.exp(-delta * 8));
    camera.lookAt(CAMERA_LOOK);
  });

  return null;
}

declare global {
  interface Window {
    __HDB_PLAYGROUND_DEBUG__?: {
      teleport: (target: ActivityId | string) => false | { x: number; z: number; target: ActivityId | string };
      getCharacters: () => unknown;
      getState: () => unknown;
      getNeighborhood: () => unknown;
    };
  }
}
