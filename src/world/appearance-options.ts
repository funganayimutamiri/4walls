// Every appearance option the Avatars tab offers. Shared so other code — the
// club crowd generator, next — can make plausible appearances without
// importing a view. Colour swatches live in catalog.ts.

import type {
  BodyType, EyeColor, EyeShape, Eyewear, FaceShape, FacialHair, Freckles,
  HairStyle, Headwear, Height, MouthShape, NoseShape, OutfitStyle,
} from "../types";

export const HAIRS: HairStyle[] = ["short","long","curly","buzz","bun","wavy","pixie","ponytail","mohawk","afro","sidepart","updo"];
export const EYES: EyeColor[] = ["brown","blue","green","hazel","violet","amber","gray"];
export const EYE_SHAPES: EyeShape[] = ["almond","round","narrow","upturned","downturned"];
export const FACES: FaceShape[] = ["round","oval","angular","heart","square"];
export const BODIES: BodyType[] = ["slim","average","stocky"];
export const HEIGHTS: Height[] = ["short","average","tall"];
export const OUTFITS: OutfitStyle[] = ["casual","formal","cozy","sporty","fancy"];
export const FACIAL_HAIRS: FacialHair[] = ["none","stubble","mustache","goatee","beard","fullbeard"];
export const EYEWEARS: Eyewear[] = ["none","round","square","sunglasses","monocle","cateye"];
export const HEADWEARS: Headwear[] = ["none","beanie","cap","beret","flower","headband","sunhat"];
export const FRECKLES: Freckles[] = ["none","light","heavy"];
export const NOSE_SHAPES: NoseShape[] = ["small","medium","wide","pointed","button"];
export const MOUTH_SHAPES: MouthShape[] = ["auto","smile","open","flat","pout","smirk"];

export const EYE_HEX: Record<EyeColor, string> = {
  brown: "#5b3a26", blue: "#5b8cc7", green: "#6ba36b",
  hazel: "#a07a3c", violet: "#8b6fa6", amber: "#c9881d", gray: "#8b8b95",
};
