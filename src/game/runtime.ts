import { Vector3 } from 'three';
import type {
  ActivityId,
  AnimationClip,
  BuildPieceId,
  CharacterId,
  CharacterPose,
  FriendshipQuestId,
  NeighborhoodActorId,
  PetId,
  SnapPadId,
  ZoneId,
} from './types';

export const PLAYER_EYE_HEIGHT = 0.94;
export const CHARACTER_GROUND_Y = 0.04;
export const WORLD_BOUNDS = {
  minX: -14.2,
  maxX: 82.5,
  minZ: -10.2,
  maxZ: 70.5,
};

export const BUS_RIDE_POINTS = [
  new Vector3(32.6, 0.36, 23.35),
  new Vector3(35.4, 0.36, 22.65),
  new Vector3(39.4, 0.36, 23.55),
  new Vector3(42.85, 0.36, 25.75),
  new Vector3(44.65, 0.36, 28.3),
];

export const BUS_IDLE_ROUTE_POINTS = [
  new Vector3(30.2, 0.18, 22.85),
  new Vector3(34.6, 0.18, 21.95),
  new Vector3(40.3, 0.18, 23.2),
  new Vector3(44.4, 0.18, 26.4),
  new Vector3(42.2, 0.18, 29.3),
  new Vector3(34.4, 0.18, 27.8),
];

export const MALL_TRAIN_CENTER = new Vector3(48.1, CHARACTER_GROUND_Y, 30.2);
export const MALL_TRAIN_RADIUS = 2.1;

export const TIGER_RIDE_POINTS = [
  new Vector3(63.6, 0.2, 49.6),
  new Vector3(65.6, 0.2, 48.7),
  new Vector3(67.3, 0.2, 50.35),
  new Vector3(66.2, 0.2, 52.1),
  new Vector3(63.9, 0.2, 51.65),
];

export interface CharacterSpec {
  id: CharacterId;
  displayName: string;
  color: string;
  accent: string;
  eyeScale: number;
  hair: 'bangs' | 'bob';
  energy: 'bouncy' | 'calm';
}

export const CHARACTER_SPECS: Record<CharacterId, CharacterSpec> = {
  rae: {
    id: 'rae',
    displayName: 'Rae',
    color: '#f47ab5',
    accent: '#ffcfdd',
    eyeScale: 1.14,
    hair: 'bangs',
    energy: 'bouncy',
  },
  zoe: {
    id: 'zoe',
    displayName: 'Zoe',
    color: '#ffd35d',
    accent: '#fff1a8',
    eyeScale: 0.98,
    hair: 'bob',
    energy: 'calm',
  },
};

export const runtimeCharacters: Record<CharacterId, CharacterPose> = {
  rae: {
    id: 'rae',
    x: -0.7,
    y: CHARACTER_GROUND_Y,
    z: 8.3,
    yaw: 0,
    speed: 0,
    mode: 'floor',
    activity: null,
    animation: 'idle',
    jumpVelocity: 0,
  },
  zoe: {
    id: 'zoe',
    x: 0.75,
    y: CHARACTER_GROUND_Y,
    z: 8.8,
    yaw: 0,
    speed: 0,
    mode: 'floor',
    activity: null,
    animation: 'idle',
    jumpVelocity: 0,
  },
};

export interface ActivityAnchor {
  id: ActivityId;
  label: string;
  position: Vector3;
  radius: number;
  destination?: Vector3;
  duration?: number;
  animation: AnimationClip;
  rewardPiece?: BuildPieceId;
}

export const ACTIVITY_ANCHORS: ActivityAnchor[] = [
  {
    id: 'ladder',
    label: 'CLIMB TOWER',
    position: new Vector3(-1.25, 0, 3.2),
    radius: 1.55,
    destination: new Vector3(-0.35, 1.86, 1.4),
    duration: 2.35,
    animation: 'ladderClimb',
    rewardPiece: 'bridge',
  },
  {
    id: 'slide',
    label: 'SLIDE DOWN',
    position: new Vector3(0.55, 0, 1.22),
    radius: 1.75,
    destination: new Vector3(3.3, 0.04, 2.7),
    duration: 1.75,
    animation: 'slide',
    rewardPiece: 'star',
  },
  {
    id: 'swing',
    label: 'PLAY SWING',
    position: new Vector3(-6.6, 0, 1.05),
    radius: 1.65,
    destination: new Vector3(-6.6, 0.25, 0.38),
    duration: 2.5,
    animation: 'swingPump',
    rewardPiece: 'flag',
  },
  {
    id: 'wall',
    label: 'CLIMB WALL',
    position: new Vector3(4.25, 0, 3.0),
    radius: 1.55,
    destination: new Vector3(4.6, 0.04, 1.12),
    duration: 2.05,
    animation: 'wallClimb',
    rewardPiece: 'ramp',
  },
  {
    id: 'net',
    label: 'ROPE NET',
    position: new Vector3(7.3, 0, -2.85),
    radius: 1.9,
    destination: new Vector3(7.25, 0.04, -4.45),
    duration: 2.45,
    animation: 'netCrawl',
    rewardPiece: 'arch',
  },
  {
    id: 'tunnel',
    label: 'CRAWL TUNNEL',
    position: new Vector3(-2.8, 0, -1.35),
    radius: 1.35,
    destination: new Vector3(-4.05, 0.04, -1.35),
    duration: 1.55,
    animation: 'netGrab',
    rewardPiece: 'flower',
  },
  {
    id: 'balanceBeam',
    label: 'BALANCE BEAM',
    position: new Vector3(26.25, 0, 37.15),
    radius: 1.45,
    destination: new Vector3(28.4, 0.04, 37.15),
    duration: 2.1,
    animation: 'walk',
    rewardPiece: 'bridge',
  },
  {
    id: 'tumbleMat',
    label: 'TUMBLE MAT',
    position: new Vector3(23.95, 0, 37.95),
    radius: 1.45,
    destination: new Vector3(25.2, 0.04, 38.4),
    duration: 1.75,
    animation: 'recover',
    rewardPiece: 'star',
  },
  {
    id: 'miniTrampoline',
    label: 'MINI TRAMPOLINE',
    position: new Vector3(29.15, 0, 37.85),
    radius: 1.35,
    destination: new Vector3(29.2, 0.04, 37.95),
    duration: 1.55,
    animation: 'jump',
    rewardPiece: 'cube',
  },
  {
    id: 'busRide',
    label: 'GET ON BUS',
    position: new Vector3(32.6, 0, 23.35),
    radius: 1.75,
    destination: new Vector3(44.65, 0.04, 28.3),
    duration: 4.1,
    animation: 'idle',
    rewardPiece: 'flag',
  },
  {
    id: 'mallTrain',
    label: 'RIDE TRAIN',
    position: new Vector3(48.1, 0, 30.2),
    radius: 1.55,
    destination: new Vector3(48.1, 0.04, 30.2),
    duration: 4.8,
    animation: 'swingSit',
    rewardPiece: 'star',
  },
  {
    id: 'zooTrail',
    label: 'ZOO SAFARI WALK',
    position: new Vector3(56.35, 0, 47.15),
    radius: 1.65,
    destination: new Vector3(60.1, 0.04, 49.2),
    duration: 3.25,
    animation: 'walk',
    rewardPiece: 'flower',
  },
  {
    id: 'swimPool',
    label: 'SWIM POOL',
    position: new Vector3(40.9, 0, 55.85),
    radius: 1.8,
    destination: new Vector3(35.85, 0.04, 55.05),
    duration: 9.2,
    animation: 'swim',
    rewardPiece: 'bridge',
  },
  {
    id: 'tigerRide',
    label: 'TIGER SAFARI RIDE',
    position: new Vector3(63.6, 0, 49.6),
    radius: 1.95,
    destination: new Vector3(63.9, 0.04, 51.65),
    duration: 4.2,
    animation: 'swingSit',
    rewardPiece: 'star',
  },
];

export interface Collectible {
  id: string;
  label: string;
  position: Vector3;
  rewardPiece: BuildPieceId;
}

export const COLLECTIBLES: Collectible[] = [
  { id: 'star-slide', label: 'Slide Star', position: new Vector3(2.8, 0.65, 3.15), rewardPiece: 'cube' },
  { id: 'star-swing', label: 'Swing Star', position: new Vector3(-8.45, 0.75, 1.55), rewardPiece: 'fence' },
  { id: 'star-net', label: 'Net Star', position: new Vector3(8.9, 0.8, -3.65), rewardPiece: 'arch' },
  { id: 'star-garden', label: 'Garden Star', position: new Vector3(-5.1, 0.72, -4.5), rewardPiece: 'flower' },
  { id: 'star-walkway', label: 'Walkway Star', position: new Vector3(1.4, 0.72, -6.25), rewardPiece: 'flag' },
  { id: 'star-home', label: 'Home Star', position: new Vector3(10.2, 0.72, 4.75), rewardPiece: 'star' },
  { id: 'star-mart', label: 'Mart Star', position: new Vector3(15.95, 0.72, 11.75), rewardPiece: 'fence' },
  { id: 'star-koufu', label: 'Koufu Star', position: new Vector3(17.15, 0.72, 19.2), rewardPiece: 'flower' },
  { id: 'star-school', label: 'School Star', position: new Vector3(3.8, 0.75, 29.3), rewardPiece: 'flag' },
  { id: 'star-village', label: 'Village Star', position: new Vector3(18.85, 0.78, 36.2), rewardPiece: 'star' },
  { id: 'star-gym', label: 'Gym Star', position: new Vector3(27.95, 0.82, 38.6), rewardPiece: 'ramp' },
  { id: 'star-bus-stop', label: 'Bus Stop Star', position: new Vector3(28.75, 0.76, 21.15), rewardPiece: 'cube' },
  { id: 'star-great-world', label: 'Great World Star', position: new Vector3(49.55, 0.82, 32.5), rewardPiece: 'bridge' },
  { id: 'star-zoo', label: 'Zoo Star', position: new Vector3(58.85, 0.84, 45.55), rewardPiece: 'arch' },
  { id: 'star-pool', label: 'Pool Star', position: new Vector3(41.6, 0.82, 58.15), rewardPiece: 'fence' },
  { id: 'star-tiger', label: 'Tiger Star', position: new Vector3(66.75, 0.85, 50.25), rewardPiece: 'star' },
  { id: 'star-lego', label: 'Lego Shop Star', position: new Vector3(72.05, 0.82, 31.75), rewardPiece: 'cube' },
];

export interface SnapPad {
  id: SnapPadId;
  label: string;
  position: Vector3;
  radius: number;
}

export const SNAP_PADS: SnapPad[] = [
  { id: 'pad-garden', label: 'Garden Pad', position: new Vector3(-5.0, 0.02, -3.25), radius: 1.2 },
  { id: 'pad-bridge', label: 'Bridge Pad', position: new Vector3(-0.6, 0.02, -3.9), radius: 1.2 },
  { id: 'pad-lookout', label: 'Lookout Pad', position: new Vector3(3.3, 0.02, -4.95), radius: 1.2 },
  { id: 'pad-swing', label: 'Swing Pad', position: new Vector3(-8.7, 0.02, -0.3), radius: 1.1 },
  { id: 'pad-net', label: 'Net Pad', position: new Vector3(9.8, 0.02, -1.2), radius: 1.2 },
  { id: 'pad-home', label: 'Home Pad', position: new Vector3(10.45, 0.02, 5.9), radius: 1.2 },
  { id: 'pad-community-arch', label: 'Garden Arch Pad', position: new Vector3(1.0, 0.02, 13.05), radius: 1.15 },
  { id: 'pad-mart-front', label: 'Mart Flower Pad', position: new Vector3(12.0, 0.02, 12.35), radius: 1.1 },
  { id: 'pad-koufu-table', label: 'Koufu Table Pad', position: new Vector3(13.15, 0.02, 18.65), radius: 1.12 },
  { id: 'pad-school-yard', label: 'School Yard Pad', position: new Vector3(2.6, 0.02, 29.8), radius: 1.18 },
  { id: 'pad-village-plaza', label: 'Village Plaza Pad', position: new Vector3(16.2, 0.02, 37.35), radius: 1.2 },
  { id: 'pad-gym-stage', label: 'Gym Stage Pad', position: new Vector3(25.65, 0.02, 38.95), radius: 1.18 },
  { id: 'pad-bus-stop', label: 'Bus Stop Pad', position: new Vector3(29.9, 0.02, 22.25), radius: 1.18 },
  { id: 'pad-great-world', label: 'Great World Pad', position: new Vector3(50.7, 0.02, 28.4), radius: 1.2 },
  { id: 'pad-zoo-gate', label: 'Zoo Gate Pad', position: new Vector3(55.0, 0.02, 43.15), radius: 1.2 },
  { id: 'pad-swimming-pool', label: 'Pool Float Pad', position: new Vector3(37.6, 0.02, 57.45), radius: 1.18 },
  { id: 'pad-lego-shop', label: 'Lego Display Pad', position: new Vector3(72.4, 0.02, 33.45), radius: 1.18 },
];

export interface NeighborhoodInteraction {
  id: FriendshipQuestId;
  actorId: NeighborhoodActorId;
  actorType: 'human' | 'pet';
  label: string;
  action: string;
  repeatAction: string;
  position: Vector3;
  radius: number;
  zone: ZoneId;
  rewardPiece?: BuildPieceId;
  petId?: PetId;
  status: string;
  repeatStatus: string;
}

export const NEIGHBORHOOD_INTERACTIONS: NeighborhoodInteraction[] = [
  {
    id: 'wave-aunty',
    actorId: 'aunty-mei',
    actorType: 'human',
    label: 'Aunty Mei',
    action: 'WAVE AUNTY MEI',
    repeatAction: 'SAY HI AGAIN',
    position: new Vector3(-3.7, 0, 12.65),
    radius: 1.35,
    zone: 'voidDeckEdge',
    rewardPiece: 'flag',
    status: 'Aunty Mei waved back',
    repeatStatus: 'Aunty Mei smiles from the bench',
  },
  {
    id: 'help-uncle',
    actorId: 'uncle-tan',
    actorType: 'human',
    label: 'Uncle Tan',
    action: 'HELP UNCLE TAN',
    repeatAction: 'CHECK GARDEN',
    position: new Vector3(4.05, 0, 14.85),
    radius: 1.45,
    zone: 'communityGarden',
    rewardPiece: 'star',
    status: 'Uncle Tan found the garden star',
    repeatStatus: 'Uncle Tan keeps the garden tidy',
  },
  {
    id: 'guide-puppy',
    actorId: 'biscuit',
    actorType: 'pet',
    label: 'Biscuit',
    action: 'GUIDE PUPPY TO GRASS',
    repeatAction: 'PLAY WITH BISCUIT',
    position: new Vector3(6.65, 0, 13.9),
    radius: 1.25,
    zone: 'communityGarden',
    rewardPiece: 'cube',
    petId: 'biscuit',
    status: 'Biscuit stayed on the grass path',
    repeatStatus: 'Biscuit waits safely by the grass',
  },
  {
    id: 'pat-cat',
    actorId: 'momo',
    actorType: 'pet',
    label: 'Momo',
    action: 'PAT MOMO NEAR BENCH',
    repeatAction: 'PAT MOMO AGAIN',
    position: new Vector3(-5.85, 0, 11.85),
    radius: 1.2,
    zone: 'voidDeckEdge',
    rewardPiece: 'flower',
    petId: 'momo',
    status: 'Momo purred near the bench',
    repeatStatus: 'Momo curls up by the bench',
  },
  {
    id: 'pick-groceries',
    actorId: 'mart-helper',
    actorType: 'human',
    label: 'Sheng Xiong Helper',
    action: 'CHECK SHOPPING LIST',
    repeatAction: 'LOOK AT FRUIT AGAIN',
    position: new Vector3(16.55, 0, 12.1),
    radius: 1.42,
    zone: 'shengXiong',
    rewardPiece: 'fence',
    status: 'Groceries found at Sheng Xiong',
    repeatStatus: 'The fruit shelf is tidy',
  },
  {
    id: 'pay-cashier',
    actorId: 'cashier-lin',
    actorType: 'human',
    label: 'Cashier Lin',
    action: 'PAY CASHIER',
    repeatAction: 'SAY THANK YOU',
    position: new Vector3(13.55, 0, 12.35),
    radius: 1.35,
    zone: 'shengXiong',
    rewardPiece: 'flag',
    status: 'Cashier Lin packed the groceries',
    repeatStatus: 'Cashier Lin says thank you',
  },
  {
    id: 'order-udon',
    actorId: 'noodle-aunty',
    actorType: 'human',
    label: 'Udon Aunty',
    action: 'ORDER UDON',
    repeatAction: 'SMELL UDON SOUP',
    position: new Vector3(14.55, 0, 20.65),
    radius: 1.08,
    zone: 'koufu',
    rewardPiece: 'star',
    status: "Rae's udon is ready",
    repeatStatus: 'Udon soup smells warm',
  },
  {
    id: 'order-chicken-rice',
    actorId: 'rice-uncle',
    actorType: 'human',
    label: 'Chicken Rice Uncle',
    action: 'BUY CHICKEN RICE',
    repeatAction: 'THANK RICE UNCLE',
    position: new Vector3(19.05, 0, 20.65),
    radius: 1.08,
    zone: 'koufu',
    rewardPiece: 'cube',
    status: "Rae's chicken rice is ready",
    repeatStatus: 'Chicken rice is Rae-approved',
  },
  {
    id: 'clear-tray',
    actorId: 'tray-helper',
    actorType: 'human',
    label: 'Tray Return Helper',
    action: 'RETURN TRAY',
    repeatAction: 'CHECK TRAY RETURN',
    position: new Vector3(12.95, 0, 20.6),
    radius: 1.28,
    zone: 'koufu',
    rewardPiece: 'flower',
    status: 'Tray returned neatly',
    repeatStatus: 'The table stays clean',
  },
  {
    id: 'school-check-in',
    actorId: 'teacher-siti',
    actorType: 'human',
    label: 'Teacher Siti',
    action: 'CHECK IN AT SCHOOL',
    repeatAction: 'SAY HI TEACHER',
    position: new Vector3(1.4, 0, 28.9),
    radius: 1.45,
    zone: 'sparkleTots',
    rewardPiece: 'flower',
    status: 'Teacher Siti welcomed Rae and Zoe to Sparkle Tots',
    repeatStatus: 'Teacher Siti reminds everyone to walk calmly',
  },
  {
    id: 'classroom-story',
    actorId: 'story-aunty',
    actorType: 'human',
    label: 'Story Aunty',
    action: 'JOIN STORY TIME',
    repeatAction: 'READ AGAIN',
    position: new Vector3(5.0, 0, 29.6),
    radius: 1.35,
    zone: 'sparkleTots',
    rewardPiece: 'star',
    status: 'Story time finished with a sparkle sticker',
    repeatStatus: 'The classroom story corner is cozy',
  },
  {
    id: 'holland-sign',
    actorId: 'village-guide',
    actorType: 'human',
    label: 'Village Guide',
    action: 'FIND HOLLAND SIGN',
    repeatAction: 'LOOK AT SIGN',
    position: new Vector3(19.15, 0, 32.75),
    radius: 1.45,
    zone: 'hollandVillage',
    rewardPiece: 'flag',
    status: 'Holland Village landmark spotted',
    repeatStatus: 'The Holland Village sign is easy to remember',
  },
  {
    id: 'gym-warmup',
    actorId: 'coach-min',
    actorType: 'human',
    label: 'Coach Min',
    action: 'GYM WARM UP',
    repeatAction: 'STRETCH AGAIN',
    position: new Vector3(24.7, 0, 36.7),
    radius: 1.35,
    zone: 'gymnastics',
    rewardPiece: 'ramp',
    status: 'Coach Min taught a safe warm-up',
    repeatStatus: 'Coach Min says warm-ups come first',
  },
  {
    id: 'bus-safety',
    actorId: 'bus-captain',
    actorType: 'human',
    label: 'Bus Captain',
    action: 'ASK BUS CAPTAIN',
    repeatAction: 'CHECK BUS QUEUE',
    position: new Vector3(31.85, 0, 22.1),
    radius: 1.15,
    zone: 'busStop',
    rewardPiece: 'flag',
    status: 'Bus Captain showed where to queue safely',
    repeatStatus: 'Bus Captain reminds everyone to tap in and sit down',
  },
  {
    id: 'great-world-welcome',
    actorId: 'mall-guide',
    actorType: 'human',
    label: 'Great World Guide',
    action: 'FIND TRAIN STATION',
    repeatAction: 'CHECK MALL MAP',
    position: new Vector3(45.65, 0, 29.0),
    radius: 1.35,
    zone: 'greatWorld',
    rewardPiece: 'bridge',
    status: 'Great World train station found',
    repeatStatus: 'Great World Guide points to the train loop',
  },
  {
    id: 'meet-zoo-ranger',
    actorId: 'zoo-ranger',
    actorType: 'human',
    label: 'Zoo Ranger',
    action: 'MEET ZOO RANGER',
    repeatAction: 'ASK ABOUT ANIMALS',
    position: new Vector3(54.55, 0, 44.05),
    radius: 1.42,
    zone: 'zoo',
    rewardPiece: 'star',
    status: 'Zoo Ranger taught quiet voices near animals',
    repeatStatus: 'Zoo Ranger says animals need calm visitors',
  },
  {
    id: 'watch-panda',
    actorId: 'zoo-keeper',
    actorType: 'human',
    label: 'Zoo Keeper',
    action: 'WATCH PANDA',
    repeatAction: 'WATCH AGAIN',
    position: new Vector3(61.0, 0, 46.4),
    radius: 1.36,
    zone: 'zoo',
    rewardPiece: 'arch',
    status: 'The panda munched bamboo behind the fence',
    repeatStatus: 'The panda habitat stays peaceful',
  },
  {
    id: 'pool-rules',
    actorId: 'pool-coach',
    actorType: 'human',
    label: 'Pool Coach',
    action: 'LISTEN POOL RULES',
    repeatAction: 'CHECK POOL RULES',
    position: new Vector3(36.4, 0, 53.35),
    radius: 1.15,
    zone: 'swimmingPool',
    rewardPiece: 'fence',
    status: 'Pool Coach reminded everyone to swim with a grown-up',
    repeatStatus: 'Pool Coach says walk slowly near water',
  },
  {
    id: 'lego-build',
    actorId: 'lego-helper',
    actorType: 'human',
    label: 'Lego Helper',
    action: 'BUILD LEGO SET',
    repeatAction: 'LOOK AT LEGO AGAIN',
    position: new Vector3(70.8, 0, 31.8),
    radius: 1.45,
    zone: 'legoShop',
    rewardPiece: 'cube',
    status: 'Rae found a colorful Lego set',
    repeatStatus: 'The Lego shelves are full of bright bricks',
  },
];

export const PET_SAFE_POINTS: Record<PetId, Vector3[]> = {
  momo: [
    new Vector3(-5.85, 0, 11.85),
    new Vector3(-6.65, 0, 13.35),
    new Vector3(-4.85, 0, 14.5),
  ],
  biscuit: [
    new Vector3(6.65, 0, 13.9),
    new Vector3(8.25, 0, 15.35),
    new Vector3(5.65, 0, 16.75),
  ],
};

export const NEIGHBORHOOD_NO_GO_ZONES = [
  ...ACTIVITY_ANCHORS.map((anchor) => ({ id: anchor.id, position: anchor.position, radius: anchor.radius + 0.82 })),
  ...SNAP_PADS.map((pad) => ({ id: pad.id, position: pad.position, radius: pad.radius + 0.45 })),
];

export const BUILD_ORDER: BuildPieceId[] = ['cube', 'ramp', 'bridge', 'fence', 'arch', 'flower', 'star', 'flag'];

export const BUILD_PIECES: Record<BuildPieceId, { label: string; color: string; accent: string }> = {
  cube: { label: 'Cube', color: '#78d2ff', accent: '#ffffff' },
  ramp: { label: 'Ramp', color: '#95e06c', accent: '#ffffff' },
  bridge: { label: 'Bridge', color: '#ffb15b', accent: '#74422a' },
  fence: { label: 'Fence', color: '#f6d96e', accent: '#fff4b0' },
  arch: { label: 'Arch', color: '#b491ff', accent: '#e9dcff' },
  flower: { label: 'Flower', color: '#ff8bc7', accent: '#ffe26c' },
  star: { label: 'Star', color: '#ffe05b', accent: '#fff8bb' },
  flag: { label: 'Flag', color: '#ff6d74', accent: '#ffffff' },
};

export function distance2D(a: { x: number; z: number }, b: { x: number; z: number }) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

export function nearestActivity(pose: CharacterPose) {
  let nearest: ActivityAnchor | null = null;
  let distance = Number.POSITIVE_INFINITY;
  for (const anchor of ACTIVITY_ANCHORS) {
    const nextDistance = distance2D(pose, anchor.position);
    if (nextDistance <= anchor.radius && nextDistance < distance) {
      nearest = anchor;
      distance = nextDistance;
    }
  }
  return nearest;
}

export function nearestSnapPad(pose: CharacterPose) {
  let nearest: SnapPad | null = null;
  let distance = Number.POSITIVE_INFINITY;
  for (const pad of SNAP_PADS) {
    const nextDistance = distance2D(pose, pad.position);
    if (nextDistance <= pad.radius && nextDistance < distance) {
      nearest = pad;
      distance = nextDistance;
    }
  }
  return nearest;
}

export function nearestCollectible(pose: CharacterPose, collectedIds: string[]) {
  for (const collectible of COLLECTIBLES) {
    if (!collectedIds.includes(collectible.id) && distance2D(pose, collectible.position) <= 0.78) {
      return collectible;
    }
  }
  return null;
}

export function nearestNeighborhoodInteraction(pose: CharacterPose) {
  let nearest: NeighborhoodInteraction | null = null;
  let distance = Number.POSITIVE_INFINITY;
  for (const interaction of NEIGHBORHOOD_INTERACTIONS) {
    const nextDistance = distance2D(pose, interaction.position);
    if (nextDistance <= interaction.radius && nextDistance < distance) {
      nearest = interaction;
      distance = nextDistance;
    }
  }
  return nearest;
}

export function resetRuntimeCharacters() {
  runtimeCharacters.rae.x = -0.7;
  runtimeCharacters.rae.y = CHARACTER_GROUND_Y;
  runtimeCharacters.rae.z = 8.3;
  runtimeCharacters.rae.yaw = 0;
  runtimeCharacters.rae.speed = 0;
  runtimeCharacters.rae.mode = 'floor';
  runtimeCharacters.rae.activity = null;
  runtimeCharacters.rae.animation = 'idle';
  runtimeCharacters.rae.jumpVelocity = 0;

  runtimeCharacters.zoe.x = 0.75;
  runtimeCharacters.zoe.y = CHARACTER_GROUND_Y;
  runtimeCharacters.zoe.z = 8.8;
  runtimeCharacters.zoe.yaw = 0;
  runtimeCharacters.zoe.speed = 0;
  runtimeCharacters.zoe.mode = 'floor';
  runtimeCharacters.zoe.activity = null;
  runtimeCharacters.zoe.animation = 'idle';
  runtimeCharacters.zoe.jumpVelocity = 0;
}
