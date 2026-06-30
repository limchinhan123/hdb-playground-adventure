export type CharacterId = 'rae' | 'zoe';
export type CompanionId = CharacterId;
export type NpcId =
  | 'aunty-mei'
  | 'uncle-tan'
  | 'mart-helper'
  | 'cashier-lin'
  | 'noodle-aunty'
  | 'rice-uncle'
  | 'tray-helper'
  | 'teacher-siti'
  | 'story-aunty'
  | 'village-guide'
  | 'coach-min'
  | 'bus-captain'
  | 'mall-guide'
  | 'zoo-ranger'
  | 'zoo-keeper'
  | 'pool-coach'
  | 'lego-helper';
export type PetId = 'momo' | 'biscuit';
export type NeighborhoodActorId = NpcId | PetId;
export type FriendshipQuestId =
  | 'wave-aunty'
  | 'help-uncle'
  | 'guide-puppy'
  | 'pat-cat'
  | 'arch-garden'
  | 'pick-groceries'
  | 'pay-cashier'
  | 'order-udon'
  | 'order-chicken-rice'
  | 'clear-tray'
  | 'school-check-in'
  | 'classroom-story'
  | 'holland-sign'
  | 'gym-warmup'
  | 'bus-safety'
  | 'great-world-welcome'
  | 'meet-zoo-ranger'
  | 'watch-panda'
  | 'pool-rules'
  | 'lego-build';
export type ZoneId =
  | 'playground'
  | 'voidDeckEdge'
  | 'communityGarden'
  | 'shengXiong'
  | 'koufu'
  | 'sparkleTots'
  | 'hollandVillage'
  | 'gymnastics'
  | 'busStop'
  | 'greatWorld'
  | 'zoo'
  | 'swimmingPool'
  | 'legoShop';

export type ActivityId =
  | 'ladder'
  | 'slide'
  | 'swing'
  | 'jumpRun'
  | 'wall'
  | 'net'
  | 'tunnel'
  | 'balanceBeam'
  | 'tumbleMat'
  | 'miniTrampoline'
  | 'busRide'
  | 'mallTrain'
  | 'zooTrail'
  | 'swimPool'
  | 'tigerRide';
export type QuestId = ActivityId | 'collectStars' | 'builder';

export type BuildPieceId = 'cube' | 'ramp' | 'bridge' | 'fence' | 'arch' | 'flower' | 'star' | 'flag';
export type SnapPadId =
  | 'pad-garden'
  | 'pad-bridge'
  | 'pad-lookout'
  | 'pad-swing'
  | 'pad-net'
  | 'pad-home'
  | 'pad-community-arch'
  | 'pad-mart-front'
  | 'pad-koufu-table'
  | 'pad-school-yard'
  | 'pad-village-plaza'
  | 'pad-gym-stage'
  | 'pad-bus-stop'
  | 'pad-great-world'
  | 'pad-zoo-gate'
  | 'pad-swimming-pool'
  | 'pad-lego-shop';

export type PlayerMode = 'floor' | 'jump' | 'autoActivity' | 'swing' | 'netClimb';
export type AnimationClip =
  | 'idle'
  | 'walk'
  | 'run'
  | 'turnLeft'
  | 'turnRight'
  | 'wave'
  | 'point'
  | 'jump'
  | 'land'
  | 'ladderClimb'
  | 'slide'
  | 'swingSit'
  | 'swingPump'
  | 'wallClimb'
  | 'netGrab'
  | 'netCrawl'
  | 'netTurn'
  | 'netRelease'
  | 'recover'
  | 'swim';

export type ControlSlot =
  | 'forward'
  | 'backward'
  | 'turnLeft'
  | 'turnRight'
  | 'action'
  | 'switchCharacter'
  | 'cyclePiece'
  | 'rotatePiece'
  | 'removePiece';

export type ControlBindings = Record<ControlSlot, string>;

export interface ParentSettings {
  controls: ControlBindings;
  muted: boolean;
  comfortCamera: boolean;
}

export interface CharacterPose {
  id: CharacterId;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  mode: PlayerMode;
  activity: ActivityId | null;
  animation: AnimationClip;
  jumpVelocity: number;
}

export interface PlacedBuild {
  padId: SnapPadId;
  pieceId: BuildPieceId;
  rotation: number;
}

export interface FriendshipState {
  completed: FriendshipQuestId[];
  petHearts: Record<PetId, number>;
}

export interface GameState {
  settings: ParentSettings;
  panelOpen: boolean;
  trailEnabled: boolean;
  activeCharacterId: CharacterId;
  collected: QuestId[];
  collectedStars: string[];
  selectedPiece: BuildPieceId;
  inventory: Record<BuildPieceId, number>;
  placedBuilds: Partial<Record<SnapPadId, PlacedBuild>>;
  friendship: FriendshipState;
  prompt: string;
  status: string;
  lastUnlock: string | null;
}
