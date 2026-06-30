import { createContext, useContext, useEffect, useMemo, useReducer, type Dispatch, type ReactNode } from 'react';
import { BUILD_ORDER, BUILD_PIECES } from './runtime';
import type {
  BuildPieceId,
  CharacterId,
  ControlBindings,
  ControlSlot,
  FriendshipQuestId,
  GameState,
  ParentSettings,
  PetId,
  PlacedBuild,
  QuestId,
  SnapPadId,
} from './types';

const STORAGE_KEY = 'hdb-playground-adventure:settings:v2';

const DEFAULT_SETTINGS: ParentSettings = {
  controls: {
    forward: 'ArrowUp',
    backward: 'ArrowDown',
    turnLeft: 'ArrowLeft',
    turnRight: 'ArrowRight',
    action: 'Space',
    switchCharacter: 'Tab',
    cyclePiece: 'Digit1',
    rotatePiece: 'KeyR',
    removePiece: 'Backspace',
  },
  muted: false,
  comfortCamera: true,
};

const STARTER_INVENTORY: Record<BuildPieceId, number> = {
  cube: 2,
  ramp: 1,
  bridge: 0,
  fence: 1,
  arch: 0,
  flower: 1,
  star: 0,
  flag: 1,
};

const STARTER_FRIENDSHIP = {
  completed: [] as FriendshipQuestId[],
  petHearts: {
    momo: 0,
    biscuit: 0,
  } satisfies Record<PetId, number>,
};

type Action =
  | { type: 'toggle-panel'; open?: boolean }
  | { type: 'toggle-trail' }
  | { type: 'switch-character'; id?: CharacterId }
  | { type: 'set-muted'; muted: boolean }
  | { type: 'set-comfort'; enabled: boolean }
  | { type: 'remap'; slot: ControlSlot; key: string }
  | { type: 'reset-bindings' }
  | { type: 'set-prompt'; prompt: string }
  | { type: 'set-status'; status: string }
  | { type: 'collect-quest'; quest: QuestId; rewardPiece?: BuildPieceId }
  | { type: 'collect-star'; id: string; rewardPiece: BuildPieceId }
  | { type: 'complete-friendship'; quest: FriendshipQuestId; rewardPiece?: BuildPieceId; petId?: PetId }
  | { type: 'select-piece'; pieceId: BuildPieceId }
  | { type: 'cycle-piece' }
  | { type: 'place-build'; padId: SnapPadId; pieceId: BuildPieceId; rotation: number }
  | { type: 'rotate-build'; padId: SnapPadId }
  | { type: 'remove-build'; padId: SnapPadId }
  | { type: 'reset-trail' };

interface GameContextValue {
  state: GameState;
  dispatch: Dispatch<Action>;
}

const GameContext = createContext<GameContextValue | null>(null);

function normalizeControls(settings: ParentSettings): ParentSettings {
  return {
    ...DEFAULT_SETTINGS,
    ...settings,
    controls: { ...DEFAULT_SETTINGS.controls, ...(settings.controls ?? {}) },
  };
}

function loadSettings(): ParentSettings {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(stored) as { settings?: ParentSettings };
    return parsed.settings ? normalizeControls(parsed.settings) : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function addInventory(inventory: Record<BuildPieceId, number>, pieceId: BuildPieceId, amount = 1) {
  return { ...inventory, [pieceId]: Math.min(9, inventory[pieceId] + amount) };
}

function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'toggle-panel':
      return { ...state, panelOpen: action.open ?? !state.panelOpen };
    case 'toggle-trail':
      return { ...state, trailEnabled: !state.trailEnabled };
    case 'switch-character': {
      const nextId = action.id ?? (state.activeCharacterId === 'rae' ? 'zoe' : 'rae');
      return {
        ...state,
        activeCharacterId: nextId,
        status: nextId === 'rae' ? 'Playing as Rae' : 'Playing as Zoe',
      };
    }
    case 'set-muted':
      return { ...state, settings: { ...state.settings, muted: action.muted } };
    case 'set-comfort':
      return { ...state, settings: { ...state.settings, comfortCamera: action.enabled } };
    case 'remap':
      return {
        ...state,
        settings: {
          ...state.settings,
          controls: { ...state.settings.controls, [action.slot]: action.key },
        },
      };
    case 'reset-bindings':
      return { ...state, settings: { ...state.settings, controls: DEFAULT_SETTINGS.controls } };
    case 'set-prompt':
      return state.prompt === action.prompt ? state : { ...state, prompt: action.prompt };
    case 'set-status':
      return state.status === action.status ? state : { ...state, status: action.status };
    case 'collect-quest': {
      const alreadyCollected = state.collected.includes(action.quest);
      const inventory = action.rewardPiece && !alreadyCollected ? addInventory(state.inventory, action.rewardPiece) : state.inventory;
      return {
        ...state,
        inventory,
        collected: alreadyCollected ? state.collected : [...state.collected, action.quest],
        lastUnlock: action.rewardPiece && !alreadyCollected ? `${BUILD_PIECES[action.rewardPiece].label} unlocked` : state.lastUnlock,
      };
    }
    case 'collect-star':
      if (state.collectedStars.includes(action.id)) return state;
      return {
        ...state,
        collectedStars: [...state.collectedStars, action.id],
        collected: state.collected.includes('collectStars') ? state.collected : [...state.collected, 'collectStars'],
        inventory: addInventory(state.inventory, action.rewardPiece),
        lastUnlock: `${BUILD_PIECES[action.rewardPiece].label} +1`,
      };
    case 'complete-friendship': {
      const alreadyCompleted = state.friendship.completed.includes(action.quest);
      const inventory = action.rewardPiece && !alreadyCompleted ? addInventory(state.inventory, action.rewardPiece) : state.inventory;
      const petHearts = action.petId && !alreadyCompleted
        ? { ...state.friendship.petHearts, [action.petId]: Math.min(5, state.friendship.petHearts[action.petId] + 1) }
        : state.friendship.petHearts;
      return {
        ...state,
        inventory,
        friendship: {
          completed: alreadyCompleted ? state.friendship.completed : [...state.friendship.completed, action.quest],
          petHearts,
        },
        lastUnlock: action.rewardPiece && !alreadyCompleted ? `${BUILD_PIECES[action.rewardPiece].label} friendship gift` : state.lastUnlock,
      };
    }
    case 'select-piece':
      return { ...state, selectedPiece: action.pieceId };
    case 'cycle-piece': {
      const currentIndex = BUILD_ORDER.indexOf(state.selectedPiece);
      const nextPiece = BUILD_ORDER[(currentIndex + 1) % BUILD_ORDER.length];
      return { ...state, selectedPiece: nextPiece, lastUnlock: `${BUILD_PIECES[nextPiece].label} selected` };
    }
    case 'place-build': {
      const hasPiece = state.inventory[action.pieceId] > 0;
      if (!hasPiece) return { ...state, lastUnlock: `Find more ${BUILD_PIECES[action.pieceId].label} blocks` };
      const existing = state.placedBuilds[action.padId];
      const inventory = {
        ...state.inventory,
        [action.pieceId]: state.inventory[action.pieceId] - 1,
      };
      if (existing) {
        inventory[existing.pieceId] = Math.min(9, inventory[existing.pieceId] + 1);
      }
      const placedBuilds: GameState['placedBuilds'] = {
        ...state.placedBuilds,
        [action.padId]: { padId: action.padId, pieceId: action.pieceId, rotation: action.rotation },
      };
      const completedFriendship = action.padId === 'pad-community-arch' && action.pieceId === 'arch'
        ? state.friendship.completed.includes('arch-garden')
          ? state.friendship.completed
          : [...state.friendship.completed, 'arch-garden' as const]
        : state.friendship.completed;
      return {
        ...state,
        placedBuilds,
        inventory,
        friendship: {
          ...state.friendship,
          completed: completedFriendship,
        },
        collected: state.collected.includes('builder') ? state.collected : [...state.collected, 'builder'],
        lastUnlock: action.padId === 'pad-community-arch' && action.pieceId === 'arch'
          ? 'Garden friendship Arch placed'
          : `${BUILD_PIECES[action.pieceId].label} placed`,
      };
    }
    case 'rotate-build': {
      const build = state.placedBuilds[action.padId];
      if (!build) return state;
      const rotated: PlacedBuild = { ...build, rotation: build.rotation + Math.PI / 2 };
      return { ...state, placedBuilds: { ...state.placedBuilds, [action.padId]: rotated } };
    }
    case 'remove-build': {
      const build = state.placedBuilds[action.padId];
      if (!build) return state;
      const placedBuilds = { ...state.placedBuilds };
      delete placedBuilds[action.padId];
      return {
        ...state,
        placedBuilds,
        inventory: addInventory(state.inventory, build.pieceId),
        lastUnlock: `${BUILD_PIECES[build.pieceId].label} returned`,
      };
    }
    case 'reset-trail':
      return {
        ...state,
        collected: [],
        collectedStars: [],
        placedBuilds: {},
        inventory: STARTER_INVENTORY,
        friendship: {
          completed: [],
          petHearts: { ...STARTER_FRIENDSHIP.petHearts },
        },
        prompt: 'ARROW UP TO RUN',
        status: 'Adventure sandbox',
        lastUnlock: 'Adventure reset',
      };
    default:
      return state;
  }
}

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, (): GameState => ({
    settings: loadSettings(),
    panelOpen: false,
    trailEnabled: true,
    activeCharacterId: 'rae',
    collected: [],
    collectedStars: [],
    selectedPiece: 'cube',
    inventory: STARTER_INVENTORY,
    placedBuilds: {},
    friendship: {
      completed: [],
      petHearts: { ...STARTER_FRIENDSHIP.petHearts },
    },
    prompt: 'ARROW UP TO RUN',
    status: 'Adventure sandbox',
    lastUnlock: null,
  }));

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ settings: state.settings }));
  }, [state.settings]);

  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGameState() {
  const value = useContext(GameContext);
  if (!value) throw new Error('useGameState must be used inside GameProvider');
  return value;
}

export function formatKey(key: string) {
  if (key === 'ArrowLeft') return '←';
  if (key === 'ArrowRight') return '→';
  if (key === 'ArrowUp') return '↑';
  if (key === 'ArrowDown') return '↓';
  if (key === ' ') return 'SPACE';
  if (key === 'Space') return 'SPACE';
  if (key === 'Tab') return 'TAB';
  if (key === 'Backspace') return '⌫';
  if (key.startsWith('Key')) return key.slice(3);
  if (key.startsWith('Digit')) return key.slice(5);
  return key.length === 1 ? key.toUpperCase() : key.toUpperCase();
}

export const CONTROL_LABELS: Record<ControlSlot, string> = {
  forward: 'MOVE',
  backward: 'BACK UP',
  turnLeft: 'TURN LEFT',
  turnRight: 'TURN RIGHT',
  action: 'JUMP / USE',
  switchCharacter: 'SWITCH RAE / ZOE',
  cyclePiece: 'CHOOSE BLOCK',
  rotatePiece: 'ROTATE BLOCK',
  removePiece: 'REMOVE BLOCK',
};

export const QUEST_LABELS: Record<QuestId, string> = {
  ladder: 'Climb tower',
  slide: 'Slide down',
  swing: 'Play swing',
  jumpRun: 'Jump & run',
  wall: 'Climb wall',
  net: 'Rope net',
  tunnel: 'Crawl tunnel',
  balanceBeam: 'Balance beam',
  tumbleMat: 'Tumble mat',
  miniTrampoline: 'Mini trampoline',
  busRide: 'Ride the bus',
  mallTrain: 'Great World train',
  zooTrail: 'Zoo safari walk',
  swimPool: 'Swim at pool',
  tigerRide: 'Tiger safari ride',
  collectStars: 'Find stars',
  builder: 'Build on pads',
};
