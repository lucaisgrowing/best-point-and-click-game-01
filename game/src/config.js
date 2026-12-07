// Shared constants for The Umbrella Mender: a rainy-lane point-and-click adventure.
// One fixed canvas (1280x720) scaled to the window; the world advances in fixed 1/60 s
// steps, so the same seed and the same clicks always play out the same way.
export const WIDTH = 1280;
export const HEIGHT = 720;
export const STEP = 1 / 60;
export const BEST_KEY = 'umbrella-mender-best-seconds';

// Scenes the player walks between.
export const SCENE_STREET = 'street';
export const SCENE_WORKSHOP = 'workshop';
export const SCENE_ROOFTOP = 'rooftop';

// Inventory item ids.
export const ITEM_UMBRELLA = 'umbrella';
export const ITEM_GEAR = 'gear';
export const ITEM_THREAD = 'thread';
export const ITEM_OIL = 'oil';
export const ITEM_MENDED = 'mended';

// Repair steps on the workbench, in the order the game teaches them.
export const REPAIRS = [
  { flag: 'ribsFixed', item: ITEM_GEAR, verb: 'fit the brass gear', done: 'Ribs fixed — they turn smooth as new.' },
  { flag: 'canopyFixed', item: ITEM_THREAD, verb: 'stitch the canopy', done: 'Canopy stitched — not a tear left to see.' },
  { flag: 'handleFixed', item: ITEM_OIL, verb: 'oil the hinge', done: 'Hinge oiled — it opens like a sigh.' },
];

// Layout: dialogue box sits above the inventory strip; the strip is always on screen.
export const DIALOGUE_BOX = { x: 140, y: 498, w: 1000, h: 118 };
export const INVENTORY_STRIP = { x: 0, y: 636, w: 1280, h: 84 };
export const SLOT_SIZE = 64;
export const SLOT_GAP = 12;

// Rain: seeded drops per scene, drawn as streaks; puddle ripples share the same clock.
export const RAIN_DROPS = 110;
export const RIPPLES = 7;
