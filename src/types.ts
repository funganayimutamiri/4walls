// Core game types. The schema is the spec — keep it small, expandable, and serializable.

export type StatKey =
  | "energy"
  | "happiness"
  | "hunger"
  | "hygiene"
  | "stress"
  | "fun"
  | "social"
  | "bladder"
  | "affection";

export type Stats = Record<StatKey, number>; // 0..100, except 'affection' which is shared on the relationship

export type PersonalityTrait =
  | "playful"
  | "ambitious"
  | "lazy"
  | "romantic"
  | "creative"
  | "introvert"
  | "extrovert";

export type Hobby =
  | "gaming"
  | "cooking"
  | "sports"
  | "reading"
  | "gardening"
  | "music"
  | "art";

export type OutfitStyle = "casual" | "formal" | "cozy" | "sporty" | "fancy";

export type HairStyle =
  | "short" | "long" | "curly" | "buzz" | "bun" | "wavy"
  | "pixie" | "ponytail" | "mohawk" | "afro" | "sidepart" | "updo";

export type EyeColor = "brown" | "blue" | "green" | "hazel" | "violet" | "amber" | "gray";
export type BodyType = "slim" | "average" | "stocky";
export type FaceShape = "round" | "oval" | "angular" | "heart" | "square";
export type Height = "short" | "average" | "tall";

export type EyeShape = "almond" | "round" | "narrow" | "upturned" | "downturned";
export type NoseShape = "small" | "medium" | "wide" | "pointed" | "button";
export type MouthShape = "auto" | "smile" | "open" | "flat" | "pout" | "smirk";
export type FacialHair = "none" | "stubble" | "mustache" | "goatee" | "beard" | "fullbeard";
export type Eyewear = "none" | "round" | "square" | "sunglasses" | "monocle" | "cateye";
export type Headwear = "none" | "beanie" | "cap" | "beret" | "flower" | "headband" | "sunhat";
export type Freckles = "none" | "light" | "heavy";

export interface Appearance {
  skin: string;
  hairColor: string;
  hair: HairStyle;
  eyes: EyeColor;
  eyeShape: EyeShape;
  face: FaceShape;
  body: BodyType;
  height: Height;
  outfitColor: string;
  outfit: OutfitStyle;
  facialHair: FacialHair;
  eyewear: Eyewear;
  headwear: Headwear;
  freckles: Freckles;
  noseShape: NoseShape;
  mouthShape: MouthShape;
  lipColor: string;
  // Numeric controls (0..100 scale, normalised to 0..1 internally)
  eyeSize: number;     // 0..100
  eyeSpacing: number;  // 0..100
  mouthWidth: number;  // 0..100
  browThickness: number; // 0..100
}

export interface Avatar {
  id: "player" | "partner";
  name: string;
  pronouns: string;
  appearance: Appearance;
  traits: PersonalityTrait[]; // up to 3
  hobbies: Hobby[];           // up to 3
  stats: Stats;               // affection lives on Relationship; per-avatar value tracks "feeling toward partner"
  skills: Skills;
  moodlets: Moodlet[];
}

export type FurnitureKind =
  | "bed"        // restores energy
  | "sofa"       // restores happiness
  | "fridge"     // restores hunger
  | "shower"     // restores hygiene
  | "desk"       // unlocks "work from home"
  | "tv"         // happiness, can be used together
  | "stove"      // cooking hobby boost
  | "plant"      // small ambient happiness
  | "table"      // dining; pairs with stove/fridge
  | "bookshelf"  // reading hobby boost
  | "rug"        // decor
  | "lamp";      // decor

export interface FurnitureDef {
  kind: FurnitureKind;
  label: string;
  glyph: string;        // emoji used as placeholder sprite
  price: number;
  size: { w: number; h: number };
  effect?: Partial<Record<StatKey, number>>; // applied per use
  unlocksAt?: number; // money milestone before it appears in catalog
}

export type Rotation = 0 | 90 | 180 | 270;

export interface PlacedFurniture {
  id: string;
  kind: FurnitureKind;
  x: number; // grid cell
  y: number;
  rotation: Rotation;
}

export type RoomTheme = "modern" | "cozy" | "minimalist" | "luxury";

export interface Home {
  width: number;  // grid cells
  height: number; // grid cells
  theme: RoomTheme;
  items: PlacedFurniture[];
}

export type LifeStage = "dating" | "engaged" | "married" | "parenting";

export interface Relationship {
  affection: number;   // 0..100
  stage: LifeStage;
  daysTogether: number;
  children: Child[];
}

export interface Child {
  id: string;
  name: string;
  age: number; // 0..18
  bornOnDay: number;
}

export interface Memory {
  id: string;
  day: number;
  hour: number;
  title: string;
  kind: "milestone" | "activity" | "win" | "fight" | "purchase";
}

export type SpeedMultiplier = 1 | 2 | 3;

export interface GameTime {
  day: number;     // 1..
  hour: number;    // 0..23 in 1-hour ticks
  paused: boolean;
  speed: SpeedMultiplier;
}

export type Facing = "n" | "s" | "e" | "w";

export interface CharacterPosition {
  tileX: number;
  tileY: number;
  facing: Facing;
}

// ---- Skills ----

export type SkillKey = "cooking" | "fitness" | "charisma" | "creativity";

export interface Skill {
  level: number; // 0..10
  xp: number;    // 0..xpToNext(level)
}

export type Skills = Record<SkillKey, Skill>;

// ---- Moodlets ----

export type MoodletTone = "good" | "bad" | "neutral";

export interface Moodlet {
  id: string;
  defKey: string;        // looked up in MOODLET_DEFS
  appliedAtHour: number; // global hour of game (day*24+hour)
  expiresAtHour: number;
}

// ---- Action queue ----

export interface QueuedAction {
  id: string;
  verbKey: string;        // looked up in VERBS
  itemId?: string;        // furniture target (if applicable)
  partnerInteract?: boolean; // chat-with-partner action
  walkTo?: { x: number; y: number };
}

export interface ActiveAction extends QueuedAction {
  startedAtMs: number; // perf.now() when execution started
  durationMs: number;  // real-time duration
  hours: number;       // in-game hours to consume on completion
  emoji: string;
}

export interface GameState {
  version: 1;
  time: GameTime;
  money: number;
  player: Avatar;
  partner: Avatar;
  relationship: Relationship;
  home: Home;
  unlockedFurniture: FurnitureKind[];
  memories: Memory[];
  log: LogEntry[]; // ring buffer, newest first
  positions: { player: CharacterPosition; partner: CharacterPosition };
  queues: { player: QueuedAction[]; partner: QueuedAction[] };
}

export interface LogEntry {
  id: string;
  day: number;
  hour: number;
  text: string;
  tone?: "heart" | "money" | "warn";
}
